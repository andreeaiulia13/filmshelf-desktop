import { Link, useNavigate, useParams } from 'react-router-dom';
import { CategoryBadge } from '../components/CategoryBadge';
import { QuantityControls } from '../components/QuantityControls';
import type { Item } from '../data/items';
import type { Basket } from '../utils/basket';
import { formatId } from '../utils/format';
import { useDocumentTitle } from '../utils/useDocumentTitle';

interface ItemDetailPageProps {
  items: Item[];
  basket: Basket;
  onAdd: (id: number) => void;
  onRemove: (id: number) => void;
}

export const ItemDetailPage = ({ items, basket, onAdd, onRemove }: ItemDetailPageProps) => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  
  const item = items.find((candidate) => String(candidate.id) === id);

  useDocumentTitle(item ? item.name : 'Item not found');

  const backButton = (
    <button type="button" className="button button--secondary" onClick={() => navigate(-1)}>
      ← Back
    </button>
  );

  if (!item) {
    return (
      <section className="empty-state">
        {backButton}
        <h1 className="page-title">Item not found</h1>
        <p className="empty-message">There is no movie with catalog ID “{id}”.</p>
        <Link to="/" className="button">
          Go to the catalog
        </Link>
      </section>
    );
  }

  return (
    <article className="detail">
      {backButton}
      <div className="detail__content">
        <img
          className="detail__image"
          src={item.posterUrl}
          alt={`Movie poster for ${item.name}`}
        />
        <div className="detail__info">
          <span className="card__id">{formatId(item.id)}</span>
          <h1 className="detail__name">{item.name}</h1>
          <CategoryBadge category={item.category} />
          <p className="detail__description">{item.description}</p>
          <dl className="detail__stats">
            <div>
              <dt>Year</dt>
              <dd>{item.year}</dd>
            </div>
            <div>
              <dt>Director</dt>
              <dd>{item.director}</dd>
            </div>
            <div>
              <dt>Runtime</dt>
              <dd>{item.runtimeMinutes} min</dd>
            </div>
          </dl>
          <QuantityControls
            itemName={item.name}
            quantity={basket[item.id] ?? 0}
            onAdd={() => onAdd(item.id)}
            onRemove={() => onRemove(item.id)}
          />
        </div>
      </div>
    </article>
  );
};
