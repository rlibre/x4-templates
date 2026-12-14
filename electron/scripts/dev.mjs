// npm run dev: builds the desktop shell, starts `x4js dev`, then opens
// Electron on the dev server. Quitting Electron stops everything.

import fs from "node:fs";
import net from "node:net";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";
import { createRequire } from "node:module";

const ROOT = process.cwd();         // the project folder: npm runs the scripts there
const require = createRequire(path.join(ROOT, "package.json"));

// Run with the current node, without a shell: a child started through a
// shell is not stopped with it on Windows and keeps the port busy.
const X4JS = path.join(ROOT, "node_modules", "x4js", "bin", "x4js.mjs");

// From node, the electron package is the path of its executable.
const ELECTRON = require("electron");

/**
 * The address of the dev server, from x4.config.json; throws when it
 * sets no port, since Electron must know where to connect.
 */
function readDevAddress() {
    const config = JSON.parse(fs.readFileSync(path.join(ROOT, "x4.config.json"), "utf8"));

    // the host and the port of the dev section; the host of x4js by default
    let host = "127.0.0.1";
    let port = undefined;
    if (config.dev) {
        host = config.dev.host ?? host;
        port = config.dev.port;
    }

    // without a port, x4js picks one Electron cannot know
    if (!port) {
        throw new Error("x4.config.json must set dev.port: Electron needs to know where to connect");
    }

    return { host, port };
}

/**
 * Resolves once a server accepts connections on host:port, tried every
 * 150 ms; rejects after timeout ms.
 */
function waitForServer(host, port, timeout = 30000) {
    const deadline = Date.now() + timeout;

    return new Promise((resolve, reject) => {
        /**
         * One connection attempt; tries again later on failure.
         */
        function attempt() {
            const socket = net.connect(port, host);

            // the server answers: it is ready
            socket.once("connect", () => {
                socket.destroy();
                resolve();
            });

            // not yet: again in 150 ms, until the deadline
            socket.once("error", () => {
                socket.destroy();

                const isLate = Date.now() > deadline;
                if (isLate) {
                    reject(new Error(`Dev server not reachable on ${host}:${port}`));
                }
                else {
                    setTimeout(attempt, 150);
                }
            });
        }

        attempt();
    });
}

// where the dev server will listen
const { host, port } = readDevAddress();

// the desktop shell (main process and preload), once
const built = spawnSync(process.execPath, [X4JS, "build", "--debug", "--config", "x4.desktop.json"], {
    cwd: ROOT,
    stdio: "inherit",
});

const buildFailed = built.status !== 0;
if (buildFailed) {
    process.exit(built.status ?? 1);
}

// the dev server: rebuilds the interface at each change and tells the
// page to reload
const server = spawn(process.execPath, [X4JS, "dev"], {
    cwd: ROOT,
    stdio: "inherit",
});

let desktop = undefined;    // the running Electron, once the server is up

/**
 * Stops the server and Electron, then this script with code.
 */
function stop(code) {
    server.kill();
    if (desktop) {
        desktop.kill();
    }

    process.exit(code);
}

// the server stopped by itself (an error): the rest stops with it
server.once("exit", (code) => stop(code ?? 1));

// Ctrl+C or a kill: everything stops
process.once("SIGINT", () => stop(0));
process.once("SIGTERM", () => stop(0));

// Electron starts once the server answers
try {
    await waitForServer(host, port);
}
catch (error) {
    console.error(error.message);
    stop(1);
}

// X4_DEV_URL: desktop/main.ts loads the page from the dev server
desktop = spawn(ELECTRON, ["."], {
    cwd: ROOT,
    stdio: "inherit",
    env: {
        ...process.env,
        X4_DEV_URL: `http://${host}:${port}`,
    },
});

// quitting Electron ends the command
desktop.once("exit", (code) => stop(code ?? 0));
