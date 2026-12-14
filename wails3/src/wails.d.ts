// The part of the JavaScript runtime of Wails this interface uses.
//
// The application serves the runtime at /wails/runtime.js (main.go): it is
// not an npm package, so its types are declared here by hand. The full API
// (Events, Dialogs, Clipboard, Window...) is described in the Wails
// documentation, "Runtime" section; declare here what you start to use.

interface WailsRuntime {
    Call: {
        /**
         * Calls the Go method named "<package>.<type>.<method>" with args.
         * Rejects with an Error whose message is the text of the Go error.
         */
        ByName(methodName: string, ...args: unknown[]): Promise<any>;
    };
}
