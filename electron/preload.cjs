'use strict';

const { contextBridge, ipcRenderer } = require('electron');

const MENU_ACTION_CHANNEL = 'menu:action';

contextBridge.exposeInMainWorld('electronAPI', {
  getAppInfo: () => ipcRenderer.invoke('app:get-info'),

  loadBasket: () => ipcRenderer.invoke('basket:load'),

  saveBasket: (basket) => ipcRenderer.invoke('basket:save', basket),

  setWindowTitle: (titleInfo) => ipcRenderer.invoke('window:set-title', titleInfo),

  notifyItemAdded: (notification) => ipcRenderer.invoke('notification:item-added', notification),

  onMenuAction: (callback) => {
    if (typeof callback !== 'function') {
      return () => {};
    }
    const listener = (_event, action) => callback(action);
    ipcRenderer.on(MENU_ACTION_CHANNEL, listener);
    return () => {
      ipcRenderer.removeListener(MENU_ACTION_CHANNEL, listener);
    };
  },
});
