import { useEffect, useState } from 'react';
import { Route, Routes, useNavigate } from 'react-router-dom';
import { Layout } from './components/Layout';
import { items } from './data/items';
import { BasketPage } from './pages/BasketPage';
import { CatalogPage } from './pages/CatalogPage';
import { ItemDetailPage } from './pages/ItemDetailPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { MAX_UNITS_PER_ITEM, addUnit, getTotalUnits, removeUnit, type Basket } from './utils/basket';
import { notifyItemAdded, subscribeToMenuActions } from './utils/desktop';
import { loadBasket, saveBasket } from './utils/storage';
import { APP_TITLE } from './utils/useDocumentTitle';

const VALID_IDS = items.map((item) => item.id);

const App = () => {
  const navigate = useNavigate();
  const [basket, setBasket] = useState<Basket>({});
  const [isBasketLoaded, setIsBasketLoaded] = useState<boolean>(false);

  useEffect(() => {
    let isCancelled = false;
    void loadBasket(VALID_IDS).then((storedBasket) => {
      if (!isCancelled) {
        setBasket(storedBasket);
        setIsBasketLoaded(true);
      }
    });
    return () => {
      isCancelled = true;
    };
  }, []);

  useEffect(() => {
    if (isBasketLoaded) {
      void saveBasket(basket);
    }
  }, [basket, isBasketLoaded]);

  useEffect(
    () =>
      subscribeToMenuActions((action) => {
        switch (action.type) {
          case 'navigate':
            navigate(action.path);
            break;
          case 'clear-basket':
            setBasket({});
            break;
        }
      }),
    [navigate],
  );

  const handleAdd = (id: number): void => {
    const currentQuantity = basket[id] ?? 0;
    const item = items.find((candidate) => candidate.id === id);
    if (!item || currentQuantity >= MAX_UNITS_PER_ITEM) {
      return;
    }
    setBasket((previous) => addUnit(previous, id));
    void notifyItemAdded({
      itemName: item.name,
      quantity: currentQuantity + 1,
      totalUnits: getTotalUnits(basket) + 1,
    });
  };
  const handleRemove = (id: number): void => setBasket((previous) => removeUnit(previous, id));
  const handleClear = (): void => setBasket({});

  const totalUnits = getTotalUnits(basket);

  return (
    <Routes>
      <Route element={<Layout title={APP_TITLE} totalUnits={totalUnits} />}>
        <Route
          index
          element={<CatalogPage items={items} basket={basket} onAdd={handleAdd} onRemove={handleRemove} />}
        />
        <Route
          path="basket"
          element={
            <BasketPage
              items={items}
              basket={basket}
              onAdd={handleAdd}
              onRemove={handleRemove}
              onClear={handleClear}
            />
          }
        />
        <Route
          path="item/:id"
          element={<ItemDetailPage items={items} basket={basket} onAdd={handleAdd} onRemove={handleRemove} />}
        />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
};

export default App;
