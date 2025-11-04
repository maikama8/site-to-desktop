const { applyRules } = require('../src/rules');

function makeWebContents() {
  const listeners = {};
  let openHandler = null;
  return {
    insertCSS: jest.fn().mockResolvedValue(undefined),
    executeJavaScript: jest.fn().mockResolvedValue(undefined),
    setWindowOpenHandler: (fn) => { openHandler = fn; },
    on: (ev, cb) => { listeners[ev] = cb; },
    _listeners: listeners,
    _getOpenHandler: () => openHandler
  };
}

describe('applyRules', () => {
  test('window-open policy allows same-origin and denies external/denied', () => {
    const wc = makeWebContents();
    const config = {
      url: 'https://zarachstore.ng',
      rules: { deny: ['*://*.ads/*'] }
    };
    applyRules(wc, config);
    const h = wc._getOpenHandler();

    expect(h({ url: 'https://zarachstore.ng/page' })).toEqual({ action: 'allow' });
    expect(h({ url: 'https://example.com' })).toEqual({ action: 'deny' });
    expect(h({ url: 'https://track.ads/x' })).toEqual({ action: 'deny' });
  });

  test('did-navigate triggers per-origin injections', () => {
    const wc = makeWebContents();
    const config = {
      url: 'https://zarachstore.ng',
      rules: {
        inject: {
          'https://zarachstore.ng': { css: 'body{opacity:.9}', js: "window.__x=1" }
        }
      }
    };
    applyRules(wc, config);
    wc._listeners['did-navigate']?.({}, 'https://zarachstore.ng/page');
    expect(wc.insertCSS).toHaveBeenCalledWith('body{opacity:.9}');
    expect(wc.executeJavaScript).toHaveBeenCalledWith('window.__x=1');
  });
});