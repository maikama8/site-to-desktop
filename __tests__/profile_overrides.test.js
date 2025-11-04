const fs = require('fs');
const os = require('os');
const path = require('path');

jest.mock('electron-store', () => {
  return jest.fn().mockImplementation(function () {
    this._data = {};
    this.get = (k) => this._data[k];
    this.set = (k, v) => { this._data[k] = v; };
  });
});

describe('per-profile overrides from repo config', () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'std-prof-'));

  beforeEach(() => {
    jest.resetModules();
    jest.doMock('electron', () => ({ app: { getAppPath: () => tmpRoot } }), { virtual: true });
  });

  test('applies overrides for active profile', () => {
    const repoConfigPath = path.join(tmpRoot, 'config.json');
    fs.writeFileSync(repoConfigPath, JSON.stringify({
      url: 'https://base.example',
      title: 'Base',
      profiles: {
        storeA: { url: 'https://a.example', title: 'Store A' },
        storeB: { url: 'https://b.example', rules: { allow: ['*://*.allowed/*'] } }
      }
    }), 'utf8');

    process.env.STD_PROFILE = 'storeB';
    const { loadAppConfig } = require('../src/config');
    const cfg = loadAppConfig();
    expect(cfg.url).toBe('https://b.example');
    expect(cfg.title).toBe('Base'); // unchanged unless overridden
    expect(cfg.rules.allow).toContain('*://*.allowed/*');
    expect(cfg.profileName).toBe('storeB');
  });
});