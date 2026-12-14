// What the interface can ask the Go side (app.go).
//
// To add a function: write an exported method on App in app.go, declare
// it in GoApp and in Host below, and forward it in `host`.

export interface HostInfo {
    name: string;           // the name of the application
    version: string;        // its version
    runtime: string;        // "Wails v2.17.2"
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

// The methods of App, as Wails gives them to the page: same names as in
// Go, each returning a promise. An error returned by Go rejects it.
interface GoApp {
    GetInfo(): Promise<HostInfo>;
    OpenTextFile(): Promise<TextFile | null>;
}

declare global {
    interface Window {
        go: {
            main: {
                App: GoApp;
            };
        };
    }
}

export const host: Host = {
    getInfo: () => window.go.main.App.GetInfo(),
    openTextFile: () => window.go.main.App.OpenTextFile(),
};
