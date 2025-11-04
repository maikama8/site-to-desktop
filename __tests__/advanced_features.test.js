const { applyPrivacy } = require('../src/privacy');
const { initAnalytics } = require('../src/analytics');

// Privacy tests
describe('privacy.applyPrivacy', () => {
  test('sets geolocation permission handler deny', () => {
    const calls = [];
    const sess = {
      setPermissionRequestHandler: (fn) => {
        fn(null, 'geolocation', (allowed) => calls.push(allowed));
      },
      webRequest: { onHeadersReceived: () => {} },
      setUserAgent: () => {},
      getUserAgent: () => 'UA'
    };
    applyPrivacy(sess, { geolocation: 'deny' });
    expect(calls[0]).toBe(false);
  });
});

// Analytics tests
describe('analytics', () => {
  test('initAnalytics disabled does not send', async () => {
    const a = initAnalytics({ analytics: { enabled: false } });
    const res = await a.track('evt');
    expect(res).toBe(false);
  });
});

// API request tests (mock fetch)
describe('api request via IPC handler shape', () => {
  test('constructs URL from base', async () => {
    global.fetch = jest.fn().mockResolvedValue({ ok: true, status: 200, text: async () => 'ok' });
    const currentConfig = { apis: { test: { baseUrl: 'https://api.example.com', headers: { 'X-A': '1' } } } };
    const handler = async ({ name, path, options }) => {
      try {
        const api = currentConfig.apis?.[name];
        if (!api) return { ok: false, error: 'Unknown API' };
        const u = new URL(api.baseUrl.replace(/\/$/, '') + '/' + String(path || '').replace(/^\//, ''));
        const res = await fetch(u.toString(), {
          method: (options?.method || 'GET').toUpperCase(),
          headers: { ...(api.headers || {}), ...(options?.headers || {}) },
          body: options?.body ? JSON.stringify(options.body) : undefined
        });
        const text = await res.text();
        return { ok: res.ok, status: res.status, body: text };
      } catch (e) {
        return { ok: false, error: e.message };
      }
    };

    const resp = await handler({ name: 'test', path: '/v1/ping', options: { method: 'post', body: { a: 1 } } });
    expect(resp.ok).toBe(true);
    expect(global.fetch).toHaveBeenCalledWith('https://api.example.com/v1/ping', expect.any(Object));
  });
});
