// What the interface can ask the Go side (app.go).
//
// To add a function: write an exported method on App in app.go, declare
// it in Host below, and forward it in `host`.

export interface HostInfo {
    name: string;           // the name of the application
    version: string;        // its version
    runtime: string;        // "Wails v3.1.0"
    platform: string;       // "windows", "darwin" (macOS) or "linux"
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

// The runtime of Wails, served by the application itself (main.go).
const RUNTIME_URL = "/wails/runtime.js";

// The runtime, loaded once, when the page starts. An import of a variable,
// not of a text: the bundler cannot follow it, so it leaves it to the page,
// and TypeScript types it with the declaration of wails.d.ts.
const runtime = import(RUNTIME_URL) as Promise<WailsRuntime>;

/**
 * Calls the method of App named method, with args; the promise ends as
 * the Go method returns (see app.go).
 */
async function callApp<T>(method: string, ...args: unknown[]): Promise<T> {
    const { Call } = await runtime;
    return Call.ByName(`main.App.${method}`, ...args);
}

export const host: Host = {
    getInfo: () => callApp<HostInfo>("GetInfo"),
    openTextFile: () => callApp<TextFile | null>("OpenTextFile"),
};
