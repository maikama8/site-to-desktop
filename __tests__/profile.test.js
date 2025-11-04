jest.resetModules();

jest.mock('electron-store', () => {
  return jest.fn().mockImplementation(function (opts = {}) {
    this.opts = opts;
    this._data = {};
    this.get = (k) => this._data[k];
    this.set = (k, v) => { this._data[k] = v; };
  });
});

describe('profile selection and persistence isolation', () => {
  beforeEach(() => {
    jest.resetModules();
    jest.doMock('electron', () => ({ app: { getAppPath: () => process.cwd() } }), { virtual: true });
  });

  test('getActiveProfileName from env/argv and store name suffix', () => {
    process.env.STD_PROFILE = 'storeA';
    const { getActiveProfileName, loadAppConfig } = require('../src/config');
    expect(getActiveProfileName()).toBe('storeA');
    const cfg = loadAppConfig();
    expect(cfg.profileName).toBe('storeA');

    // Now argv takes precedence if provided
    process.env.STD_PROFILE = '';
    process.argv.push('--profile=storeB');
    jest.resetModules();
    jest.doMock('electron', () => ({ app: { getAppPath: () => process.cwd() } }), { virtual: true });
    const c2 = require('../src/config');
    expect(c2.getActiveProfileName()).toBe('storeB');
    const cfg2 = c2.loadAppConfig();
    expect(cfg2.profileName).toBe('storeB');
  });
});