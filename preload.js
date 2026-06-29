const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  minimizeWindow: () => ipcRenderer.send('window-minimize'),
  closeWindow: () => ipcRenderer.send('window-close'),
  checkUpdate: () => ipcRenderer.invoke('check-update'),
  downloadExtension: () => ipcRenderer.invoke('download-extension'),
  launchChrome: (path) => ipcRenderer.invoke('launch-chrome', path),
  onDownloadProgress: (callback) => ipcRenderer.on('download-progress', (event, data) => callback(data))
});
