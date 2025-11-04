const fs = require('fs');
const os = require('os');
const path = require('path');

// Mock electron-store with in-memory store
jest.mock('electron-store', () => {
  return jest.fn().mockImplementation(function () {
    this._data = {};
    this.get = (k) => this._data[k];
    this.set = (k, v) => { this._data[k] = v; };
  });
});

describe('config merging', () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'std-conf-'));

  beforeEach(() => {
    jest.resetModules();
    jest.doMock('electron', () => ({
      app: {
        getAppPath: () => tmpRoot
      }
    }), { virtual: true });
  });

  test('merge defaults, repo config, and persisted overrides', () => {
    const repoConfigPath = path.join(tmpRoot, 'config.json');
    fs.writeFileSync(repoConfigPath, JSON.stringify({
      url: 'https://repo.example',
      width: 1000,
      rules: { deny: ['*://*.bad/*'] }
    }), 'utf8');

    const { loadAppConfig, saveAppConfig, mergeDeep, DEFAULTS } = require('../src/config');

    // Persist an override
    saveAppConfig({ width: 1400, kiosk: true, rules: { allow: ['*://good/*'] } });

    const cfg = loadAppConfig();

    expect(cfg.url).toBe('https://repo.example');
    expect(cfg.width).toBe(1400); // persisted override wins
    expect(cfg.height).toBe(DEFAULTS.height);
    expect(cfg.kiosk).toBe(true);
    expect(cfg.rules.deny).toContain('*://*.bad/*');
    expect(cfg.rules.allow).toContain('*://good/*');

    // mergeDeep should deep-merge nested objects
    const merged = mergeDeep({ a: { b: 1 }, arr: [1] }, { a: { c: 2 }, arr: [2] });
    expect(merged).toEqual({ a: { b: 1, c: 2 }, arr: [2] });
  });
});