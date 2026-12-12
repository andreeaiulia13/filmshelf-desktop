import { MAX_UNITS_PER_ITEM, type Basket } from './basket';

const isValidQuantity = (value: unknown): value is number =>
  typeof value === 'number' &&
  Number.isInteger(value) &&
  value > 0 &&
  value <= MAX_UNITS_PER_ITEM;

const sanitizeBasket = (value: unknown, validIds: number[]): Basket => {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return {};
  }
  const basket: Basket = {};
  for (const [key, quantity] of Object.entries(value)) {
    const id = Number(key);
    if (validIds.includes(id) && isValidQuantity(quantity)) {
      basket[id] = quantity;
    }
  }
  return basket;
};

export const loadBasket = async (validIds: number[]): Promise<Basket> => {
  const api = window.electronAPI;
  if (!api) {
    return {};
  }
  try {
    return sanitizeBasket(await api.loadBasket(), validIds);
  } catch {
    return {};
  }
};

export const saveBasket = async (basket: Basket): Promise<boolean> => {
  const api = window.electronAPI;
  if (!api) {
    return false;
  }
  try {
    return await api.saveBasket(basket);
  } catch {
    return false;
  }
};
