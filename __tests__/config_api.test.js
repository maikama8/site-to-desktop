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

describe('config_api get/update', () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'std-api-'));

  beforeEach(() => {
    jest.resetModules();
    jest.doMock('electron', () => ({ app: { getAppPath: () => tmpRoot } }), { virtual: true });
  });

  test('getConfigSummary returns profiles and current config; updateConfig persists', () => {
    const repoConfigPath = path.join(tmpRoot, 'config.json');
    fs.writeFileSync(repoConfigPath, JSON.stringify({
      url: 'https://base',
      profiles: { p1: { title: 'P1' } }
    }), 'utf8');

    const { getConfigSummary, updateConfig } = require('../src/config_api');

    const sum = getConfigSummary();
    expect(sum.profiles).toContain('p1');
    expect(sum.config.url).toBe('https://base');

    const updated = updateConfig({ title: 'New Title' });
    expect(updated.title).toBe('New Title');
  });
});