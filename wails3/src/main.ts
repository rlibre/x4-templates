// The interface: a header, a view of a text file and a status bar.

import {
    Application,
    Button,
    Component,
    ComponentProps,
    Flex,
    formatIntlDate,
    HBox,
    Icon,
    Label,
    VBox,
} from "x4js";

import { host, type TextFile } from "./host";
import icons from "./icons";
import "./main.scss";

interface AppHeaderProps extends ComponentProps {
    icon: string;           // the id of the icon, from icons.ts
    title: string;          // the title shown next to it
}

/**
 * The title line of the window: an icon and a title.
 */
class AppHeader extends HBox<AppHeaderProps> {
    /**
     * Builds the icon and the title given in props.
     */
    constructor(props: AppHeaderProps) {
        super(props);

        this.setContent([
            new Icon({
                cls: "icon",
                iconId: props.icon,
            }),

            new Label({
                cls: "title",
                text: props.title,
            }),
        ]);
    }
}

/**
 * Shows a text file chosen with the file dialog of the system.
 */
class FileView extends VBox {
    declare refs: {
        path: Label,        // the path of the file shown
        text: Component,    // its content
    };

    /**
     * Builds the toolbar, with its button, and the empty text.
     */
    constructor() {
        super({
            flex: true,
        });

        this.setContent([
            new HBox({
                cls: "toolbar",
                content: [
                    new Button({
                        label: "Open a text file...",
                        click: () => this._openFile(),
                    }),

                    this.refs.path = new Label({
                        cls: "path",
                        text: "",
                    }),
                ],
            }),

            this.refs.text = new Component({
                tag: "pre",
                cls: "text",
                flex: true,
            }),
        ]);
    }

    /**
     * Asks the Go side for a file, then shows its path and its content, or
     * the error of Go when the file cannot be read.
     */
    private async _openFile() {
        // the file chosen; a rejection carries the text of the Go error
        let file: TextFile | null = null;
        try {
            file = await host.openTextFile();
        }
        catch (error) {
            this.refs.path.setText((error as Error).message);
            return;
        }

        // null: the user cancelled, the view stays as it is
        if (!file) {
            return;
        }

        this.refs.path.setText(file.path);
        this.refs.text.setContent(file.text);
    }
}

/**
 * The bottom line: what the application runs on, and the time.
 */
class StatusBar extends HBox {
    declare refs: {
        host: Label,        // name, version, runtime and platform
        clock: Label,       // the date and time, updated each second
    };

    /**
     * Builds the two labels and starts the clock.
     */
    constructor() {
        super({});

        this.setContent([
            this.refs.host = new Label({
                cls: "host",
                text: "",
            }),

            new Flex(),

            this.refs.clock = new Label({
                cls: "clock",
                icon: icons.clock,
            }),
        ]);

        // filled at once
        this._updateHost();
        this._updateClock();

        // then the clock, each second
        this.setInterval("clock", 1000, () => {
            this._updateClock();
        });
    }

    /**
     * Shows what the Go side tells about the application.
     */
    private async _updateHost() {
        const info = await host.getInfo();
        this.refs.host.setText(
            `${info.name} ${info.version} - ${info.runtime} - ${info.platform}`
        );
    }

    /**
     * Shows the current date and time.
     */
    private _updateClock() {
        const now = new Date();
        this.refs.clock.setText(
            formatIntlDate(now, "j d o H:I:S")
        );
    }
}

/**
 * The whole window: the header, the file view and the status bar.
 */
class MainView extends VBox {
    /**
     * Builds the three parts, from top to bottom.
     */
    constructor() {
        super({});

        this.setContent([
            new AppHeader({
                icon: icons.app,
                title: "Desktop application",
            }),

            new FileView(),

            new StatusBar(),
        ]);
    }
}

/**
 * The application: shows the main view.
 */
class App extends Application {
    /**
     * Creates the application and its main view.
     */
    constructor() {
        super({});

        this.setMainView(
            new MainView(),
        );
    }
}

new App();
