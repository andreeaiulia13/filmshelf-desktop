import { Link } from 'react-router-dom';
import { ItemCardList } from '../components/ItemCardList';
import type { Item } from '../data/items';
import { getTotalUnits, type Basket } from '../utils/basket';
import { useDocumentTitle } from '../utils/useDocumentTitle';

interface BasketPageProps {
  items: Item[];
  basket: Basket;
  onAdd: (id: number) => void;
  onRemove: (id: number) => void;
  onClear: () => void;
}

export const BasketPage = ({ items, basket, onAdd, onRemove, onClear }: BasketPageProps) => {
  useDocumentTitle('My basket');

  const basketItems = items.filter((item) => (basket[item.id] ?? 0) > 0);
  const totalUnits = getTotalUnits(basket);

  if (basketItems.length === 0) {
    return (
      <section className="empty-state">
        <h1 className="page-title">My basket</h1>
        <p className="empty-message">Your basket is empty. Browse the catalog to find a movie!</p>
        <Link to="/" className="button">
          Back to the catalog
        </Link>
      </section>
    );
  }

  return (
    <>
      <div className="basket-header">
        <h1 className="page-title">My basket</h1>
        <button type="button" className="button button--danger" onClick={onClear}>
          Empty basket
        </button>
      </div>
      <p className="counter">
        {basketItems.length} different {basketItems.length === 1 ? 'item' : 'items'} ·{' '}
        {totalUnits} {totalUnits === 1 ? 'unit' : 'units'} in total
      </p>
      <ItemCardList items={basketItems} basket={basket} onAdd={onAdd} onRemove={onRemove} />
    </>
  );
};
