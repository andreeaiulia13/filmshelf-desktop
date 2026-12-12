import type { Item } from '../data/items';

export type SortCriterion = 'id' | 'name' | 'category';

export const ALL_CATEGORIES = 'all';

export const SORT_OPTIONS: { value: SortCriterion; label: string }[] = [
  { value: 'id', label: 'By id' },
  { value: 'name', label: 'By name (A→Z)' },
  { value: 'category', label: 'By category (A→Z)' },
];

export const isSortCriterion = (value: string): value is SortCriterion =>
  SORT_OPTIONS.some((option) => option.value === value);

export const getCategories = (list: Item[]): string[] => [
  ...new Set(list.map((item) => item.category)),
];

const compareItems = (a: Item, b: Item, criterion: SortCriterion): number => {
  switch (criterion) {
    case 'name':
      return a.name.localeCompare(b.name);
    case 'category':
      return a.category.localeCompare(b.category) || a.id - b.id;
    case 'id':
      return a.id - b.id;
  }
};

interface FilterOptions {
  category: string;
  search: string;
  sortBy: SortCriterion;
  reversed: boolean;
}

export const getVisibleItems = (list: Item[], options: FilterOptions): Item[] => {
  const query = options.search.trim().toLowerCase();
  const filtered = list.filter(
    (item) =>
      (options.category === ALL_CATEGORIES || item.category === options.category) &&
      item.name.toLowerCase().includes(query),
  );
  const sorted = [...filtered].sort((a, b) => compareItems(a, b, options.sortBy));
  return options.reversed ? [...sorted].reverse() : sorted;
};
