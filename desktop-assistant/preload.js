const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('fridayDesktop', {
  setIgnoreMouse: ignore => ipcRenderer.send('set-ignore-mouse', ignore),
  osClick: (x, y) => ipcRenderer.invoke('os-click', { x, y })
});
