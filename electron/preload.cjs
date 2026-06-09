/* Preload — exposes a tiny, synchronous local-database API to the
   renderer. Synchronous (sendSync) so the data layer can read the way
   it would from localStorage, with no async refactor. Safe because the
   database lives on the same machine and writes are tiny JSON files. */

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('localDB', {
  get:    (p)    => ipcRenderer.sendSync('localdb:get', p),
  set:    (p, d) => ipcRenderer.sendSync('localdb:set', { path: p, data: d }),
  delete: (p)    => ipcRenderer.sendSync('localdb:delete', p),
  list:   ()     => ipcRenderer.sendSync('localdb:list'),
  dir:    ()     => ipcRenderer.sendSync('localdb:dir'),
  reveal: ()     => ipcRenderer.invoke('localdb:reveal'),
});
