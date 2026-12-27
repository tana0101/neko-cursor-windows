/**
 * Secure preload bridge exposing IPC methods to renderer windows.
 */
'use strict';

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('nekoAPI', {
  isElectron: true,
  platform: process.platform,
  getConfig: () => ipcRenderer.invoke('neko:get-config'),
  updateConfig: (partial) => ipcRenderer.invoke('neko:update-config', partial),
  applySystemCursor: () => ipcRenderer.invoke('neko:apply-system-cursor'),
  restoreSystemCursor: () => ipcRenderer.invoke('neko:restore-system-cursor'),
  triggerAction: (action) => ipcRenderer.invoke('neko:trigger-action', action),
  exportPack: () => ipcRenderer.invoke('neko:export-pack'),

  onConfig: (cb) => {
    const handler = (_, data) => cb(data);
    ipcRenderer.on('neko:config', handler);
    return () => ipcRenderer.removeListener('neko:config', handler);
  },
  onCursor: (cb) => {
    const handler = (_, pt) => cb(pt);
    ipcRenderer.on('neko:cursor', handler);
    return () => ipcRenderer.removeListener('neko:cursor', handler);
  },
  onClick: (cb) => {
    const handler = (_, btn) => cb(btn);
    ipcRenderer.on('neko:click', handler);
    return () => ipcRenderer.removeListener('neko:click', handler);
  },
  onAction: (cb) => {
    const handler = (_, action) => cb(action);
    ipcRenderer.on('neko:action', handler);
    return () => ipcRenderer.removeListener('neko:action', handler);
  },
  onFrame: (cb) => {
    const handler = (_, payload) => cb(payload);
    ipcRenderer.on('neko:frame', handler);
    return () => ipcRenderer.removeListener('neko:frame', handler);
  }
});
