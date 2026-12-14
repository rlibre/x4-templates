// npm run build: builds the interface, then the executable that contains
// it, in dist.

import { buildExecutable, buildInterface, executablePath } from "./tools.mjs";

// the interface first: the Go program copies bin into the executable
buildInterface(false);

// then the executable to distribute
const output = executablePath("");
buildExecutable(output, true);

console.log(`built      ${output}`);
