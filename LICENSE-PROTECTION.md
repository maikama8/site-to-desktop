# License Protection System

## Overview
This application uses a **multi-layered license protection system** to prevent unauthorized use and code theft.

## Protection Layers

### 1. **Obfuscated Credentials Module** (`src/license-credentials.js`)
- API endpoint and API key are **hardcoded and heavily obfuscated**
- Multiple encoding layers: Base64 → Hex → XOR encryption
- Runtime integrity checks with SHA-256 checksums
- Anti-debugging timing checks
- Decoy values returned if tampering detected
- **Never commit this file to public repositories**

### 2. **License Guard Module** (`src/license-guard.js`)
- Strict license validation with Elite Licenser API
- Machine fingerprinting using `node-machine-id`
- Hourly re-validation during runtime
- No bypass mechanisms (dev bypass removed)
- Integrity checks on credentials module
- **Never commit this file to public repositories**

### 3. **Config Protection**
- Sensitive fields (`licenseApi`, `licenseApiKey`, `bypassLicenseInDev`) removed from `config.json`
- Only `licenseKey` (purchase code) remains in config
- `config.json` is gitignored to prevent accidental commits
- `config.example.json` provided as template

### 4. **Build-Time Obfuscation**
- Automatic obfuscation before build/dist (`prebuild`, `predist` hooks)
- Aggressive obfuscation options:
  - String array rotation and shuffling
  - Control flow flattening (100%)
  - Dead code injection (100%)
  - Debug protection with intervals
  - Self-defending code
  - Unicode escape sequences
  - Object key transformation
  - Console output disabled

### 5. **Runtime Protection**
- Code freezing to prevent runtime modification
- Periodic license re-validation every hour
- Machine fingerprinting prevents license sharing
- Integrity checks throughout execution

### 6. **File Integrity Protection** (`src/license-integrity.js`)
- **Pre-startup checks**: Verifies all license files exist before app starts
- **Content verification**: Checks files contain required functions/exports
- **Size validation**: Detects truncated or corrupted files
- **Module loading tests**: Ensures files are valid JavaScript modules
- **Runtime file watching**: Monitors license files for deletion/modification (immediate)
- **Periodic integrity checks**: Re-validates file integrity every hour (alongside license validation)
- **Auto-shutdown on tampering**: App exits if files are deleted or modified
- **Cannot be bypassed**: If user deletes license files, app won't start

## Security Best Practices

### For Developers (Building from Source)
1. **Never commit sensitive files:**
   ```
   config.json
   src/license-credentials.js
   ```

2. **Always use `.gitignore`:**
   - These files are already in `.gitignore`
   - Double-check before pushing to public repos

3. **When building:**
   ```bash
   npm run dist
   ```
   - Obfuscation runs automatically via `predist` hook
   - Obfuscated files go to `build/license/`

4. **Update credentials:**
   - If API endpoint or key changes, update `src/license-credentials.js`
   - Update checksums in both `license-credentials.js` and `license-guard.js`

### For End Users (CodeCanyon Customers)
1. Download and extract the app
2. Copy `config.example.json` to `config.json`
3. Add your CodeCanyon purchase code:
   ```json
   {
     "licenseKey": "YOUR-PURCHASE-CODE",
     "url": "https://yoursite.com",
     ...
   }
   ```
4. Build the app:
   ```bash
   npm install
   npm run dist
   ```
5. The built app will validate your license on every launch

## What Changed
- ✅ **Removed** `licenseApi` from config (now hardcoded + obfuscated)
- ✅ **Removed** `licenseApiKey` from config (now hardcoded + obfuscated)
- ✅ **Removed** `bypassLicenseInDev` (no bypass allowed)
- ✅ **Added** multi-layer credential obfuscation
- ✅ **Added** runtime integrity checks
- ✅ **Added** file existence and integrity validation
- ✅ **Added** runtime file watching (monitors for deletion/tampering)
- ✅ **Added** anti-debugging protections
- ✅ **Added** automatic build-time obfuscation
- ✅ **Protected** sensitive files via `.gitignore`
- ✅ **Prevents** users from deleting license files to bypass

