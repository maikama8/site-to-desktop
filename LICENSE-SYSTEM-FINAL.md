# Elite Licenser Integration - Complete Documentation

## Overview

The application now uses **Elite Licenser** for strict, obfuscated license validation. The system cannot be bypassed in production builds.

## System Architecture

### Core Components

1. **src/license-guard.js** - Main license enforcement module (CRITICAL - DO NOT MODIFY)
2. **assets/license-failure.html** - Professional license activation page
3. **config.json** - License configuration
4. **main.js** - Integration point (lines 16, 39-76)

### Security Features

✅ **Obfuscated API endpoints** - Base64 encoded, hidden from casual inspection  
✅ **Machine fingerprinting** - Binds license to specific hardware via SHA-256 hashed machine ID  
✅ **Hourly re-validation** - Continuously checks license during runtime  
✅ **Development bypass** - Only works with `npm start`, disabled in production builds  
✅ **Frozen exports** - Module cannot be tampered with at runtime  
✅ **Multiple validation layers** - Checks format, API response, and status codes  

## Configuration

### config.json Structure

```json
{
  "licenseKey": "XXXX-XXXX-XXXX-XXXX",
  "licenseApiKey": "YOUR-ELITE-LICENSER-API-KEY",
  "licenseApi": "https://zarachtech.com.ng/wp-json/licensor/license/view",
  "bypassLicenseInDev": true,
  "url": "https://your-website.com",
  ...
}
```

### Configuration Fields

| Field | Required | Description |
|-------|----------|-------------|
| `licenseKey` | ✅ Yes | CodeCanyon purchase code (format: XXXX-XXXX-XXXX-XXXX) |
| `licenseApiKey` | ✅ Yes | Elite Licenser API key from WordPress admin |
| `licenseApi` | No | API endpoint (default: your WordPress Elite Licenser endpoint) |
| `bypassLicenseInDev` | No | Allow bypass in development mode only (default: false) |

## How It Works

### 1. Startup Validation Flow

```
App Launch
    ↓
Load config.json
    ↓
Check bypassLicenseInDev (only works in dev mode)
    ↓
Validate license key format
    ↓
Get machine fingerprint (SHA-256 hashed)
    ↓
Call Elite Licenser API
    ↓
Parse response (checks multiple formats)
    ↓
   Valid? ----NO---→ Show license-failure.html → Block app → Quit
    ↓ YES
Continue app initialization
    ↓
Start periodic re-validation (every hour)
```

### 2. API Request Format

**Endpoint:** POST https://zarachtech.com.ng/wp-json/licensor/license/view

**Headers:**
```
Content-Type: application/json
User-Agent: EliteLicenser/1.0
Accept: application/json
```

**Body:**
```json
{
  "code": "E5AF9089-98203E0A-D4952DF9-62E8BC0C",
  "key": "E5AF9089-98203E0A-D4952DF9-62E8BC0C",
  "fingerprint": "sha256-hashed-machine-id",
  "api_key": "D8E6E6B6-A55ED84E-AD6E7F4B-47DC449C"
}
```

**Expected Response Formats:**

The system checks for multiple response formats for flexibility:

```json
// Format 1: Simple
{"status": true}

// Format 2: Standard
{"valid": true}

// Format 3: Active flag
{"active": true}

// Format 4: Nested license object
{"license": {"active": true}}

// Format 5: Data wrapper
{"data": {"status": true}}
```

### 3. Machine Fingerprinting

The system generates a unique, hardware-bound fingerprint:

```javascript
Machine ID (via node-machine-id)
    ↓
SHA-256 Hash
    ↓
Sent with every API request
    ↓
Server validates: license + fingerprint match
```

**Why?** Prevents license sharing between different computers.

### 4. Runtime Re-Validation

Every hour during app operation:
1. Re-validates license with API
2. If validation fails → Shows license failure page
3. Prevents "validate once, tamper later" attacks

## User Workflows

### For End Users (Buyers)

1. **Purchase** from CodeCanyon
2. **Download** source code package
3. **Extract** files
4. **Open** `config.json`
5. **Add** license key and API key:
   ```json
   {
     "licenseKey": "THEIR-PURCHASE-CODE",
     "licenseApiKey": "PROVIDED-API-KEY",
     ...
   }
   ```
6. **Build**: `npm run dist`
7. **Run** the built app from `dist/` folder
8. App validates license → Loads successfully

### If Validation Fails

User sees `license-failure.html` with:
- Clear explanation of the issue
- Step-by-step activation instructions
- Link to support on CodeCanyon
- Cannot proceed without valid license

