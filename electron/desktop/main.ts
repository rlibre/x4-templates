// Main process: creates the window and answers the requests of the interface.

import fs from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { app, BrowserWindow, dialog, ipcMain, shell } from "electron";
import type { HostInfo, TextFile } from "../src/host";

// Address of `x4js dev`, set by scripts/dev.mjs. Undefined once built.
const DEV_URL = process.env.X4_DEV_URL;

// The page of the application: the dev server, or the built file.
const APP_URL = DEV_URL ?? pathToFileURL(path.join(__dirname, "../app/index.html")).href;

/**
 * True when url is the page of the application: the same file once built,
 * the same origin under the dev server.
 */
function isApplicationPage(url: string) {
    const page = new URL(APP_URL);
    const target = new URL(url);

    // built: the page is a file, only that file is the application
    const isBuilt = page.protocol === "file:";
    if (isBuilt) {
        return target.protocol === "file:" && target.pathname === page.pathname;
    }

    // dev server: any page it serves
    return target.origin === page.origin;
}

/**
 * Opens a web link in the browser of the system; any other kind of link
 * is ignored.
 */
function openInBrowser(url: string) {
    const { protocol } = new URL(url);

    const isWebLink = protocol === "https:" || protocol === "http:";
    if (isWebLink) {
        shell.openExternal(url);
    }
}

/**
 * Creates the window of the application and loads its page.
 */
function createWindow() {
    // the window; the interface runs isolated, with only the preload's host
    const win = new BrowserWindow({
        width: 1000,
        height: 700,
        webPreferences: {
            preload: path.join(__dirname, "preload.js"),
            contextIsolation: true,
            nodeIntegration: false,
            sandbox: true,
        },
    });

    // The window only ever shows the application: any other page loaded
    // in it would receive window.host. Web links open in the browser.
    win.webContents.setWindowOpenHandler(({ url }) => {
        openInBrowser(url);
        return { action: "deny" };
    });

    win.webContents.on("will-navigate", (event, url) => {
        if (isApplicationPage(url)) {
            return;
        }

        event.preventDefault();
        openInBrowser(url);
    });

    // then the page of the application
    win.loadURL(APP_URL);
}

// ### Requests of the interface ################################################

// host.getInfo: the application and what it runs on
ipcMain.handle("host:getInfo", (): HostInfo => {
    return {
        name: app.getName(),
        version: app.getVersion(),
        runtime: `Electron ${process.versions.electron}`,
        platform: process.platform,
    };
});

// host.openTextFile: a file chosen by the user, or null when cancelled
ipcMain.handle("host:openTextFile", async (event): Promise<TextFile | null> => {
    // the dialog of the system, over the window that asked
    const win = BrowserWindow.fromWebContents(event.sender);
    const result = await dialog.showOpenDialog(win, {
        properties: ["openFile"],
    });

    // cancelled, or nothing chosen
    const hasNoFile = result.canceled || !result.filePaths.length;
    if (hasNoFile) {
        return null;
    }

    // the file chosen, whole
    const filename = result.filePaths[0];
    return {
        path: filename,
        text: await fs.readFile(filename, "utf8"),
    };
});

// ### Life of the application ##################################################

app.whenReady().then(() => {
    createWindow();

    // macOS: the application stays alive without window, clicking its
    // icon opens a new one.
    app.on("activate", () => {
        const hasNoWindow = BrowserWindow.getAllWindows().length === 0;
        if (hasNoWindow) {
            createWindow();
        }
    });
});

// all windows closed: the application quits, except on macOS (see above)
app.on("window-all-closed", () => {
    const isMac = process.platform === "darwin";
    if (!isMac) {
        app.quit();
    }
});
