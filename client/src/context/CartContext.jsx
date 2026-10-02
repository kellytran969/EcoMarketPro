import { createContext, useContext, useEffect, useState } from 'react';
import api from '../api';
import { useAuth } from './AuthContext';

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const { user } = useAuth();
  const [cart, setCart] = useState({ items: [], subtotalCents: 0, itemCount: 0 });
  const [loading, setLoading] = useState(false);

  const refresh = async () => {
    if (!user) {
      setCart({ items: [], subtotalCents: 0, itemCount: 0 });
      return;
    }
    setLoading(true);
    try {
      const res = await api.get('/cart');
      setCart(res.data.cart);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const addItem = async (productId, qty = 1) => {
    const res = await api.post('/cart/items', { productId, qty });
    setCart(res.data.cart);
  };

  const updateQty = async (productId, qty) => {
    const res = await api.put(`/cart/items/${productId}`, { qty });
    setCart(res.data.cart);
  };

  const removeItem = async (productId) => {
    const res = await api.delete(`/cart/items/${productId}`);
    setCart(res.data.cart);
  };

  const clear = async () => {
    await api.delete('/cart');
    setCart({ items: [], subtotalCents: 0, itemCount: 0 });
  };

  return (
    <CartContext.Provider
      value={{ cart, loading, refresh, addItem, updateQty, removeItem, clear }}
    >
      {children}
    </CartContext.Provider>
  );
}

export const useCart = () => useContext(CartContext);
