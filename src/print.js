const { BrowserWindow, app } = require('electron');
const path = require('path');
let win;

function openPrintWindow() {
  if (win && !win.isDestroyed()) { win.show(); win.focus(); return win; }
  win = new BrowserWindow({
    width: 520,
    height: 500,
    title: 'Print Options',
    resizable: false,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      preload: path.join(app.getAppPath(), 'src', 'preload.js')
    }
  });
  win.loadFile(path.join(app.getAppPath(), 'assets', 'print.html'));
  win.on('closed', () => { win = null; });
  return win;
}

module.exports = { openPrintWindow };