export type Basket = Record<number, number>;

export const MAX_UNITS_PER_ITEM = 5;

export const addUnit = (basket: Basket, id: number): Basket => {
  const current = basket[id] ?? 0;
  if (current >= MAX_UNITS_PER_ITEM) {
    return basket;
  }
  return { ...basket, [id]: current + 1 };
};

export const removeUnit = (basket: Basket, id: number): Basket => {
  const current = basket[id] ?? 0;
  if (current <= 0) {
    return basket;
  }
  if (current === 1) {
    const { [id]: _removed, ...rest } = basket;
    return rest;
  }
  return { ...basket, [id]: current - 1 };
};

export const getTotalUnits = (basket: Basket): number =>
  Object.values(basket).reduce((total, quantity) => total + quantity, 0);
