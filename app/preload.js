const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('ijhubDesktop', {
  openExternal: (url) => ipcRenderer.invoke('open-external', url),
  isOfflineBuild: true
});
