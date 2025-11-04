const { app } = require('electron');
const path = require('path');
const fs = require('fs');
const log = require('electron-log');
const { chromium } = require('playwright');

function getSnapshotDir() {
  const dir = path.join(app.getPath('userData'), 'snapshots');
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  return dir;
}

async function captureSnapshot(url, options = {}) {
  const { inlineAssets = true } = options;
  const dir = getSnapshotDir();
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const outDir = path.join(dir, stamp);
  fs.mkdirSync(outDir, { recursive: true });

  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.goto(url, { waitUntil: 'networkidle', timeout: 60000 });

    let html;
    if (inlineAssets) {
      html = await page.evaluate(async () => {
        const toDataUrl = async (url) => {
          try {
            const res = await fetch(url, { credentials: 'include' });
            const blob = await res.blob();
            return new Promise((resolve) => {
              const reader = new FileReader();
              reader.onloadend = () => resolve(reader.result);
              reader.readAsDataURL(blob);
            });
          } catch (_) { return url; }
        };

        // Inline stylesheets
        const links = Array.from(document.querySelectorAll('link[rel="stylesheet"][href]'));
        for (const link of links) {
          try {
            const res = await fetch(link.href, { credentials: 'include' });
            const css = await res.text();
            const style = document.createElement('style');
            style.textContent = css;
            link.replaceWith(style);
          } catch (_) { /* ignore */ }
        }

        // Inline images
        const imgs = Array.from(document.images);
        for (const img of imgs) {
          if (!img.src || img.src.startsWith('data:')) continue;
          try { img.src = await toDataUrl(img.src); } catch (_) { /* ignore */ }
        }

        // Inline video poster/images
        const vids = Array.from(document.querySelectorAll('video[poster]'));
        for (const v of vids) {
          const p = v.getAttribute('poster');
          if (p && !p.startsWith('data:')) {
            try { v.setAttribute('poster', await toDataUrl(p)); } catch (_) {}
          }
        }

        return '<!DOCTYPE html>' + document.documentElement.outerHTML;
      });
    } else {
      html = await page.content();
    }

    fs.writeFileSync(path.join(outDir, 'index.html'), html, 'utf8');
    await page.screenshot({ path: path.join(outDir, 'preview.png'), fullPage: true });
    fs.writeFileSync(path.join(dir, 'latest.txt'), outDir, 'utf8');
    log.info('Snapshot saved to', outDir);
    return outDir;
  } finally {
    await browser.close();
  }
}

function getLatestSnapshotPath() {
  const dir = getSnapshotDir();
  const marker = path.join(dir, 'latest.txt');
  if (!fs.existsSync(marker)) return null;
  try {
    const latest = fs.readFileSync(marker, 'utf8');
    if (latest && fs.existsSync(latest)) return latest;
  } catch (e) {
    log.warn('Failed reading latest snapshot marker', e);
  }
  return null;
}

async function ensureOfflinePage(win) {
  // Load branded offline page with reload button
  const offlineAsset = path.join(app.getAppPath(), 'assets', 'offline.html');
  if (fs.existsSync(offlineAsset)) {
    await win.loadFile(offlineAsset);
    return;
  }
  // Fallback: load latest snapshot or minimal page
  const latest = getLatestSnapshotPath();
  if (latest && fs.existsSync(path.join(latest, 'index.html'))) {
    await win.loadFile(path.join(latest, 'index.html'));
  } else {
    const offlineHtml = `<!doctype html><html><head><meta charset="utf-8"/><title>Offline</title><style>body{font-family:system-ui;padding:2rem} .box{max-width:720px;margin:auto;text-align:center}</style></head><body><div class="box"><h1>Offline</h1><p>No connection and no snapshot available yet.</p><button onclick="location.reload()">Reload</button></div></body></html>`;
    const tmp = path.join(getSnapshotDir(), 'offline.html');
    fs.writeFileSync(tmp, offlineHtml, 'utf8');
    await win.loadFile(tmp);
  }
}

module.exports = { captureSnapshot, getSnapshotDir, ensureOfflinePage, getLatestSnapshotPath };
