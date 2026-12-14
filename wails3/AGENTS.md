# Instructions for AI coding agents

This project is built with [x4js](https://x4js.org), a TypeScript object-component UI framework.
The x4js API is small and specific. It is not React, Vue or any other framework: code written from the habits of those frameworks does not compile.

## Mandatory reading

Before writing, changing or reviewing any code in this project, read these three files:

- `node_modules/x4js/aiguide.md`: the development rules of x4js (what to build).
- `node_modules/x4js/aicoding.md`: the rules of writing the code (layout, comments, naming).
- `node_modules/x4js/aicontext.md`: the exact API signatures.

`node_modules/x4js/types/x4.d.ts` holds the declarations of all of x4js in one file: a reference to search when `aicontext.md` is not enough.

Also read, when the task needs it:

- `node_modules/x4js/aicli.md`: before running or changing an `x4js` command (`x4js dev`, `x4js build`...) or `x4.config.json`.
- `node_modules/x4js/changelog.md`: whenever the version of x4js changes in this project, before changing any code.

Read these files by their exact path: search tools usually skip `node_modules`.
If they are missing, run `npm install` first.

## Rules

1. The rules in `aiguide.md` and `aicoding.md` are mandatory development rules for this project, not suggestions or recommendations. Follow every one of them, in every change, however small.
2. When a rule in `aiguide.md` or `aicoding.md` conflicts with a habit or a common practice from another framework, the rule wins.
3. Never write an x4js API from memory. If a class, method or option is in neither `aicontext.md` nor `node_modules/x4js/src/`, it does not exist.
4. When `aiguide.md` does not cover a case, read the sources in `node_modules/x4js/src/` before writing code.
5. When a request cannot be done without breaking a rule of `aiguide.md` or `aicoding.md`, say so and ask before going on. Never break a rule silently.
6. After an update of x4js, check the existing code against `changelog.md` and adapt it to every change that affects it, as part of the update.
