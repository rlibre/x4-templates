// Entry point: creates the window and gives it the interface built by x4js.
//
// The application is two programs in one executable:
//
//   - the interface, written in TypeScript (src), which runs in the web
//     view of the system and has no access to the machine;
//   - this Go program, which owns the window and does everything the
//     interface cannot do (files, dialogs, network, processes...).
//
// The only door between the two is the list of services given to
// application.New below. What the interface can ask is therefore decided
// here and in app.go, nowhere else.

package main

import (
	"embed"
	"log"

	"github.com/wailsapp/wails/v3/pkg/application"
)

// assets is the interface, as written by `x4js build` in the bin folder.
// The go:embed line makes the compiler copy the whole folder into the
// executable, which is why there is a single file to distribute.
//
// Three rules come with it:
//
//   - The path is relative to this file and cannot go up ("../x" is
//     refused). The built interface has to live in this folder or below.
//   - The folder must contain at least one file when the Go code is
//     compiled, otherwise the compiler stops with "pattern all:bin: no
//     matching files found". The scripts of package.json build the
//     interface first; a plain `go build` or `go vet` on a fresh copy
//     does not.
//   - Without the "all:" prefix, files whose name starts with "." or "_"
//     are left out.
//
//go:embed all:bin
var assets embed.FS

// main creates the application and its window, then runs it until the
// window is closed.
func main() {
	// The application: its name, the services the interface can call, and
	// where its pages come from.
	//
	// The files of assets are under "bin/": Wails looks for index.html in
	// them and serves the folder that holds it as the root of the site.
	//
	// BundledAssetFileServer serves the files of assets and, at
	// /wails/runtime.js, the JavaScript runtime of Wails that src/host.ts
	// loads. When the environment variable FRONTEND_DEVSERVER_URL is set
	// (npm run dev) and the build has no "production" tag, the files are
	// asked to that server instead: the interface of `x4js dev`, rebuilt
	// at each change, without recompiling the Go code.
	app := application.New(application.Options{
		Name: project.Name,

		// Each exported method of each service is callable from
		// TypeScript, under the name "<package>.<type>.<method>":
		// "main.App.GetInfo" here. A second type is added by listing a
		// second service.
		Services: []application.Service{
			application.NewService(&App{}),
		},

		Assets: application.AssetOptions{
			Handler: application.BundledAssetFileServer(assets),
		},

		// On macOS an application lives on without window; this one
		// quits with its window, as on the other systems.
		Mac: application.MacOptions{
			ApplicationShouldTerminateAfterLastWindowClosed: true,
		},
	})

	// The window, opened on index.html. MinWidth, MinHeight, MaxWidth and
	// MaxHeight are the other size options.
	app.Window.NewWithOptions(application.WebviewWindowOptions{
		Title:  project.Name,
		Width:  1000,
		Height: 700,

		// Colour of the window before the page is drawn: the value of
		// --background-primary in src/main.scss, so the window does not
		// flash white at startup.
		BackgroundColour: application.NewRGB(4, 49, 73),

		URL: "/",
	})

	// Run returns when the application ends, or at once with an error if
	// it could not start: code placed after it does not run at startup.
	// The production build of the Windows executable has no console, so
	// this message is not shown there; it is with `npm run dev`.
	err := app.Run()
	if err != nil {
		log.Fatal(err)
	}
}
