const { app, Menu } = require('electron');

function buildMenu(handlers = {}) {
  const isMac = process.platform === 'darwin';
  const template = [
    ...(isMac ? [{
      label: app.name,
      submenu: [
        { role: 'about' },
        { type: 'separator' },
        { role: 'services' },
        { type: 'separator' },
        { role: 'hide' },
        { role: 'hideOthers' },
        { role: 'unhide' },
        { type: 'separator' },
        { role: 'quit' }
      ]
    }] : []),
    {
      label: 'File',
      submenu: [
        { label: 'New Window', accelerator: 'CmdOrCtrl+N', click: () => handlers.onNewWindow?.() },
        { label: 'Export Settings…', click: () => handlers.onExport?.() },
        { label: 'Import Settings…', click: () => handlers.onImport?.() },
        { type: 'separator' },
        { role: isMac ? 'close' : 'quit' }
      ]
    },
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' },
        { role: 'redo' },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        ...(isMac ? [{ role: 'pasteAndMatchStyle' }] : []),
        { role: 'delete' },
        { role: 'selectAll' }
      ]
    },
    {
      label: 'View',
      submenu: [
        { label: 'Back', accelerator: 'Alt+Left', click: () => handlers.onBack?.() },
        { label: 'Forward', accelerator: 'Alt+Right', click: () => handlers.onForward?.() },
        { label: 'Reload', role: 'reload' },
        { type: 'separator' },
        { label: 'Toggle DevTools', accelerator: isMac ? 'Alt+Command+I' : 'Ctrl+Shift+I', click: () => handlers.onToggleDevTools?.() },
        { type: 'separator' },
        { label: 'Print…', accelerator: 'CmdOrCtrl+P', click: () => handlers.onPrint?.() },
        { label: 'Print Options…', click: () => handlers.onPrintOptions?.() }
      ]
    },
    {
      role: 'window',
      submenu: [
        { role: 'minimize' },
        { role: 'zoom' },
        ...(isMac ? [{ role: 'front' }] : [{ role: 'close' }])
      ]
    },
    { role: 'help', submenu: [
      { label: 'Check for Updates…', click: () => handlers.onCheckUpdates?.() }
    ] }
  ];
  const menu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(menu);
  return menu;
}

module.exports = { buildMenu };