import { useState, useEffect, useCallback } from 'react';
import { cartStore, CartItem } from '../store/cartStore';

function buildQuantityMap(items: CartItem[]): Record<string, number> {
  const map: Record<string, number> = {};
  for (const item of items) {
    if (item?.id) {
      map[String(item.id)] = (map[String(item.id)] || 0) + (item.quantity || 1);
    }
  }
  return map;
}

export function useCartQuantities() {
  const [quantities, setQuantities] = useState<Record<string, number>>(() =>
    buildQuantityMap(cartStore.getItems())
  );

  useEffect(() => {
    const sync = () => {
      setQuantities(buildQuantityMap(cartStore.getItems()));
    };
    sync();
    const unsubscribe = cartStore.subscribe(sync);
    return unsubscribe;
  }, []);

  const getQty = useCallback(
    (id: string | number) => quantities[String(id)] || 0,
    [quantities]
  );

  const decrement = useCallback((id: string | number) => {
    const key = String(id);
    const current = cartStore.getItems().find((i) => String(i.id) === key);
    if (!current) return;
    if (current.quantity <= 1) {
      cartStore.removeItem(key);
    } else {
      cartStore.updateQuantity(key, current.quantity - 1);
    }
  }, []);

  return { quantities, getQty, decrement };
}