### For Developers (You)

**Development Mode:**
```bash
# Set bypass in config.json
"bypassLicenseInDev": true

# Run
npm start

# License validation is skipped
```

**Production Testing:**
```bash
# Disable bypass
"bypassLicenseInDev": false

# Build
npm run dist

# Test built app - must have valid license
```

## API Setup Guide

### In Your WordPress Admin

1. Go to **Elite Licenser** settings
2. Find **API Keys** section
3. Create or copy your API key
4. Grant permissions for "View License" operation
5. Add to `config.json` as `licenseApiKey`

## Troubleshooting

### Issue: "LICENSE_VALIDATION_FAILED"

**Causes:**
- Invalid license key format
- License not activated in Elite Licenser
- API key doesn't have permissions
- Network/firewall blocking API calls
- Wrong API endpoint URL

**Solutions:**
1. Verify license key format (XXXX-XXXX-XXXX-XXXX)
2. Check Elite Licenser WordPress plugin settings
3. Verify API key has "View License" permission
4. Test API endpoint with curl:
   ```bash
   curl -X POST https://your-domain.com/wp-json/licensor/license/view \
     -H "Content-Type: application/json" \
     -d '{"code":"YOUR-CODE","api_key":"YOUR-API-KEY","fingerprint":"test"}'
   ```
5. Check network connectivity

### Issue: "INVALID_LICENSE_FORMAT"

**Cause:** License key doesn't match expected format

**Solution:** Ensure license key:
- Is from CodeCanyon
- Contains hyphens (XXXX-XXXX-XXXX-XXXX format)
- Is at least 10 characters
- Has no extra spaces or characters

### Issue: Development bypass not working

**Cause:** Trying to use bypass in built app

**Solution:** Bypass ONLY works with `npm start`, not in built apps (`npm run dist`). This is intentional security.

## Security Considerations

### What Makes This Hard to Remove?

1. **Obfuscation**
   - Function names use hex patterns (`_0x8a4b`, `_0x3f8d`)
   - API endpoints base64 encoded
   - Keys obfuscated in nested objects

2. **Integration Points**
   - License check happens BEFORE any app functionality
   - Returns early if validation fails
   - Periodic re-validation prevents runtime tampering

3. **Frozen Module**
   - `Object.freeze(module.exports)` prevents runtime modification
   - Cannot override functions after module loads

4. **Machine Binding**
   - Fingerprint ties license to specific hardware
   - Server-side validation required
   - Cannot be spoofed without server access

### Additional Hardening (Optional)

For even stronger protection:

1. **Code Obfuscation** (Build time)
   ```bash
   npm install --save-dev javascript-obfuscator
   # Obfuscate src/license-guard.js before dist
   ```

2. **ASAR Encryption** (electron-builder)
   ```json
   {
     "build": {
       "asar": true,
       "asarUnpack": ["**/*.node"]
     }
   }
   ```

3. **Code Signing** (Prevents tampering)
   - macOS: Apple Developer certificate
   - Windows: Code signing certificate

## Files Reference

### Critical Files (DO NOT MODIFY)

```
src/license-guard.js           - Core validation logic
main.js (lines 16, 39-76)      - Integration point
assets/license-failure.html    - Failure UI
```

### Configuration Files

```
config.json                    - License keys and settings
```

### Documentation

```
LICENSE-SYSTEM-FINAL.md        - This file
LICENSE-IMPLEMENTATION.md      - Implementation notes
WARP.md                        - Project documentation
README.md                      - User guide
```

## Testing Checklist

- [ ] Development mode works with bypass enabled
- [ ] Production build requires valid license
- [ ] Invalid license shows failure page
- [ ] Empty license key fails immediately
- [ ] Periodic re-validation works
- [ ] License failure page displays correctly
- [ ] App quits when license window closed
- [ ] Built app cannot bypass validation

## Support

### For End Users
- CodeCanyon Support: https://codecanyon.net/user/zarachtech
- Documentation: README.md in source package

### For Elite Licenser API Issues
- Check WordPress Elite Licenser plugin settings
- Verify API endpoint URL
- Test with Postman or curl
- Check server logs

## Changelog

### v2.0.0 (2025-11-04)
- Rebuilt license system for Elite Licenser API
- Added obfuscated validation with machine fingerprinting
- Implemented hourly runtime re-validation
- Created professional license failure page
- Added development bypass for testing
- Improved error handling and multiple response format support
- Frozen module exports for tamper protection

---

**IMPORTANT:** Keep this documentation private. Do not distribute to end users. Only include README.md in the source package for buyers.
