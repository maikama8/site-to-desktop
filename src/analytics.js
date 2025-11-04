const https = require('https');

function sendEvent({ webhookUrl }, payload) {
  if (!webhookUrl) return Promise.resolve(false);
  return new Promise((resolve) => {
    try {
      const url = new URL(webhookUrl);
      const data = Buffer.from(JSON.stringify(payload));
      const req = https.request({
        hostname: url.hostname,
        port: url.port || 443,
        path: url.pathname + (url.search || ''),
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': data.length
        }
      }, (res) => {
        res.on('data', () => {});
        res.on('end', () => resolve(true));
      });
      req.on('error', () => resolve(false));
      req.write(data);
      req.end();
    } catch {
      resolve(false);
    }
  });
}

function initAnalytics(config) {
  const enabled = !!config.analytics?.enabled;
  const settings = { webhookUrl: config.analytics?.webhookUrl || '' };
  const track = (event, props = {}) => {
    if (!enabled) return Promise.resolve(false);
    return sendEvent(settings, { event, props, ts: Date.now() });
  };
  return { track };
}

module.exports = { initAnalytics, sendEvent };