## License Validation Flow

### Startup (One-Time)
1. App starts → `main.js` calls `performIntegrityCheck()`
2. **File existence check**: Verify license-guard.js, license-credentials.js, license-integrity.js exist
3. **File integrity check**: Verify files contain required code patterns
4. **File size check**: Verify files aren't corrupted/truncated
5. **Module loading check**: Verify files can be loaded and have correct exports
6. If integrity fails → show error and block app startup
7. If integrity passes → call `enforceLicense()`
8. `license-guard.js` checks cache, then calls `validateLicense()`
9. Integrity check on `license-credentials.js` via `_selfCheck()`
10. Get obfuscated credentials via `getCredentials()`
11. Build request with license key, machine fingerprint, and API key
12. POST to Elite Licenser API
13. Parse response and cache result for 1 hour

### Runtime (Continuous)
14. **Immediate protection**: Start file watchers to monitor for tampering (fs.watch)
15. **Hourly license check**: Periodic license re-validation every hour
16. **Hourly integrity check**: Periodic file integrity re-validation every hour
17. If license validation fails → show license-failure.html
18. If file integrity fails → show license-failure.html and quit after 3s
19. If file watcher detects tampering → show license-failure.html and quit after 3s

## Anti-Theft Measures
- **Source code obfuscation**: Makes reverse engineering extremely difficult
- **API credentials hidden**: Cannot extract API endpoint/key from distributed app
- **Machine fingerprinting**: Prevents license sharing across devices
- **Integrity checks**: Detects if license files are modified
- **File deletion protection**: App won't start if license files are deleted
- **Runtime file monitoring**: Detects tampering during app execution
- **No bypass mechanisms**: Even in development, license is required
- **Runtime re-validation**: Cannot disable license check after initial validation
- **Debug protection**: Slows down debuggers attempting to inspect code
- **Self-defending code**: Crashes if debugger detected
- **Multi-layer validation**: Multiple checks at startup and runtime
- **Auto-shutdown on tamper**: App quits if license files are modified/deleted

## Maintenance

### Updating API Credentials
If you need to change the API endpoint or key:

1. Update `src/license-credentials.js`:
   - Encode new values in `_getApiEndpoint()` and `_getApiKey()`
   - Update checksums

2. Update expected hash in `_selfCheck()`:
   ```javascript
   const expected = crypto.createHash('sha256')
     .update('NEW_ENDPOINT' + 'NEW_KEY')
     .digest('hex');
   ```

3. Test locally before building

### Testing License Validation
```bash
npm test
```
- Tests will use temporary license keys
- Clear cache between tests using `_clearCache()`

## ⚠️ CRITICAL WARNINGS
- **NEVER** remove or modify license validation code
- **NEVER** commit `config.json`, `src/license-credentials.js`, or `src/license-integrity.js` to public repos
- **NEVER** disable obfuscation in production builds
- **NEVER** share your CodeCanyon purchase code publicly
- **NEVER** delete or modify license-guard.js, license-credentials.js, or license-integrity.js
- **ALWAYS** run `npm run dist` (not `npm run build`) for production

## What Happens If User Tries to Bypass?

| Bypass Attempt | Result |
|----------------|--------|
| Delete `license-guard.js` | ❌ App fails integrity check at startup → Won't start |
| Delete `license-credentials.js` | ❌ App fails integrity check at startup → Won't start |
| Delete `license-integrity.js` | ❌ App fails integrity check at startup → Won't start |
| Modify license files | ❌ Integrity check detects pattern/size mismatch → Won't start |
| Delete files during runtime | ❌ File watcher detects deletion → App shows error and quits |
| Modify files during runtime | ❌ File watcher triggers integrity check → App shows error and quits |
| Remove `licenseKey` from config | ❌ Validation fails due to invalid format → Won't start |
| Use invalid license key | ❌ API validation fails → Won't start |
| Block API endpoint | ❌ Validation times out/fails → Won't start |
| Try to bypass in dev mode | ❌ Dev bypass removed → License required always |

## Support
For license issues, contact: support@zarachtech.com.ng
