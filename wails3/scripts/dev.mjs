// npm run dev: builds a dev executable, starts `x4js dev`, then opens the
// application on the dev server. Closing the application stops everything.
//
// The executable is built once: a change in the interface reloads the
// window, a change in a .go file needs to stop the command and run it
// again.

import net from "node:net";
import { spawn } from "node:child_process";
import { buildExecutable, buildInterface, executablePath, readProjectJson, ROOT, X4JS } from "./tools.mjs";

/**
 * The address of the dev server, from x4.config.json; throws when it
 * sets no port, since the application must know where to connect.
 */
function readDevAddress() {
    const config = readProjectJson("x4.config.json");

    // the host and the port of the dev section; the host of x4js by default
    let host = "127.0.0.1";
    let port = undefined;
    if (config.dev) {
        host = config.dev.host ?? host;
        port = config.dev.port;
    }

    // without a port, x4js picks one the application cannot know
    if (!port) {
        throw new Error("x4.config.json must set dev.port: the application needs to know where to connect");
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

// the interface in bin, so the Go program finds a file to embed; the
// window will not show this copy, but the one of the dev server
buildInterface(true);

// the dev executable, next to the one of `npm run build`
const executable = executablePath("-dev");
buildExecutable(executable, false);

// the dev server: rebuilds the interface at each change and tells the
// page to reload
const server = spawn(process.execPath, [X4JS, "dev"], {
    cwd: ROOT,
    stdio: "inherit",
});

let application = undefined;    // the running application, once the server is up

/**
 * Stops the server and the application, then this script with code.
 */
function stop(code) {
    server.kill();
    if (application) {
        application.kill();
    }

    process.exit(code);
}

// the server stopped by itself (an error): the rest stops with it
server.once("exit", (code) => stop(code ?? 1));

// Ctrl+C or a kill: everything stops
process.once("SIGINT", () => stop(0));
process.once("SIGTERM", () => stop(0));

// the application starts once the server answers
try {
    await waitForServer(host, port);
}
catch (error) {
    console.error(error.message);
    stop(1);
}

// FRONTEND_DEVSERVER_URL: the application asks its pages to that server
// instead of the copy embedded in the executable (see main.go)
application = spawn(executable, [], {
    cwd: ROOT,
    stdio: "inherit",
    env: {
        ...process.env,
        FRONTEND_DEVSERVER_URL: `http://${host}:${port}`,
    },
});

// closing the window ends the command
application.once("exit", (code) => stop(code ?? 0));
