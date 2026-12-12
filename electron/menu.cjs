'use strict';

const { Menu, dialog, shell } = require('electron');

const MENU_ACTION_CHANNEL = 'menu:action';
const TMDB_URL = 'https://www.themoviedb.org/';

const sendMenuAction = (browserWindow, action) => {
  if (browserWindow && !browserWindow.isDestroyed()) {
    browserWindow.webContents.send(MENU_ACTION_CHANNEL, action);
  }
};

const confirmAndClearBasket = async (browserWindow) => {
  if (!browserWindow || browserWindow.isDestroyed()) {
    return;
  }
  const { response } = await dialog.showMessageBox(browserWindow, {
    type: 'question',
    buttons: ['Empty basket', 'Cancel'],
    defaultId: 1,
    cancelId: 1,
    message: 'Empty your basket?',
    detail: 'All films will be removed from the basket. This cannot be undone.',
  });
  if (response === 0) {
    sendMenuAction(browserWindow, { type: 'clear-basket' });
  }
};

const buildAppMenu = ({ isDev }) => {
  const isMac = process.platform === 'darwin';

  const template = [
    ...(isMac ? [{ role: 'appMenu' }] : []),
    {
      label: 'File',
      submenu: [
        {
          label: 'Catalog',
          accelerator: 'CmdOrCtrl+1',
          click: (_item, browserWindow) => sendMenuAction(browserWindow, { type: 'navigate', path: '/' }),
        },
        {
          label: 'My Basket',
          accelerator: 'CmdOrCtrl+2',
          click: (_item, browserWindow) =>
            sendMenuAction(browserWindow, { type: 'navigate', path: '/basket' }),
        },
        { type: 'separator' },
        {
          label: 'Empty Basket…',
          accelerator: 'CmdOrCtrl+Shift+Backspace',
          click: (_item, browserWindow) => {
            void confirmAndClearBasket(browserWindow);
          },
        },
        { type: 'separator' },
        isMac ? { role: 'close' } : { role: 'quit' },
      ],
    },
    { role: 'editMenu' },
    {
      label: 'View',
      submenu: [
        { role: 'reload' },
        { role: 'forceReload' },
        ...(isDev ? [{ role: 'toggleDevTools' }] : []),
        { type: 'separator' },
        { role: 'resetZoom' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
        { type: 'separator' },
        { role: 'togglefullscreen' },
      ],
    },
    { role: 'windowMenu' },
    {
      role: 'help',
      submenu: [
        {
          label: 'About The Movie Database (TMDB)',
          click: () => {
            void shell.openExternal(TMDB_URL);
          },
        },
      ],
    },
  ];

  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
};

module.exports = { buildAppMenu };
