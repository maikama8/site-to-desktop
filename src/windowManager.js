const { BrowserWindow, app } = require('electron');
const path = require('path');

const windows = new Set();

async function createWindowWithUrl(url, profileName = 'main') {
  const win = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      preload: path.join(app.getAppPath(), 'src', 'preload.js'),
      partition: `persist:${profileName}`
    }
  });
  await win.loadURL(url);
  windows.add(win);
  win.on('closed', () => windows.delete(win));
  return win;
}

function listWindows() { return Array.from(windows); }

module.exports = { createWindowWithUrl, listWindows };