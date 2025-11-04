const fs = require('fs');
const os = require('os');
const path = require('path');

// Mock electron app.getPath to a temp dir
const tmpUserData = fs.mkdtempSync(path.join(os.tmpdir(), 'std-userdata-'));
jest.doMock('electron', () => ({
  app: {
    getPath: (k) => (k === 'userData' ? tmpUserData : tmpUserData)
  }
}), { virtual: true });

describe('offline snapshots fallback', () => {
  beforeEach(() => {
    jest.resetModules();
  });

  test('ensureOfflinePage creates offline page when no snapshot', async () => {
    const { ensureOfflinePage, getSnapshotDir } = require('../src/offline/snapshot');
    const dir = getSnapshotDir();
    // Ensure no latest marker exists
    const marker = path.join(dir, 'latest.txt');
    if (fs.existsSync(marker)) fs.unlinkSync(marker);

    const loaded = { file: null };
    const win = { loadFile: async (p) => { loaded.file = p; } };
    await ensureOfflinePage(win);

    expect(loaded.file).toBeTruthy();
    expect(fs.existsSync(loaded.file)).toBe(true);
    expect(path.basename(loaded.file)).toBe('offline.html');
  });

  test('ensureOfflinePage loads latest snapshot when available', async () => {
    const { ensureOfflinePage, getSnapshotDir } = require('../src/offline/snapshot');
    const dir = getSnapshotDir();
    const stampDir = path.join(dir, '2020-01-01-00-00-00');
    fs.mkdirSync(stampDir, { recursive: true });
    const indexPath = path.join(stampDir, 'index.html');
    fs.writeFileSync(indexPath, '<html>ok</html>', 'utf8');
    fs.writeFileSync(path.join(dir, 'latest.txt'), stampDir, 'utf8');

    const loaded = { file: null };
    const win = { loadFile: async (p) => { loaded.file = p; } };
    await ensureOfflinePage(win);

    expect(path.normalize(loaded.file)).toBe(path.normalize(indexPath));
  });
});