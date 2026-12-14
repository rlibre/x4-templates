// What the interface can ask the Go side.
//
// Every exported method of App is callable from the interface; an
// unexported one (lower-case first letter) is not. To add a function:
// write the method here, then declare and forward it in src/host.ts.
//
// # Rules of a call
//
// The interface gets a promise for each call. What a method returns
// decides how the promise ends:
//
//	func (a *App) F()                 resolves with nothing
//	func (a *App) F() T               resolves with the value
//	func (a *App) F() error           rejects if the error is not nil
//	func (a *App) F() (T, error)      one or the other
//
// A rejected promise carries an Error whose message is the text of the
// error (err.Error()): write messages that can be shown to the user as
// they are.
//
// # What crosses the boundary
//
// Arguments and results are converted with encoding/json, in both
// directions. In practice:
//
//   - only the exported fields of a struct are sent. Their name is the
//     one of the json tag; without tag it is the Go name, capital
//     included. Always write the tag: it is the name TypeScript sees;
//   - a nil pointer, slice or map arrives as null;
//   - encoding/json cannot convert a function or a channel. For anything
//     tied to this process (an open file, a connection), send an
//     identifier and keep the value here;
//   - everything is copied: changing an object on one side changes
//     nothing on the other.
//
// # Several calls at once
//
// The interface can start a second call before the first one has
// answered: do not assume that the methods run one after the other.
// Whatever they share in App needs a sync.Mutex.
//
// # Speaking first
//
// A method only answers a question of the interface. To tell it something
// it did not ask (progress of a long task, a file that changed), send an
// event with application.Get().Event.Emit("name", data): the interface
// receives it with Events.On("name", callback), from the runtime loaded
// in src/host.ts.

package main

import (
	_ "embed"
	"encoding/json"
	"os"
	goruntime "runtime"
	"runtime/debug"

	"github.com/wailsapp/wails/v3/pkg/application"
)

// projectFile is package.json, copied into the executable at compile
// time. Its name and its version are the ones of the application: the
// title of the window, GetInfo, and the name of the executable built by
// the scripts. `x4js create` writes the name of the project there. A
// change in package.json therefore needs a rebuild to be seen here.
//
//go:embed package.json
var projectFile []byte

// project is read once, before main starts.
var project = readProject()

// projectConfig names the few keys of package.json this program uses.
// Keys that are not listed are ignored: add a field to read another one.
type projectConfig struct {
	Name    string `json:"name"`    // the name of the application
	Version string `json:"version"` // its version, "1.0.0"
}

// readProject reads the copy of package.json compiled in, and stops the
// program when it is malformed: such an error shows at the first start
// after the build, never later on the machine of a user.
func readProject() projectConfig {
	var config projectConfig
	err := json.Unmarshal(projectFile, &config)
	if err != nil {
		panic("package.json: " + err.Error())
	}

	return config
}

// wailsVersion returns the version of the Wails module the application
// was built with ("v3.1.0"), or an empty text if the build has no record
// of its modules. The Go compiler writes that record in the executable:
// nothing has to be kept in sync by hand.
func wailsVersion() string {
	info, hasInfo := debug.ReadBuildInfo()
	if !hasInfo {
		return ""
	}

	for _, dep := range info.Deps {
		isWails := dep.Path == "github.com/wailsapp/wails/v3"
		if isWails {
			return dep.Version
		}
	}

	return ""
}

// App is the service given to the interface in main.go. There is one for
// the whole program: fields added to it are the state of the Go side,
// kept from one call to the next.
type App struct{}

// HostInfo is the answer of GetInfo. Its shape is repeated by hand in
// src/host.ts: a field added here must be added there.
type HostInfo struct {
	Name     string `json:"name"`     // the name of the application
	Version  string `json:"version"`  // its version
	Runtime  string `json:"runtime"`  // "Wails v3.1.0"
	Platform string `json:"platform"` // "windows", "darwin" (macOS) or "linux"
}

// GetInfo describes the application and what it runs on.
func (a *App) GetInfo() HostInfo {
	return HostInfo{
		Name:     project.Name,
		Version:  project.Version,
		Runtime:  "Wails " + wailsVersion(),
		Platform: goruntime.GOOS,
	}
}

// TextFile is a file read by OpenTextFile: where it is, and its content.
type TextFile struct {
	Path string `json:"path"` // the full path of the file
	Text string `json:"text"` // its content
}

// OpenTextFile asks the user for a file with the dialog of the system,
// and returns its content, or nil when the user cancels. Dialogs only
// exist on the Go side: the JavaScript runtime of Wails has none.
//
// The dialog is opened without options. Among others, SetTitle and
// AddFilter set its title and the kinds of files it shows:
//
//	AddFilter("Text (*.txt, *.md)", "*.txt;*.md")
//
// The file is read whole into memory and sent as one text: fine for
// documents, not for a file of several hundred megabytes. Its bytes are
// taken as UTF-8; those that are not arrive as the replacement character.
func (a *App) OpenTextFile() (*TextFile, error) {
	// the dialog of the system, over the active window: the one whose
	// button was clicked; with no active window (nil), it opens alone
	app := application.Get()
	dialog := app.Dialog.OpenFile().AttachToWindow(app.Window.Current())

	// the choice of the user; a cancel is reported as an empty path, or on
	// Windows as an error: Wails keeps that error in an internal package,
	// where it cannot be told apart from a failure of the dialog. Both end
	// as "nothing chosen", the interface receives null
	path, err := dialog.PromptForSingleSelection()
	isCancelled := err != nil || path == ""
	if isCancelled {
		return nil, nil
	}

	// the file chosen, whole; a file that cannot be read rejects the call
	data, err := os.ReadFile(path)
	if err != nil {
		return nil, err
	}

	return &TextFile{Path: path, Text: string(data)}, nil
}
