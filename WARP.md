# WARP.md

This file provides guidance to WARP (warp.dev) when working with code in this repository.

## Commands

- Install deps
  - npm install
- Run app (development)
  - npm start
- Run app with a specific profile/session (persist:PROFILE)
  - npm run start:profile -- --profile=<name>
- Lint
  - npm run lint
- Test (all)
  - npm test
- Test (single file or name)
  - npx jest __tests__/rules.test.js
  - npx jest -t "deny blocks"
- Build unpacked (for local inspection)
  - npm run build
- Create installers/distributables
  - npm run dist
- Generate platform icons from assets/icon.png
  - npm run icons
- Capture offline snapshot (uses Playwright)
  - npm run snapshot

Notes:
- First Playwright run may download a browser; allow it to proceed.
- Auto-updates are wired via electron-updater but require signing/provider config before they function.

## Project structure and architecture

- Entry: main.js
  - Initializes logging, **STRICT LICENSE VALIDATION** (cannot be bypassed), security hardening, loads config, creates main window, installs tray, IPC, and offline fallback. Enforces single-instance.
- License Guard: src/license-guard.js
  - **CRITICAL MODULE** - Obfuscated license enforcement that validates purchase codes against the Elite Licenser API. Blocks all app functionality if validation fails. Includes periodic re-validation during runtime.
- Preload: src/preload.js
  - Exposes a minimal API: getVersion(), takeSnapshot(). No nodeIntegration in renderer; contextIsolation enabled.
- Window management: src/window.js
  - Creates BrowserWindow with state persistence (electron-window-state), secure webPreferences, download handling (will-download), and hooks rules + offline fallback on crashes.
- Config: src/config.js
  - Defaults are merged with repo-level config.json and persisted user overrides via electron-store. File watcher triggers reload in-process.
- Rules engine: src/rules.js
  - Glob-like allow/deny patterns for navigation and optional per-origin CSS/JS injection. Applied to will-navigate and window-open. Keeps external links in default browser by default.
- Offline snapshots: src/offline/snapshot.js
  - captureSnapshot(url) uses Playwright Chromium to save index.html and a preview.png under userData/snapshots/<timestamp> and marks latest. ensureOfflinePage(win) switches to latest snapshot or a minimal offline page on load failures.
- Tray: src/tray.js
  - System tray with Show/Hide, Preferences, Take Snapshot, Kiosk toggle, Quit.
- Preferences UI: assets/preferences.html via src/preferences.js
  - Simple form to edit url/title/size/kiosk and rules allow/deny; uses preload IPC (getConfig/updateConfig).
- Tests: __tests__/rules.test.js with Jest (configured in jest.config.cjs).
- Lint: ESLint (StandardJS) via .eslintrc.cjs.
- Packaging: electron-builder configured in package.json (build section) for macOS, Windows (NSIS), Linux (AppImage). Extra resource mapping includes snapshots.

## Configuration surface

- config.json (repo root) provides base values; user overrides are persisted automatically.
  - **licenseKey** (REQUIRED): CodeCanyon purchase code for license validation
  - **licenseApi**: Elite Licenser API endpoint (default: https://zarachtech.com.ng/wp-json/licensor/license/view)
  - url, width, height, title, kiosk
  - rules: { allow: string[], deny: string[], inject: { [origin]: { css?: string, js?: string } } }
  - profiles: { [name]: Partial<config> } // per-profile overrides merged when run with that profile

Behavior highlights
- **LICENSE ENFORCEMENT**: App will NOT start without a valid license key in config.json. Shows license failure page with activation instructions if validation fails.
- License is validated on startup and periodically re-validated every hour during runtime.
- External navigation opens in the default browser unless explicitly allowed via rules.
- Offline fallback: if navigation fails, the app loads the latest snapshot if available.
- Downloads save to the OS Downloads folder by default.

## License Activation Workflow

1. User purchases the app from CodeCanyon
2. User downloads and extracts the source code
3. User opens `config.json` and adds their purchase code:
   ```json
   {
     "licenseKey": "THEIR-PURCHASE-CODE",
     "licenseApi": "https://zarachtech.com.ng/wp-json/licensor/license/view",
     ...
   }
   ```
4. User builds the app: `npm run dist`
5. Built app validates license on every launch
6. If validation fails, user sees license-failure.html with instructions

**IMPORTANT**: The license guard (src/license-guard.js) uses obfuscation and strict enforcement. Do NOT modify or remove license validation code.

## CI / Misc

- No CI is configured here. If adding GitHub Actions, ensure Playwright browser provisioning in the job for snapshot steps.
