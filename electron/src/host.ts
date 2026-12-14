// What the interface can ask the desktop shell.
//
// Types only: this file is shared by the interface (src) and by the shell
// (desktop), which run in different processes.
//
// To add a function: declare it here, answer it in desktop/main.ts and
// forward it in desktop/preload.ts.

export interface HostInfo {
    name: string;           // the name of the application
    version: string;        // its version
    runtime: string;        // "Electron 45.7.0"
    platform: string;       // the system, as node names it: "win32", "darwin" (macOS), "linux"...
}

export interface TextFile {
    path: string;           // the full path of the file
    text: string;           // its content
}

export interface Host {
    /**
     * Describes the application and what it runs on.
     */
    getInfo(): Promise<HostInfo>;

    /**
     * Asks the user for a text file. Resolves to null when cancelled.
     */
    openTextFile(): Promise<TextFile | null>;
}

declare global {
    interface Window {
        host: Host;
    }
}
