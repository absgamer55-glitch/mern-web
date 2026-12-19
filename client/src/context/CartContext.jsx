import { createContext, useContext, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from './AuthContext.jsx';
import { track } from '../pixel.js';

const CartContext = createContext(null);
export const useCart = () => useContext(CartContext);

// The cart lives in the database, one per signed-in customer.
// add() returns true on success, a message string on failure, and false when
// the visitor had to be sent to sign in first.
export function CartProvider({ children }) {
  const { user } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => { localStorage.removeItem('cart'); }, []); // the old browser-only cart

  const refresh = async () => {
    try { setItems((await api('/orders/cart')).items); } catch { /* keep what we have */ }
  };

  useEffect(() => {
    if (!user) { setItems([]); setLoading(false); return; }
    setLoading(true);
    refresh().finally(() => setLoading(false));
  }, [user?.id]);

  const add = async (p, qty = 1) => {
    if (!user) { nav('/login', { state: { from: loc.pathname } }); return false; }
    try {
      setItems((await api('/orders/cart/items', { method: 'POST', body: { product: p._id, qty } })).items);
      track('AddToCart', { content_ids: [p._id], content_name: p.name, content_type: 'product', value: p.price * qty, currency: 'PKR' });
      return true;
    } catch (e) { return e.message; }
  };

  const setQty = async (id, qty) => {
    const q = Math.max(1, qty);
    setItems((cur) => cur.map((i) => (i._id === id ? { ...i, qty: q } : i)));
    try { setItems((await api(`/orders/cart/items/${id}`, { method: 'PUT', body: { qty: q } })).items); }
    catch { refresh(); }
  };

  const remove = async (id) => {
    setItems((cur) => cur.filter((i) => i._id !== id));
    try { setItems((await api(`/orders/cart/items/${id}`, { method: 'DELETE' })).items); }
    catch { refresh(); }
  };

  // Placing an order empties the cart on the server, so this only updates the screen.
  const clear = () => setItems([]);

  const count = items.reduce((n, i) => n + i.qty, 0);
  const total = items.reduce((n, i) => n + i.qty * i.price, 0);

  return <CartContext.Provider value={{ items, loading, add, setQty, remove, clear, count, total }}>{children}</CartContext.Provider>;
}
