'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { fileURLToPath } = require('node:url');
const { app, BrowserWindow, ipcMain, Notification, shell } = require('electron');
const { buildAppMenu } = require('./menu.cjs');
const { MAX_UNITS_PER_ITEM, readBasket, writeBasket, validateBasketStrict } = require('./store.cjs');

const isDev = process.env.NODE_ENV === 'development' && !app.isPackaged;

const hasRemoteDebugging =
  app.commandLine.hasSwitch('remote-debugging-port') || app.commandLine.hasSwitch('remote-debugging-pipe');
if (!isDev && hasRemoteDebugging) {
  app.exit(1);
}

const APP_ID = 'com.filmshelf.desktop';
const APP_NAME = 'FilmShelf';
const DEV_SERVER_URL = 'http://localhost:5173';
const DEV_SERVER_ORIGIN = new URL(DEV_SERVER_URL).origin;
const PROD_INDEX_PATH = path.join(__dirname, '../dist/index.html');
const ICON_PATH = path.join(__dirname, '../build/icon.png');

const MAX_TITLE_LENGTH = 80;
const MAX_ITEM_NAME_LENGTH = 120;
const MAX_TOTAL_UNITS = 100_000;

let mainWindow = null;

if (process.platform === 'win32') {
  app.setAppUserModelId(APP_ID);
}

const hasSingleInstanceLock = app.requestSingleInstanceLock();

if (!hasSingleInstanceLock) {
  app.quit();
}

app.on('second-instance', () => {
  if (mainWindow) {
    if (mainWindow.isMinimized()) {
      mainWindow.restore();
    }
    mainWindow.show();
    mainWindow.focus();
  }
});

const isAppUrl = (rawUrl) => {
  let url;
  try {
    url = new URL(rawUrl);
  } catch {
    return false;
  }
  if (isDev) {
    return url.origin === DEV_SERVER_ORIGIN;
  }
  if (url.protocol !== 'file:') {
    return false;
  }
  try {
    return path.normalize(fileURLToPath(url)) === path.normalize(PROD_INDEX_PATH);
  } catch {
    return false;
  }
};

const isTrustedSender = (event) => {
  const frame = event.senderFrame;
  if (!frame || !mainWindow || event.sender !== mainWindow.webContents) {
    return false;
  }
  return isAppUrl(frame.url);
};

const handleTrusted = (channel, handler) => {
  ipcMain.handle(channel, (event, ...args) => {
    if (!isTrustedSender(event)) {
      throw new Error(`Blocked IPC call on "${channel}" from an untrusted sender.`);
    }
    return handler(event, ...args);
  });
};

const isPlainObject = (value) =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const hasExactKeys = (value, keys) => {
  const actual = Object.keys(value);
  return actual.length === keys.length && keys.every((key) => actual.includes(key));
};

const isPrintable = (character) => {
  const code = character.charCodeAt(0);
  return code >= 0x20 && code !== 0x7f;
};

const cleanText = (value, maxLength) =>
  Array.from(value).filter(isPrintable).join('').trim().slice(0, maxLength);

const isNonNegativeInteger = (value, max) => Number.isInteger(value) && value >= 0 && value <= max;

const registerIpcHandlers = () => {
  handleTrusted('app:get-info', () => ({
    name: APP_NAME,
    version: app.getVersion(),
    platform: process.platform,
  }));

  handleTrusted('basket:load', () => readBasket());

  handleTrusted('basket:save', (_event, basket) => {
    const clean = validateBasketStrict(basket);
    if (clean === null) {
      return false;
    }
    return writeBasket(clean);
  });

  handleTrusted('window:set-title', (event, titleInfo) => {
    if (
      !isPlainObject(titleInfo) ||
      !hasExactKeys(titleInfo, ['pageTitle', 'totalUnits']) ||
      typeof titleInfo.pageTitle !== 'string' ||
      !isNonNegativeInteger(titleInfo.totalUnits, MAX_TOTAL_UNITS)
    ) {
      return false;
    }
    const pageTitle = cleanText(titleInfo.pageTitle, MAX_TITLE_LENGTH) || APP_NAME;
    const { totalUnits } = titleInfo;
    const basketText =
      totalUnits === 0 ? 'basket empty' : `${totalUnits} ${totalUnits === 1 ? 'unit' : 'units'} in basket`;

    const window = BrowserWindow.fromWebContents(event.sender);
    if (!window || window.isDestroyed()) {
      return false;
    }
    window.setTitle(`${pageTitle} — ${APP_NAME} (${basketText})`);
    return true;
  });

  handleTrusted('notification:item-added', (event, notification) => {
    if (
      !isPlainObject(notification) ||
      !hasExactKeys(notification, ['itemName', 'quantity', 'totalUnits']) ||
      typeof notification.itemName !== 'string' ||
      !isNonNegativeInteger(notification.quantity, MAX_UNITS_PER_ITEM) ||
      notification.quantity < 1 ||
      !isNonNegativeInteger(notification.totalUnits, MAX_TOTAL_UNITS)
    ) {
      return false;
    }
    if (!Notification.isSupported()) {
      return false;
    }
    const itemName = cleanText(notification.itemName, MAX_ITEM_NAME_LENGTH);
    if (itemName.length === 0) {
      return false;
    }
    const { quantity, totalUnits } = notification;

    const nativeNotification = new Notification({
      title: `${itemName} added to your basket`,
      body:
        `${quantity} of ${MAX_UNITS_PER_ITEM} copies · ` +
        `${totalUnits} ${totalUnits === 1 ? 'unit' : 'units'} in your basket in total.`,
      silent: false,
    });

    const window = BrowserWindow.fromWebContents(event.sender);
    nativeNotification.on('click', () => {
      if (window && !window.isDestroyed()) {
        if (window.isMinimized()) {
          window.restore();
        }
        window.show();
        window.focus();
      }
    });
    nativeNotification.show();
    return true;
  });
};

const createWindow = () => {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 820,
    minHeight: 600,
    title: APP_NAME,
    show: false,
    backgroundColor: '#f4f6fb',
    ...(fs.existsSync(ICON_PATH) ? { icon: ICON_PATH } : {}),
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      allowRunningInsecureContent: false,
      webviewTag: false,
      devTools: isDev,
      preload: path.join(__dirname, 'preload.cjs'),
    },
  });

  mainWindow.on('page-title-updated', (event) => {
    event.preventDefault();
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (!isAppUrl(url)) {
      event.preventDefault();
    }
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    try {
      if (new URL(url).protocol === 'https:') {
        void shell.openExternal(url);
      }
    } catch {}
    return { action: 'deny' };
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  if (isDev) {
    void mainWindow.loadURL(DEV_SERVER_URL);
  } else {
    void mainWindow.loadFile(PROD_INDEX_PATH);
  }
};

app.on('web-contents-created', (_event, contents) => {
  contents.on('will-attach-webview', (event) => {
    event.preventDefault();
  });
});

if (hasSingleInstanceLock) {
  app.whenReady().then(() => {
    registerIpcHandlers();
    buildAppMenu({ isDev });
    createWindow();

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        createWindow();
      }
    });
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
      app.quit();
    }
  });
}
