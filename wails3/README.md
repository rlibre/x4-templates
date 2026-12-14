# x4js desktop application

An [x4js](https://x4js.org) application in a [Wails 3](https://wails.io) window: the interface is written in TypeScript, the system side in Go. The result is a single executable, which uses the web view of the system.

## Requirements

- [Go](https://go.dev/dl/), at least the version written in `go.mod`.
- On Windows, the WebView2 runtime.
- On macOS and Linux, a C compiler and the libraries Wails needs: see the [installation page of Wails](https://wails.io/getting-started/installation).

On Linux, Wails builds with GTK 4 and WebKitGTK 6.0 by default. Where GTK 4 is too old for Wails (the GTK 4.8 of Debian 12 lacks `GtkFileDialog`), build with GTK 3 and WebKitGTK 4.1: the `gtk3` tag, given in the `GO_TAGS` variable, for `npm run dev` as for `npm run build`.

```
GO_TAGS=gtk3 npm run build
```

`GO_TAGS` holds Go build tags, separated by commas; the scripts add them to their own (`production` for `npm run build`).

The `wails3` command is not needed: the scripts call `go` directly. Wails is downloaded by Go, at the version written in `go.mod`, at the first build.

## Develop

```
npm install
npm run dev
```

`npm run dev` builds the interface and a dev executable, `dist/<name>-dev`, then starts `x4js dev` and opens the application on it.

- A change in the interface reloads the window.
- A change in a `.go` file is not reloaded: stop the command and run it again.
- Closing the window stops the command.

On Windows, the dev executable loads its pages under the name `wails.localhost`, which the dev server refuses by default: `dev.allowedHosts` in `x4.config.json` lets it through (x4js 2.3.36 at least).

The developer tools of the web view are available in this executable, not in the one of `npm run build`: Wails enables them in builds without the `production` tag.

## Build

```
npm run build
```

`npm run build` builds the interface, then the executable, `dist/<name>`, with `.exe` on Windows. It contains the interface: it is the only file to distribute. It is built for the system the command runs on.

The executable has no icon, and no installer is made. `wails3 generate build-assets` writes the icons, manifests and packaging files of Wails in a `build` folder; they are then used with the `wails3` and `task` commands, as the Wails documentation describes.

## How it is organized

| File or folder | Content |
|---|---|
| `src` | The x4js interface. It has no access to the system. |
| `app.go` | The Go side: what the interface can ask. |
| `main.go` | Creates the window and gives it the interface. |
| `public` | `index.html`, copied to the output. |
| `bin` | The interface built by x4js. `main.go` compiles it into the executable. |
| `scripts` | The scripts of `npm run dev` and `npm run build`. |
| `dist` | The executables. |

## Calling Go from the interface

The interface cannot read a file or open a system dialog by itself. It asks the Go side through `host`:

```ts
import { host } from "./host";

const file = await host.openTextFile();
```

To add a function, edit two files:

1. `app.go`: write an exported method on `App`. It can return nothing, a value, an error, or a value and an error.
2. `src/host.ts`: declare it in `Host` and forward it in `host`, with the name of the Go method.

A call returns a promise. An error returned by Go rejects it with an `Error` whose `message` is the text of the error. Values that cross the boundary are converted to JSON: the `json` names of a Go struct are the field names seen by the interface.

`src/host.ts` calls Go through the JavaScript runtime of Wails, which the application serves at `/wails/runtime.js`. Its types are declared by hand in `src/wails.d.ts`: add there the parts of the runtime you start to use (events, clipboard, window...).

The comments of `app.go` describe these rules in more detail.

## Name and version

The name and the version of the application are the ones of `package.json`: the title of the window, the name of the executable, and what `GetInfo` returns. `x4js create` writes the name of the project there. The module name is the first line of `go.mod`.
