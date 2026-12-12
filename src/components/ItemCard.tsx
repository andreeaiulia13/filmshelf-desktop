import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { Item } from '../data/items';
import { formatId } from '../utils/format';
import { CategoryBadge } from './CategoryBadge';
import { QuantityControls } from './QuantityControls';

interface ItemCardProps {
  item: Item;
  quantity: number;
  onAdd: (id: number) => void;
  onRemove: (id: number) => void;
}

export const ItemCard = ({ item, quantity, onAdd, onRemove }: ItemCardProps) => {
  const [isFavorite, setIsFavorite] = useState<boolean>(false);
  const detailPath = `/item/${item.id}`;

  return (
    <article className={isFavorite ? 'card card--favorite' : 'card'}>
      <button
        type="button"
        className="card__favorite"
        onClick={() => setIsFavorite((previous) => !previous)}
        aria-pressed={isFavorite}
        aria-label={isFavorite ? `Remove ${item.name} from favorites` : `Mark ${item.name} as favorite`}
      >
        {isFavorite ? '★' : '☆'}
      </button>
      <Link to={detailPath} className="card__image-link">
        <img
          className="card__image"
          src={item.posterUrl}
          alt={`Movie poster for ${item.name}`}
          loading="lazy"
        />
      </Link>
      <span className="card__id">{formatId(item.id)}</span>
      <h2 className="card__name">
        <Link to={detailPath}>{item.name}</Link>
      </h2>
      <span className="card__year">{item.year}</span>
      <CategoryBadge category={item.category} />
      <QuantityControls
        itemName={item.name}
        quantity={quantity}
        onAdd={() => onAdd(item.id)}
        onRemove={() => onRemove(item.id)}
      />
    </article>
  );
};
