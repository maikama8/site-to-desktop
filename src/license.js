const Store = require('electron-store');
const https = require('https');
const { encrypt, decrypt } = require('./secure');
const { machineIdSync } = require('node-machine-id');
const store = new Store({ name: 'license' });
const instStore = new Store({ name: 'installer' });

let lastAttempt = 0;

function getStatus() {
  const raw = store.get('status') || { valid: false, keyEnc: '' };
  return { valid: !!raw.valid, key: decrypt(raw.keyEnc || '') };
}

function setStatus(s) { store.set('status', { valid: !!s.valid, keyEnc: encrypt(s.key || '') }); }

function getLicensorEndpoint() {
  const env = process.env.LICENSOR_API || '';
  if (env) return env;
  return instStore.get('licenseApi') || 'https://zarachtech.com.ng/wp-json/licensor/license/view';
}

function validateLicense(purchaseCode) {
  const now = Date.now();
  if (now - lastAttempt < 5000) {
    const s = getStatus();
    return Promise.resolve({ valid: s.valid, key: s.key });
  }
  lastAttempt = now;

  if (!purchaseCode) {
    const status = { valid: false, key: '' };
    setStatus(status);
    return Promise.resolve(status);
  }

  const endpoint = new URL(getLicensorEndpoint());
  const payload = JSON.stringify({ code: purchaseCode, fingerprint: machineIdSync({ original: true }) });

  return new Promise((resolve) => {
    try {
      const req = https.request({ hostname: endpoint.hostname, port: endpoint.port || 443, path: endpoint.pathname + (endpoint.search || ''), method: 'POST', headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) } }, (res) => {
        let body=''; res.on('data', c => body+=c); res.on('end', () => {
          let ok = res.statusCode >= 200 && res.statusCode < 300;
          try { const j = JSON.parse(body); if (typeof j.valid === 'boolean') ok = j.valid; } catch {}
          const status = { valid: ok, key: purchaseCode };
          setStatus(status);
          resolve(status);
        });
      });
      req.on('error', () => { const status = { valid: false, key: purchaseCode }; setStatus(status); resolve(status); });
      req.write(payload);
      req.end();
    } catch (e) { const status = { valid: false, key: purchaseCode }; setStatus(status); resolve(status); }
  });
}

module.exports = { getStatus, validateLicense };
