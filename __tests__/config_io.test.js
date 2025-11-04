const fs = require('fs');
const os = require('os');
const path = require('path');
const { exportConfigToPath, importConfigFromPath } = require('../src/config_io');

describe('config io', () => {
  test('export and import roundtrip', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'std-io-'));
    const file = path.join(tmp, 'cfg.json');
    const cfg = { a: 1, b: { c: 2 } };
    exportConfigToPath(cfg, file);
    const back = importConfigFromPath(file);
    expect(back).toEqual(cfg);
  });
});