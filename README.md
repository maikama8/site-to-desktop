# Site to Desktop Pro

A production-ready Electron-based desktop wrapper for any website (Windows, macOS, Linux), with offline snapshots, rules, multi-profiles, installer UI, and license checks.

## Quick start

### Requirements
- Node 18+, npm
- **Valid CodeCanyon purchase code** (license required)

### Installation Steps

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Add your license:**
   - Open `config.json` in the project root
   - Add your CodeCanyon purchase code:
   ```json
   {
     "licenseKey": "YOUR-PURCHASE-CODE-HERE",
     "licenseApi": "https://zarachtech.com.ng/wp-json/licensor/license/view",
     "url": "https://your-website.com",
     ...
   }
   ```

3. **Build the application:**
   ```bash
   npm run dist
   ```

4. **Run the built app** from the `dist/` folder

### Development Mode
For testing during development:
```bash
npm start
```
Note: License validation is enforced in all modes. Without a valid license, you'll see a license activation page.

## Installation & packaging

- Dev run: npm start
- Build unpacked: npm run build (output in dist/)
- Dist packages: npm run dist (mac DMG/zip, Windows NSIS, Linux AppImage)
- Generate icons from assets/icon.png: npm run icons

## Customization guide

- App settings are persisted automatically (no code edits): Preferences (tray → Preferences…) or first-time installer.
- Profiles: run with a profile session
  - npm run start:profile -- --profile=<name>
- Rules: Preferences → Rules (allow/deny), or edit at runtime via IPC
- Theme: Preferences → primary color; Live Preview supports CSS/JS injection.

## Paths

- Main: main.js
- Window, tray, menu: src/window.js, src/tray.js, src/menu.js
- Config system: src/config.js, src/config_api.js
- Offline snapshots: src/offline/snapshot.js (data at userData/snapshots)
- Privacy & security: src/privacy.js, src/security.js
- **License Guard: src/license-guard.js (CRITICAL - strict enforcement, obfuscated)**
- License: src/license.js (encrypted at rest via src/secure.js)
- License failure page: assets/license-failure.html
- Preferences UI: assets/preferences.html
- Local pages (demo/offline): assets/pages/, assets/offline.html

## FAQ

### Q: How does licensing work?
**A:** The app uses **strict license enforcement** that cannot be bypassed:
- You must add your CodeCanyon purchase code to `config.json` before building
- License is validated on every app launch against the Elite Licenser API
- License is re-validated every hour during runtime
- If validation fails, app shows license activation instructions and blocks all functionality
- **DO NOT** attempt to remove or modify license validation code in `src/license-guard.js`

### Q: What if I don't have a license?
Purchase one from CodeCanyon: [https://codecanyon.net/user/zarachtech](https://codecanyon.net/user/zarachtech)

### Q: How do I set my site URL?
**A:** Edit `url` field in `config.json`, then rebuild with `npm run dist`

### Q: How do I change the app name/icon?
**A:** Edit `config.json` (productName, title) and replace `assets/icon.png`, then run `npm run icons` to generate platform icons

### Q: Where are snapshots stored?
**A:** macOS: `~/Library/Application Support/<ProductName>/snapshots`

### Q: How do I switch profiles?
**A:** `npm run start:profile -- --profile=storeA` (config is profile-scoped)

## Feature list

- **Strict license enforcement** - Obfuscated, unbypassable license validation via Elite Licenser API
- **Periodic license re-validation** - Validates every hour during runtime to prevent tampering
- Secure runtime (contextIsolation, no nodeIntegration, sandbox)
- Offline snapshot fallback with inline assets + scheduled snapshots
- Rules engine (allow/deny) + per-origin CSS/JS injection
- Multi-profile sessions + tray profile switch
- Preferences UI (URL/title/size/kiosk/rules/theme) + Live CSS/JS preview
- Tray: New Window, Pages, Print Options, Clipboard history, DevTools, Clear cache
- Fast loading animation, mac-style window controls overlay
- HTTPS-only upgrade/block, third‑party cookie stripping, geolocation permission control
- Analytics webhook stub, external API request IPC
- Import/Export settings, Check for updates
- Obfuscation script (npm run obfuscate) and encrypted license storage

## Changelog

- 1.1.0
  - Added installer UI with license validation, demo loader, faster loader, print options, offline page, and many protections
- 1.0.0
  - Initial wrapper, snapshots, rules, profiles, tray, preferences
