// npm run package: writes the application, with its own executable, to dist.

import { packager } from "@electron/packager";

// Only the build output goes into the application. Everything is bundled:
// the sources and node_modules are not needed to run it.
const KEPT = ["/package.json", "/bin"];

/**
 * True when the packager must leave file out: anything that is not one of
 * KEPT or inside one of them. file is a path from the project folder, with
 * a leading "/"; an empty one (the folder itself) is kept.
 */
function ignore(file) {
    if (!file) {
        return false;
    }

    const isKept = KEPT.some((entry) => file === entry || file.startsWith(`${entry}/`));
    return !isKept;
}

// the application, for the system the command runs on
const folders = await packager({
    dir: ".",
    out: "dist",
    overwrite: true,
    asar: true,
    ignore,
});

for (const folder of folders) {
    console.log(`packaged   ${folder}`);
}
