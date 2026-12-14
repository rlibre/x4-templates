// The steps shared by `npm run dev` and `npm run build`: build the
// interface with x4js, then the executable with Go.

import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

export const ROOT = process.cwd();      // the project folder: npm runs the scripts there

// x4js is run with the current node, without a shell: a child started
// through a shell is not stopped with it on Windows.
export const X4JS = path.join(ROOT, "node_modules", "x4js", "bin", "x4js.mjs");

const IS_WINDOWS = process.platform === "win32";    // the system this script runs on, the one built for

/**
 * Reads a JSON file of the project folder; throws when it is missing or
 * malformed.
 */
export function readProjectJson(filename) {
    const filePath = path.join(ROOT, filename);
    const text = fs.readFileSync(filePath, "utf8");
    return JSON.parse(text);
}

/**
 * Runs a command to its end, its output on this terminal; stops this
 * script with the exit code of the command when it fails.
 */
export function run(command, args, env = process.env) {
    // the command, in the project folder, its output on this terminal
    const result = spawnSync(command, args, {
        cwd: ROOT,
        stdio: "inherit",
        env,
    });

    // the command could not start (go missing from the PATH...)
    if (result.error) {
        console.error(`${command}: ${result.error.message}`);
        process.exit(1);
    }

    // it failed: this script ends with its exit code, 1 when it has none
    // (a command stopped by a signal has a null status)
    const failed = result.status !== 0;
    if (failed) {
        process.exit(result.status ?? 1);
    }
}

/**
 * Builds the interface into bin, as x4.config.json says; debug: not
 * minified, with source maps.
 */
export function buildInterface(debug) {
    const args = [X4JS, "build"];
    if (debug) {
        args.push("--debug");
    }

    run(process.execPath, args);
}

/**
 * The path of the executable in dist, named after package.json: its name,
 * followed by suffix, with ".exe" on Windows.
 */
export function executablePath(suffix) {
    // the name of the project, then the suffix
    const project = readProjectJson("package.json");
    let filename = project.name + suffix;

    // the extension of the executables of Windows
    if (IS_WINDOWS) {
        filename += ".exe";
    }

    return path.join(ROOT, "dist", filename);
}

/**
 * The build tags of the GO_TAGS variable, written as go reads them: names
 * separated by commas (GO_TAGS=gtk3). Empty when the variable is not set.
 */
function extraTags() {
    // the names between the commas, without their spaces
    const text = process.env.GO_TAGS ?? "";
    const parts = text.split(",");
    const names = parts.map((name) => name.trim());

    // an empty name (GO_TAGS empty, a comma doubled or at the end) is no tag
    return names.filter((name) => name !== "");
}

/**
 * Compiles the Go program into output, with the tags of GO_TAGS.
 * production: the build to distribute (see README.md); otherwise a build
 * that can take its interface from the dev server.
 */
export function buildExecutable(output, production) {
    // -buildvcs=false: no version control information in the executable,
    // so a project inside a Git folder builds where git is not installed
    const args = ["build", "-buildvcs=false"];

    // the tags, in one -tags: a second -tags would replace the first one.
    // production removes the dev server and the developer tools of Wails;
    // GO_TAGS adds those of the machine (gtk3: see README.md)
    const tags = extraTags();
    if (production) {
        tags.unshift("production");
    }

    // no -tags at all without a tag (dev build, GO_TAGS not set)
    const hasTags = tags.length > 0;
    if (hasTags) {
        const tagList = tags.join(",");
        args.push(`-tags=${tagList}`);
    }

    // production: without the paths of this machine (-trimpath) nor the
    // debug information (-w -s)
    if (production) {
        let linkFlags = "-w -s";

        // on Windows, an executable without console window
        if (IS_WINDOWS) {
            linkFlags += " -H windowsgui";
        }

        args.push("-trimpath", `-ldflags=${linkFlags}`);
    }

    // the executable to write, from the Go package of the project folder
    args.push("-o", output, ".");

    // Wails needs no C compiler on Windows: cgo is turned off there, so a
    // machine without gcc can build; macOS and Linux need it
    const env = { ...process.env };
    if (IS_WINDOWS) {
        env.CGO_ENABLED = "0";
    }

    run("go", args, env);
}
