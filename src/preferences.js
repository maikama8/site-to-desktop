const { BrowserWindow, app } = require('electron');
const path = require('path');

let prefWin;

function openPreferences() {
  if (prefWin && !prefWin.isDestroyed()) {
    prefWin.show();
    prefWin.focus();
    return prefWin;
  }
  prefWin = new BrowserWindow({
    width: 640,
    height: 700,
    title: 'Preferences',
    resizable: true,
    minimizable: false,
    maximizable: false,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      preload: path.join(app.getAppPath(), 'src', 'preload.js')
    }
  });
  prefWin.loadFile(path.join(app.getAppPath(), 'assets', 'preferences.html'));
  prefWin.on('closed', () => { prefWin = null; });
  return prefWin;
}

module.exports = { openPreferences };