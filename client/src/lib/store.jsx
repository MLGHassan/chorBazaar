import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, getToken, setToken } from '../api';

const AuthCtx = createContext(null);
const CartCtx = createContext(null);
const ToastCtx = createContext(null);
const ConfirmCtx = createContext(null);

export const useAuth = () => useContext(AuthCtx);
export const useCart = () => useContext(CartCtx);
export const useToast = () => useContext(ToastCtx);
// window.confirm doesn't work in some previews so we use our own modal
export const useConfirm = () => useContext(ConfirmCtx);

const CART_KEY = 'chorbazaar.cart';
const readCart = () => { try { return JSON.parse(localStorage.getItem(CART_KEY) || '[]'); } catch { return []; } };
const writeCart = (c) => { try { localStorage.setItem(CART_KEY, JSON.stringify(c)); } catch { /* ignore */ } };

export function Providers({ children }) {
  // toasts
  const [toasts, setToasts] = useState([]);
  const toast = useCallback((msg, kind = 'ok') => {
    const id = Math.random();
    setToasts((t) => [...t, { id, msg, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3200);
  }, []);

  // confirm
  const [ask, setAsk] = useState(null);
  const confirm = useCallback((message, okLabel = 'Yes, do it') => new Promise((resolve) => setAsk({ message, okLabel, resolve })), []);
  const answer = (v) => { ask?.resolve(v); setAsk(null); };

  // auth
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  useEffect(() => {
    if (!getToken()) { setAuthReady(true); return; }
    api.me().then(setUser).catch(() => setToken(null)).finally(() => setAuthReady(true));
  }, []);
  const auth = useMemo(() => ({
    user, authReady, setUser,
    async login(creds) { const r = await api.login(creds); setToken(r.token); setUser(r.user); return r.user; },
    async register(data) { const r = await api.register(data); setToken(r.token); setUser(r.user); return r.user; },
    logout() { setToken(null); setUser(null); },
  }), [user, authReady]);

  // cart (key includes the custom design so the same item can be added with different colours)
  const [cart, setCart] = useState(() => readCart().filter((i) => i.key));
  useEffect(() => writeCart(cart), [cart]);
  const cartApi = useMemo(() => ({
    items: cart,
    count: cart.reduce((s, i) => s + i.qty, 0),
    total: cart.reduce((s, i) => s + i.qty * i.snapshot.price, 0),
    add(p, qty = 1, custom = null) {
      const key = custom ? `${p.id}|${JSON.stringify(custom)}` : p.id;
      const price = p.price + (custom ? Number(p.customizer?.extraCost) || 0 : 0);
      setCart((c) => {
        const max = p.stock ?? 99;
        const ex = c.find((i) => i.key === key);
        if (ex) return c.map((i) => (i.key === key ? { ...i, qty: Math.min(max, i.qty + qty) } : i));
        return [...c, { key, productId: p.id, qty: Math.min(max, qty), custom, snapshot: { title: p.title, price, category: p.category, image: p.images?.[0] || '', stock: p.stock, leadDays: p.leadDays, shop: p.seller?.shopName || '', template: custom ? p.customizer.template : null } }];
      });
    },
    setQty(key, qty) { setCart((c) => c.map((i) => (i.key === key ? { ...i, qty: Math.max(1, Math.min(i.snapshot.stock || 99, qty)) } : i))); },
    remove(key) { setCart((c) => c.filter((i) => i.key !== key)); },
    clear() { setCart([]); },
  }), [cart]);

  return (
    <ConfirmCtx.Provider value={confirm}>
    <ToastCtx.Provider value={toast}>
      <AuthCtx.Provider value={auth}>
        <CartCtx.Provider value={cartApi}>
          {children}
          <div className="toasts" aria-live="polite">
            {toasts.map((t) => <div key={t.id} className={`toast toast-${t.kind}`}>{t.kind === 'err' ? '☁︎' : '✦'} {t.msg}</div>)}
          </div>
        </CartCtx.Provider>
      </AuthCtx.Provider>
    </ToastCtx.Provider>
    {ask && (
      <div className="modal-back" onClick={() => answer(false)}>
        <div className="card modal" role="alertdialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
          <div className="modal-icon">🧚</div>
          <p>{ask.message}</p>
          <div className="row gap-sm" style={{ justifyContent: 'center' }}>
            <button className="btn btn-ghost btn-sm" onClick={() => answer(false)}>Never mind</button>
            <button className="btn btn-primary btn-sm" autoFocus onClick={() => answer(true)}>{ask.okLabel}</button>
          </div>
        </div>
      </div>
    )}
    </ConfirmCtx.Provider>
  );
}
