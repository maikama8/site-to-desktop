function applyPrivacy(electronSession, privacy = {}) {
  // Geolocation permission
  if (typeof electronSession.setPermissionRequestHandler === 'function') {
    electronSession.setPermissionRequestHandler((wc, permission, callback) => {
      if (permission === 'geolocation') {
        const mode = privacy.geolocation || 'ask';
        if (mode === 'deny') return callback(false);
        if (mode === 'allow') return callback(true);
      }
      callback(false);
    });
  }

  // Block third-party cookies and cross-site tracking via partition preference flags
  try {
    electronSession.setUserAgent(electronSession.getUserAgent()); // noop to ensure session initialized
    if (privacy.blockThirdPartyCookies) {
      // Chromium handles this via preference; in Electron, emulate by stripping Set-Cookie on third-party
      electronSession.webRequest.onHeadersReceived((details, callback) => {
        if (!details.responseHeaders) return callback({});
        try {
          const url = new URL(details.url);
          const ref = details.referrer || '';
          const isThirdParty = ref && new URL(ref).hostname !== url.hostname;
          if (isThirdParty) {
            const headers = { ...details.responseHeaders };
            delete headers['Set-Cookie'];
            delete headers['set-cookie'];
            return callback({ responseHeaders: headers });
          }
        } catch {}
        callback({ responseHeaders: details.responseHeaders });
      });
    }
  } catch {}
}

module.exports = { applyPrivacy };