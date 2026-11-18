/** Preload bridge: the only desktop APIs the web app can reach (see apps/web/src/desktop.d.ts). */
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('chessRealms', {
  platform: 'desktop',
  quit: () => ipcRenderer.send('app:quit'),
  save: {
    read: () => ipcRenderer.invoke('save:read'),
    write: (json) => ipcRenderer.invoke('save:write', json),
    clear: () => ipcRenderer.invoke('save:clear'),
  },
});
