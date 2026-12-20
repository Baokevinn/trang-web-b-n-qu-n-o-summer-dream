import { useCallback, useEffect, useState } from 'react';
import type { Item } from '../types';

export function useCart() {
  const [cart, setCart] = useState<Item[]>(() => {
    try { return JSON.parse(localStorage.getItem('cart') ?? '[]'); } catch { return []; }
  });
  useEffect(() => { localStorage.setItem('cart', JSON.stringify(cart)); }, [cart]);

  const add = useCallback((item: Item) => {
    setCart(prev => {
      const i = prev.findIndex(x => x.id === item.id && x.size === item.size);
      if (i === -1) return [...prev, item];
      return prev.map((x, n) => (n === i ? { ...x, qty: x.qty + item.qty } : x));
    });
  }, []);
  const remove = useCallback((index: number) => setCart(prev => prev.filter((_, n) => n !== index)), []);
  const clear = useCallback(() => setCart([]), []);

  const count = cart.reduce((s, i) => s + i.qty, 0);
  const total = cart.reduce((s, i) => s + i.price * i.qty, 0);
  return { cart, add, remove, clear, count, total };
}
