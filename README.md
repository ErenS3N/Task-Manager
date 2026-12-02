# Task Manager v3

Desktop task manager built with Electron Forge.

## Prerequisites

- Node.js (LTS recommended)
- pnpm

Enable pnpm with Corepack if it is not already installed:

```bash
corepack enable
```

## Run the app

1. Clone the repository and open a terminal in the project folder.
2. Install dependencies:

   ```bash
   pnpm install
   ```

3. Start the application in development mode:

   ```bash
   pnpm start
   ```

Electron Forge will build the application and open the Task Manager window.

## Build a distributable

Create a packaged application for the current platform:

```bash
pnpm package
```

Create platform-specific installers or archives:

```bash
pnpm make
```

Build artifacts are written to the `out` directory.

## Publish a Windows release

1. Update the `version` in `package.json`.
2. Push a matching version tag, such as `v3.0.1`:

   ```bash
   git tag v3.0.1
   git push origin v3.0.1
   ```

The `Publish Windows Release` workflow builds the Squirrel.Windows installer and publishes `RELEASES`, the full `.nupkg`, and the setup `.exe` to a GitHub Release. The tag must match the package version. The updater is configured for this repository, which must be public for `update.electronjs.org` to serve updates; draft and prerelease releases are not update targets.

## Available scripts

| Command | Description |
| --- | --- |
| `pnpm start` | Run the app in development mode. |
| `pnpm package` | Package the app for the current platform. |
| `pnpm make` | Create installers or archives for the current platform. |
| `pnpm test` | Run the Vitest unit tests against in-memory SQLite databases. |
| `pnpm test:e2e` | Build an E2E-enabled app and run Playwright serially against Electron. |
| `pnpm package:e2e` | Build the app with the test-only Electron inspector fuse enabled. |
| `pnpm lint` | Run ESLint on application source, unit tests, and E2E tests. |
| `pnpm format` | Format source and test files with Prettier. |
| `pnpm format:check` | Check formatting without changing files. |

## Run unit tests

Run `pnpm test` to test task database operations without launching Electron or
accessing the application's persistent database.