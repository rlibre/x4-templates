// The interface: a header, an empty body and a status bar with a clock.

import {
    Application,
    ComponentProps,
    Flex,
    formatIntlDate,
    HBox,
    Icon,
    Label,
    VBox,
} from "x4js";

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
 * The bottom line: the date and the time.
 */
class StatusBar extends HBox {
    declare refs: {
        clock: Label,       // the date and time, updated each second
    };

    /**
     * Builds the clock and starts it.
     */
    constructor() {
        super({});

        this.setContent([
            new Flex(),

            this.refs.clock = new Label({
                cls: "clock",
                icon: icons.clock,
            }),
        ]);

        // filled at once
        this._updateClock();

        // then each second
        this.setInterval("clock", 1000, () => {
            this._updateClock();
        });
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
 * The whole window: the header, the body and the status bar.
 */
class MainView extends VBox {
    /**
     * Builds the three parts, from top to bottom.
     */
    constructor() {
        super({
            cls: "app",
        });

        this.setContent([
            new AppHeader({
                icon: icons.app,
                title: "Basic application",
            }),

            new VBox({
                cls: "body",
                flex: true,
            }),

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
