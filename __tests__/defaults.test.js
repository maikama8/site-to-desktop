const { DEFAULTS } = require('../src/config');
const { onNavigationPolicy } = require('../src/rules');

describe('default tracker blocking', () => {
  test('blocks common trackers by default', () => {
    const cfg = { rules: { deny: DEFAULTS.rules.deny, allow: [] } };
    expect(onNavigationPolicy('https://www.google-analytics.com/collect', cfg)).toBe(false);
    expect(onNavigationPolicy('https://stats.g.doubleclick.net/j/collect', cfg)).toBe(false);
    expect(onNavigationPolicy('https://connect.facebook.net/en_US/fbevents.js', cfg)).toBe(false);
    expect(onNavigationPolicy('https://cdn.segment.com/analytics.js/v1/XYZ/analytics.min.js', cfg)).toBe(false);
  });
});
