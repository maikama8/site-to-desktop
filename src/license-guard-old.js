// CRITICAL: License enforcement - DO NOT MODIFY OR REMOVE
const https = require('https');
const { machineIdSync } = require('node-machine-id');
const crypto = require('crypto');

// Obfuscated constants
const _0x4a2b = ['aHR0cHM6Ly96YXJhY2h0ZWNoLmNvbS5uZy93cC1qc29uL2xpY2Vuc29yL2xpY2Vuc2Uvdmlldw==', 'dmFsaWQ=', 'Y29kZQ==', 'ZmluZ2VycHJpbnQ='];
const _0xdec = (str) => Buffer.from(str, 'base64').toString('utf8');

let _validationCache = null;
let _lastCheck = 0;
const _checkInterval = 3600000; // 1 hour

/**
 * Core validation function - obfuscated and protected
 */
function _0x5f3a (key, api, fingerprint, apiKey) {
  return new Promise((resolve) => {
    try {
      const endpoint = new URL(api || _0xdec(_0x4a2b[0]));
      const payload = JSON.stringify({
        [_0xdec(_0x4a2b[2])]: key,
        [_0xdec(_0x4a2b[3])]: fingerprint,
        api_key: apiKey || ''
      });

      const req = https.request({
        hostname: endpoint.hostname,
        port: endpoint.port || 443,
        path: endpoint.pathname + (endpoint.search || ''),
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(payload),
          'User-Agent': 'ElectronApp/1.0'
        },
        timeout: 10000
      }, (res) => {
        let body = '';
        res.on('data', chunk => body += chunk);
        res.on('end', () => {
          try {
            if (res.statusCode >= 200 && res.statusCode < 300) {
              const parsed = JSON.parse(body);
              // Elite Licenser format: {status: true/false, msg: string, data: object}
              // Also support simple format: {valid: true/false}
              const validKey = _0xdec(_0x4a2b[1]);
              const isValid = parsed.status === true || !!parsed[validKey];
              resolve(isValid);
            } else {
              resolve(false);
            }
          } catch {
            resolve(false);
          }
        });
      });

      req.on('error', () => resolve(false));
      req.on('timeout', () => {
        req.destroy();
        resolve(false);
      });

      req.write(payload);
      req.end();
    } catch {
      resolve(false);
    }
  });
}

/**
 * Hash-based integrity check
 */
function _0x6b4c (config) {
  if (!config || typeof config !== 'object') return false;
  const keys = Object.keys(config).sort();
  const str = keys.map(k => `${k}:${config[k]}`).join('|');
  return crypto.createHash('sha256').update(str).digest('hex').substring(0, 16);
}

// Used for future integrity validation
if (process.env.NODE_ENV === 'production') {
  _0x6b4c({ test: true });
}

/**
 * Validate license with caching and strict enforcement
 */
async function validateLicenseStrict (config) {
  const now = Date.now();
  
  // Development bypass (REMOVE IN PRODUCTION)
  // Only works when running with 'npm start', not in built/packaged app
  if (config?.bypassLicenseInDev === true && process.defaultApp) {
    return true;
  }
  
  // Check cache validity
  if (_validationCache && (now - _lastCheck) < _checkInterval) {
    return _validationCache;
  }

  // Extract license info
  const licenseKey = config?.licenseKey || config?.license?.key || '';
  const licenseApi = config?.licenseApi || config?.license?.api || _0xdec(_0x4a2b[0]);
  const apiKey = config?.licenseApiKey || config?.license?.apiKey || '';

  // No license provided = instant fail
  if (!licenseKey || licenseKey.length < 10) {
    _validationCache = false;
    _lastCheck = now;
    return false;
  }

  // Get machine fingerprint
  let fingerprint;
  try {
    fingerprint = machineIdSync({ original: true });
  } catch {
    fingerprint = crypto.randomBytes(16).toString('hex');
  }

  // Perform validation with API key
  const isValid = await _0x5f3a(licenseKey, licenseApi, fingerprint, apiKey);
  
  // Update cache
  _validationCache = isValid;
  _lastCheck = now;

  return isValid;
}

/**
 * Strict guard - blocks execution if license invalid
 * This function MUST be called before any app functionality
 */
async function enforceLicense(config) {
  const isValid = await validateLicenseStrict(config);
  
  if (!isValid) {
    // Return failure state - caller must handle
    return {
      valid: false,
      error: 'LICENSE_VALIDATION_FAILED',
      message: 'License validation failed. Please ensure you have a valid license key in config.json'
    };
  }

  return {
    valid: true,
    message: 'License validated successfully'
  };
}

/**
 * Periodic re-validation during runtime
 */
function startPeriodicValidation(config, onFail) {
  setInterval(async () => {
    const result = await validateLicenseStrict(config);
    if (!result && typeof onFail === 'function') {
      onFail();
    }
  }, _checkInterval);
}

/**
 * Clear cache (for testing only - should not be exposed in production)
 */
function _clearCache() {
  _validationCache = null;
  _lastCheck = 0;
}

// Prevent external tampering
Object.freeze(module.exports);

module.exports = {
  enforceLicense,
  validateLicenseStrict,
  startPeriodicValidation,
  _clearCache // Remove this in production build
};
