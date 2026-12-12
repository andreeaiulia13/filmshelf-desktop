import type { AppInfo, ItemAddedNotification, MenuAction, WindowTitleInfo } from '../electron';

const MENU_PATHS: readonly string[] = ['/', '/basket'];

const isMenuAction = (value: unknown): value is MenuAction => {
  if (typeof value !== 'object' || value === null || !('type' in value)) {
    return false;
  }
  if (value.type === 'clear-basket') {
    return true;
  }
  return (
    value.type === 'navigate' &&
    'path' in value &&
    typeof value.path === 'string' &&
    MENU_PATHS.includes(value.path)
  );
};

export const isDesktop = (): boolean => window.electronAPI !== undefined;

export const getAppInfo = async (): Promise<AppInfo | null> => {
  try {
    return (await window.electronAPI?.getAppInfo()) ?? null;
  } catch {
    return null;
  }
};

export const setWindowTitle = async (titleInfo: WindowTitleInfo): Promise<void> => {
  try {
    await window.electronAPI?.setWindowTitle(titleInfo);
  } catch {
    return;
  }
};

export const notifyItemAdded = async (notification: ItemAddedNotification): Promise<void> => {
  try {
    await window.electronAPI?.notifyItemAdded(notification);
  } catch {
    return;
  }
};

export const subscribeToMenuActions = (handler: (action: MenuAction) => void): (() => void) => {
  const api = window.electronAPI;
  if (!api) {
    return () => {};
  }
  return api.onMenuAction((action) => {
    if (isMenuAction(action)) {
      handler(action);
    }
  });
};
