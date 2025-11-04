const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('siteToDesktop', {
  getVersion: () => ipcRenderer.invoke('app:getVersion'),
  takeSnapshot: () => ipcRenderer.invoke('snapshot:capture'),
  getConfig: () => ipcRenderer.invoke('config:get'),
  updateConfig: (partial) => ipcRenderer.invoke('config:update', partial),
  switchProfile: (name) => ipcRenderer.invoke('profile:switch', name),
  requestApi: (name, path, options) => ipcRenderer.invoke('api:request', { name, path, options }),
  liveInject: (kind, content) => ipcRenderer.invoke('live:inject', { kind, content }),
  navBack: () => ipcRenderer.invoke('nav:back'),
  navForward: () => ipcRenderer.invoke('nav:forward'),
  navReload: () => ipcRenderer.invoke('nav:reload'),
  navPrint: () => ipcRenderer.invoke('nav:print'),
  navHome: () => ipcRenderer.invoke('nav:home'),
  notify: (title, body) => ipcRenderer.invoke('notify:show', { title, body }),
  licenseGet: () => ipcRenderer.invoke('license:get'),
  licenseValidate: (key) => ipcRenderer.invoke('license:validate', key),
  exportConfig: () => ipcRenderer.invoke('config:export'),
  importConfig: () => ipcRenderer.invoke('config:import'),
  getPrinters: () => ipcRenderer.invoke('print:getPrinters'),
  printWithOptions: (opts) => ipcRenderer.invoke('print:withOptions', opts),
  printDialog: () => ipcRenderer.invoke('print:dialog'),
  getLastUrl: () => ipcRenderer.invoke('nav:lastUrl'),
  offlineGo: (url) => ipcRenderer.invoke('nav:go', url),
  openLatestSnapshot: () => ipcRenderer.invoke('snapshot:openLatest'),
  windowControl: (action) => ipcRenderer.invoke('window:control', action),
  installerApply: (payload) => ipcRenderer.invoke('installer:apply', payload)
});
