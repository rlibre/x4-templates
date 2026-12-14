// The interface: a single view that says hello.

import { Application, Component } from "x4js";
import "./main.scss";

/**
 * The whole window: a greeting.
 */
class MainView extends Component {
    /**
     * Builds the view and its text.
     */
    constructor() {
        super({ cls: "main-view" });

        this.setContent("Hello x4");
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

        this.setMainView(new MainView());
    }
}

new App();
