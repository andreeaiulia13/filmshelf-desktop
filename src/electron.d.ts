export type PersistedBasket = Record<number, number>;

export interface AppInfo {
  name: string;
  version: string;
  platform: string;
}

export interface WindowTitleInfo {
  pageTitle: string;
  totalUnits: number;
}

export interface ItemAddedNotification {
  itemName: string;
  quantity: number;
  totalUnits: number;
}

export type MenuNavigationPath = '/' | '/basket';

export type MenuAction =
  | { type: 'navigate'; path: MenuNavigationPath }
  | { type: 'clear-basket' };

export interface ElectronAPI {
  getAppInfo: () => Promise<AppInfo>;
  loadBasket: () => Promise<PersistedBasket>;
  saveBasket: (basket: PersistedBasket) => Promise<boolean>;
  setWindowTitle: (titleInfo: WindowTitleInfo) => Promise<boolean>;
  notifyItemAdded: (notification: ItemAddedNotification) => Promise<boolean>;
  onMenuAction: (callback: (action: unknown) => void) => () => void;
}

declare global {
  interface Window {
    electronAPI?: ElectronAPI;
  }
}
