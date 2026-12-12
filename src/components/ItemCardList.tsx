import type { Item } from '../data/items';
import type { Basket } from '../utils/basket';
import { ItemCard } from './ItemCard';

interface ItemCardListProps {
  items: Item[];
  basket: Basket;
  onAdd: (id: number) => void;
  onRemove: (id: number) => void;
}

export const ItemCardList = ({ items, basket, onAdd, onRemove }: ItemCardListProps) => (
  <ul className="card-list">
    {items.map((item) => (
      <li key={item.id}>
        <ItemCard item={item} quantity={basket[item.id] ?? 0} onAdd={onAdd} onRemove={onRemove} />
      </li>
    ))}
  </ul>
);
