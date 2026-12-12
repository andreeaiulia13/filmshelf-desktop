import { useState } from 'react';
import { FilterBar } from '../components/FilterBar';
import { ItemCardList } from '../components/ItemCardList';
import type { Item } from '../data/items';
import type { Basket } from '../utils/basket';
import { ALL_CATEGORIES, getCategories, getVisibleItems, type SortCriterion } from '../utils/filters';
import { useDocumentTitle } from '../utils/useDocumentTitle';

interface CatalogPageProps {
  items: Item[];
  basket: Basket;
  onAdd: (id: number) => void;
  onRemove: (id: number) => void;
}

export const CatalogPage = ({ items, basket, onAdd, onRemove }: CatalogPageProps) => {
  useDocumentTitle('Catalog');

  const [category, setCategory] = useState<string>(ALL_CATEGORIES);
  const [search, setSearch] = useState<string>('');
  const [sortBy, setSortBy] = useState<SortCriterion>('id');
  const [reversed, setReversed] = useState<boolean>(false);

  const categories = getCategories(items);
  const visibleItems = getVisibleItems(items, { category, search, sortBy, reversed });

  return (
    <>
      <h1 className="page-title">Catalog</h1>
      <FilterBar
        categories={categories}
        category={category}
        search={search}
        sortBy={sortBy}
        reversed={reversed}
        onCategoryChange={setCategory}
        onSearchChange={setSearch}
        onSortChange={setSortBy}
        onToggleReverse={() => setReversed((previous) => !previous)}
      />
      <p className="counter" aria-live="polite">
        Showing {visibleItems.length} of {items.length} items
      </p>
      {visibleItems.length === 0 ? (
        <p className="empty-message">No results found</p>
      ) : (
        <ItemCardList items={visibleItems} basket={basket} onAdd={onAdd} onRemove={onRemove} />
      )}
    </>
  );
};
