const { hardenSession, isAllowedFileUrl } = require('../src/security');

function makeSessionHarness() {
  const handlers = { before: null, headers: null };
  const webRequest = {
    onBeforeRequest: (fn) => { handlers.before = fn; },
    onHeadersReceived: (fn) => { handlers.headers = fn; }
  };
  return { webRequest, _handlers: handlers };
}

describe('security hardening', () => {
  test('blocks file:// outside allowed paths', (done) => {
    const sess = makeSessionHarness();
    hardenSession(sess, { appPath: '/app', snapshotDir: '/snap', offlineCSP: "default-src 'self'" });
    sess._handlers.before({ url: 'file:///etc/passwd' }, (res) => {
      expect(res.cancel).toBe(true);
      done();
    });
  });

  test('allows file:// inside snapshot/app paths', (done) => {
    const sess = makeSessionHarness();
    hardenSession(sess, { appPath: '/app', snapshotDir: '/snap', offlineCSP: "default-src 'self'" });
    sess._handlers.before({ url: 'file:///snap/latest/index.html' }, (res) => {
      expect(res.cancel).toBe(false);
      done();
    });
  });

  test('injects CSP for file:// responses', (done) => {
    const sess = makeSessionHarness();
    hardenSession(sess, { appPath: '/app', snapshotDir: '/snap', offlineCSP: "default-src 'self'" });
    sess._handlers.headers({ url: 'file:///snap/latest/index.html', responseHeaders: {} }, (res) => {
      expect(res.responseHeaders['Content-Security-Policy']).toEqual(["default-src 'self'"]);
      done();
    });
  });

  test('isAllowedFileUrl helper', () => {
    expect(isAllowedFileUrl('file:///snap/x', '/app', '/snap')).toBe(true);
    expect(isAllowedFileUrl('file:///app/x', '/app', '/snap')).toBe(true);
    expect(isAllowedFileUrl('file:///other/x', '/app', '/snap')).toBe(false);
  });
});
