const Store = require('electron-store');
const https = require('https');
const store = new Store({ name: 'license' });

function getStatus() {
  return store.get('status') || { valid: false, key: '' };
}

function setStatus(s) { store.set('status', s); }

function validateLicense(key, webhookUrl) {
  if (!key) {
    const status = { valid: false, key: '' };
    setStatus(status);
    return Promise.resolve(status);
  }
  if (!webhookUrl) {
    const status = { valid: true, key };
    setStatus(status);
    return Promise.resolve(status);
  }
  return new Promise((resolve) => {
    try {
      const url = new URL(webhookUrl);
      const data = Buffer.from(JSON.stringify({ license: key }));
      const req = https.request({ hostname: url.hostname, port: url.port || 443, path: url.pathname + (url.search || ''), method: 'POST', headers: { 'Content-Type': 'application/json', 'Content-Length': data.length } }, (res) => {
        let body=''; res.on('data', c => body+=c); res.on('end', () => {
          let ok = res.statusCode >= 200 && res.statusCode < 300;
          try { const j = JSON.parse(body); if (typeof j.valid === 'boolean') ok = j.valid; } catch {}
          const status = { valid: ok, key };
          setStatus(status);
          resolve(status);
        });
      });
      req.on('error', () => { const status = { valid: false, key }; setStatus(status); resolve(status); });
      req.write(data); req.end();
    } catch (e) { const status = { valid: false, key }; setStatus(status); resolve(status); }
  });
}

module.exports = { getStatus, validateLicense };
