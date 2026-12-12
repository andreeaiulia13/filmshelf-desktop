import { MAX_UNITS_PER_ITEM } from '../utils/basket';

interface QuantityControlsProps {
  itemName: string;
  quantity: number;
  onAdd: () => void;
  onRemove: () => void;
}

export const QuantityControls = ({ itemName, quantity, onAdd, onRemove }: QuantityControlsProps) => {
  const isAtLimit = quantity >= MAX_UNITS_PER_ITEM;

  return (
    <div className="quantity">
      <div className="quantity__row">
        <button
          type="button"
          className="quantity__button"
          onClick={onRemove}
          disabled={quantity === 0}
          aria-label={`Remove one ${itemName} from the basket`}
        >
          −
        </button>
        <span className="quantity__value" aria-live="polite">
          {quantity} in basket
        </span>
        <button
          type="button"
          className="quantity__button"
          onClick={onAdd}
          disabled={isAtLimit}
          aria-label={`Add one ${itemName} to the basket`}
        >
          +
        </button>
      </div>
      {isAtLimit && (
        <p className="quantity__limit" role="status">
          Maximum of {MAX_UNITS_PER_ITEM} units per item reached
        </p>
      )}
    </div>
  );
};
