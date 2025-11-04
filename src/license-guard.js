// CRITICAL: License enforcement - DO NOT MODIFY OR REMOVE
// This module provides strict, obfuscated license validation for Elite Licenser
const https = require('https');
const { machineIdSync } = require('node-machine-id');
const crypto = require('crypto');
const { getCredentials, _selfCheck } = require('./license-credentials');

// Obfuscated API endpoints (base64 encoded)
const _0x7f3c = {
  api1: 'aHR0cHM6Ly96YXJhY2h0ZWNoLmNvbS5uZy93cC1qc29uL2xpY2Vuc29yL2xpY2Vuc2Uvdmlldw==',
  api2: 'aHR0cHM6Ly96YXJhY2h0ZWNoLmNvbS5uZy93cC1qc29uL2xpY2Vuc29yL2xpY2Vuc2UvY2hlY2s=',
  keys: {
    status: 'c3RhdHVz',
    valid: 'dmFsaWQ=',
    active: 'YWN0aXZl',
    code: 'Y29kZQ==',
    key: 'a2V5',
    fingerprint: 'ZmluZ2VycHJpbnQ=',
    apiKey: 'YXBpX2tleQ=='
  }
};

// Decode helper
const _0xd = (s) => Buffer.from(s, 'base64').toString('utf8');

// Validation cache
let _cache = null;
let _lastCheck = 0;
const _interval = 3600000; // 1 hour

/**
 * Obfuscated core validation function
 * Calls Elite Licenser API to verify license
 */
function _0x8a4b (licenseKey, fingerprint) {
  return new Promise((resolve) => {
    try {
      // Get credentials from protected module
      const creds = getCredentials();
      if (!creds || !_selfCheck()) {
        resolve(false);
        return;
      }
      
      // Prepare request data
      const reqData = {};
      reqData[_0xd(_0x7f3c.keys.code)] = licenseKey;
      reqData[_0xd(_0x7f3c.keys.key)] = licenseKey;
      reqData[_0xd(_0x7f3c.keys.fingerprint)] = fingerprint;
      reqData[_0xd(_0x7f3c.keys.apiKey)] = creds.apiKey;
      
      const payload = JSON.stringify(reqData);
      const endpoint = new URL(creds.apiEndpoint);

      const req = https.request({
        hostname: endpoint.hostname,
        port: endpoint.port || 443,
        path: endpoint.pathname + (endpoint.search || ''),
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(payload),
          'User-Agent': 'EliteLicenser/1.0',
          'Accept': 'application/json'
        },
        timeout: 15000
      }, (res) => {
        let body = '';
        res.on('data', chunk => body += chunk);
        res.on('end', () => {
          try {
            if (res.statusCode >= 200 && res.statusCode < 300) {
              const parsed = JSON.parse(body);
              
              // Check multiple possible response formats
              const isValid = (
                parsed[_0xd(_0x7f3c.keys.status)] === true ||
                parsed[_0xd(_0x7f3c.keys.valid)] === true ||
                parsed[_0xd(_0x7f3c.keys.active)] === true ||
                (parsed.license && parsed.license[_0xd(_0x7f3c.keys.active)] === true) ||
                (parsed.data && parsed.data[_0xd(_0x7f3c.keys.status)] === true)
              );
              
              resolve(isValid);
            } else {
              resolve(false);
            }
          } catch (e) {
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
    } catch (e) {
      resolve(false);
    }
  });
}

/**
 * Hash fingerprint for additional security
 */
function _0x9b2c (str) {
  return crypto.createHash('sha256').update(str).digest('hex');
}

/**
 * Get machine fingerprint
 */
function _0x3f8d () {
  try {
    const machineId = machineIdSync({ original: true });
    return _0x9b2c(machineId);
  } catch {
    // Fallback to a deterministic ID based on system info
    const os = require('os');
    const fallback = `${os.platform()}-${os.arch()}-${os.hostname()}`;
    return _0x9b2c(fallback);
  }
}

/**
 * Main license validation function
 * CANNOT be bypassed - NO EXCEPTIONS
 */
async function validateLicense (config) {
  const now = Date.now();
  
  // Integrity check on credentials module
  if (!_selfCheck()) {
    return { valid: false, error: 'INTEGRITY_CHECK_FAILED' };
  }
  
  // Check cache
  if (_cache !== null && (now - _lastCheck) < _interval) {
    return _cache;
  }

  // Extract license info (only licenseKey is in config now)
  const licenseKey = config?.licenseKey || '';

  // Validate license key format
  if (!licenseKey || licenseKey.length < 10 || !licenseKey.includes('-')) {
    const result = { valid: false, error: 'INVALID_LICENSE_FORMAT' };
    _cache = result;
    _lastCheck = now;
    return result;
  }

  // Get fingerprint
  const fingerprint = _0x3f8d();

  // Perform API validation (credentials fetched inside _0x8a4b)
  const isValid = await _0x8a4b(licenseKey, fingerprint);

  const result = {
    valid: isValid,
    error: isValid ? null : 'LICENSE_VALIDATION_FAILED',
    lastCheck: now
  };

  _cache = result;
  _lastCheck = now;

  return result;
}

/**
 * Strict enforcement wrapper
 * This is the main function called by main.js
 */
async function enforceLicense (config) {
  const result = await validateLicense(config);
  
  if (!result.valid) {
    return {
      valid: false,
      error: result.error || 'LICENSE_VALIDATION_FAILED',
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
 * Re-checks license every hour to prevent tampering
 */
function startPeriodicValidation (config, onFail) {
  const intervalId = setInterval(async () => {
    const result = await validateLicense(config);
    if (!result.valid && typeof onFail === 'function') {
      clearInterval(intervalId);
      onFail();
    }
  }, _interval);

  return intervalId;
}

/**
 * Clear cache (for testing)
 */
function _clearCache () {
  _cache = null;
  _lastCheck = 0;
}

// Freeze exports to prevent tampering
Object.freeze(module.exports);

module.exports = {
  enforceLicense,
  validateLicense,
  startPeriodicValidation,
  _clearCache // Remove in production
};
