function isAllowedFileUrl(url, appPath, snapshotDir) {
  try {
    const u = new URL(url);
    if (u.protocol !== 'file:') return true;
    const lower = url.toLowerCase();
    const allowed = lower.includes(snapshotDir.toLowerCase()) || lower.includes(appPath.toLowerCase());
    return allowed;
  } catch {
    return false;
  }
}

function hardenSession(electronSession, { appPath, snapshotDir, offlineCSP, httpsOnlyOrigins = [] }) {
  // Block file:// navigation except our own snapshots and app files
  electronSession.webRequest.onBeforeRequest((details, callback) => {
    const url = details.url;
    if (url.startsWith('file://')) {
      const ok = isAllowedFileUrl(url, appPath, snapshotDir);
      return callback({ cancel: !ok });
    }

    // HTTPS-Only: upgrade http -> https for configured origins, block otherwise
    if (url.startsWith('http://')) {
      try {
        const u = new URL(url);
        const origin = u.origin.replace('http://', 'https://');
        const shouldUpgrade = httpsOnlyOrigins.length === 0 || httpsOnlyOrigins.includes(origin) || httpsOnlyOrigins.includes(u.hostname);
        if (shouldUpgrade) {
          const upgraded = url.replace('http://', 'https://');
          return callback({ redirectURL: upgraded });
        } else {
          return callback({ cancel: true });
        }
      } catch {
        return callback({ cancel: true });
      }
    }

    callback({ cancel: false });
  });

  // Apply CSP to file:// responses (offline pages)
  electronSession.webRequest.onHeadersReceived((details, callback) => {
    const isFile = details.url.startsWith('file://');
    const responseHeaders = { ...(details.responseHeaders || {}) };
    if (isFile && offlineCSP) {
      responseHeaders['Content-Security-Policy'] = [offlineCSP];
    }
    callback({ responseHeaders });
  });
}

module.exports = { hardenSession, isAllowedFileUrl };