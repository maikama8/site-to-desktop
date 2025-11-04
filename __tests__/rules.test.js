const { onNavigationPolicy, matchPattern } = require('../src/rules');

describe('rules', () => {
  test('matchPattern supports * wildcards', () => {
    expect(matchPattern('*://*.example.com/*', 'https://sub.example.com/path')).toBe(true);
    expect(matchPattern('*://*.example.com/*', 'https://example.org/')).toBe(false);
  });

  test('deny blocks unless explicitly allowed', () => {
    const cfg = { rules: { deny: ['*://*.ads/*'], allow: ['*://good.ads/*'] } };
    expect(onNavigationPolicy('https://track.ads/x', cfg)).toBe(false);
    expect(onNavigationPolicy('https://good.ads/home', cfg)).toBe(true);
  });
});
