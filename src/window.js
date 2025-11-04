const { BrowserWindow, shell, app } = require('electron');
const path = require('path');
const WindowState = require('electron-window-state');
const log = require('electron-log');
const { applyRules } = require('./rules');
const { ensureOfflinePage } = require('./offline/snapshot');

async function createMainWindow(config) {
  const mainWindowState = WindowState({
    defaultWidth: config.width || 1200,
    defaultHeight: config.height || 800
  });

  const win = new BrowserWindow({
    x: mainWindowState.x,
    y: mainWindowState.y,
    width: mainWindowState.width,
    height: mainWindowState.height,
    show: true,
    title: config.title || 'Site to Desktop',
    kiosk: !!config.kiosk,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      javascript: true,
      preload: path.join(app.getAppPath(), 'src', 'preload.js'),
      devTools: true,
      partition: `persist:${config.profileName || 'main'}`
    }
  });

  mainWindowState.manage(win);

  // Open new windows externally by default
  win.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });

  // Downloads on the window's session
  win.webContents.session.on('will-download', (event, item) => {
    const filename = item.getFilename();
    const savePath = path.join(app.getPath('downloads'), filename);
    item.setSavePath(savePath);
  });

  // Apply rules (navigation filtering, injections)
  applyRules(win.webContents, config);

  // Loading overlay (debounced to avoid flashes)
  let overlayTimer;
  const showOverlay = () => {
    win.webContents.executeJavaScript(`(function(){
      if (document.getElementById('__std_loading')) return;
      const d=document.createElement('div');
      d.id='__std_loading';
      d.style='position:fixed;inset:0;background:#fff8;backdrop-filter:blur(2px);display:flex;align-items:center;justify-content:center;z-index:2147483647;transition:opacity .15s';
      d.innerHTML='<div style="font:14px system-ui;display:flex;align-items:center;gap:10px"><span class="spinner" style="width:14px;height:14px;border:2px solid #888;border-top-color:transparent;border-radius:50%;display:inline-block;animation:spin .6s linear infinite"></span> Loading...</div><style>@keyframes spin{to{transform:rotate(360deg)}}</style>';
      document.documentElement.appendChild(d);
    })()`).catch(()=>{});
  };
  const hideOverlay = () => {
    win.webContents.executeJavaScript(`(function(){var d=document.getElementById('__std_loading');if(d){d.style.opacity='0';setTimeout(()=>d.remove(),150)}})()`).catch(()=>{});
  };
  win.webContents.on('did-start-navigation', () => {
    clearTimeout(overlayTimer);
    overlayTimer = setTimeout(showOverlay, 200);
  });
  win.webContents.on('dom-ready', () => {
    clearTimeout(overlayTimer);
    hideOverlay();
  });
  win.webContents.on('did-stop-loading', () => {
    clearTimeout(overlayTimer);
    hideOverlay();
  });

  win.webContents.on('render-process-gone', async (_e, details) => {
    log.error('Renderer crashed', details);
    await ensureOfflinePage(win);
  });

  return win;
}

module.exports = { createMainWindow };
