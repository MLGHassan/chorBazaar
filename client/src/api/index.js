// talks to the express api. with VITE_DEMO=true it runs the services in the browser instead (no server needed)
import { createServices } from '../../../shared/services.js';
import { createMemoryDb } from '../../../shared/memoryDb.js';
import { seed } from '../../../shared/seed.js';

export const DEMO = import.meta.env.VITE_DEMO === 'true';
const BASE = import.meta.env.VITE_API_URL || '/api';
const TOKEN_KEY = 'chorbazaar.token';

const storage = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { /* storage unavailable */ } },
};
export const getToken = () => storage.get(TOKEN_KEY);
export const setToken = (t) => storage.set(TOKEN_KEY, t);

// http
async function http(method, url, body) {
  const headers = { 'Content-Type': 'application/json' };
  const t = getToken();
  if (t) headers.Authorization = `Bearer ${t}`;
  let res;
  try {
    res = await fetch(BASE + url, { method, headers, body: body ? JSON.stringify(body) : undefined });
  } catch {
    throw new Error('Cannot reach the ChorBazaar server. Is it running?');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) { const e = new Error(data.error || 'Something went wrong.'); e.status = res.status; throw e; }
  return data;
}
const qs = (o = {}) => {
  const p = new URLSearchParams(Object.entries(o).filter(([, v]) => v !== undefined && v !== '' && v !== null));
  const s = p.toString();
  return s ? `?${s}` : '';
};

const httpApi = {
  register: (d) => http('POST', '/auth/register', d),
  login: (d) => http('POST', '/auth/login', d),
  me: () => http('GET', '/auth/me'),
  updateProfile: (d) => http('PATCH', '/users/me', d),
  sellers: () => http('GET', '/sellers'),
  seller: (id) => http('GET', `/sellers/${id}`),
  products: (q) => http('GET', `/products${qs(q)}`),
  product: (id) => http('GET', `/products/${id}`),
  createProduct: (d) => http('POST', '/products', d),
  updateProduct: (id, d) => http('PATCH', `/products/${id}`, d),
  deleteProduct: (id) => http('DELETE', `/products/${id}`),
  addReview: (id, d) => http('POST', `/products/${id}/reviews`, d),
  orders: () => http('GET', '/orders'),
  placeOrder: (d) => http('POST', '/orders', d),
  setOrderStatus: (id, status) => http('PATCH', `/orders/${id}/status`, { status }),
  order: (id) => http('GET', `/orders/${id}`),
  addWip: (id, d) => http('POST', `/orders/${id}/wip`, d),
  removeWip: (id, wipId) => http('DELETE', `/orders/${id}/wip/${wipId}`),
  heartWip: (id, wipId) => http('POST', `/orders/${id}/wip/${wipId}/heart`),
  requests: (q) => http('GET', `/requests${qs(q)}`),
  request: (id) => http('GET', `/requests/${id}`),
  createRequest: (d) => http('POST', '/requests', d),
  cancelRequest: (id) => http('POST', `/requests/${id}/cancel`),
  placeBid: (id, d) => http('POST', `/requests/${id}/bids`, d),
  withdrawBid: (id) => http('DELETE', `/bids/${id}`),
  acceptBid: (id, d) => http('POST', `/bids/${id}/accept`, d),
  adminOverview: () => http('GET', '/admin/overview'),
  removeUser: (id) => http('DELETE', `/admin/users/${id}`),
};

// demo mode
function makeDemoApi() {
  const KEY = 'chorbazaar.demo.v2';
  let initial = {};
  try { initial = JSON.parse(storage.get(KEY) || '{}'); } catch { initial = {}; }
  const db = createMemoryDb(initial, (data) => storage.set(KEY, JSON.stringify(data)));
  // not real hashing, demo only (server uses bcrypt)
  const crypto = { hash: async (p) => `demo$${p}`, compare: async (p, h) => h === `demo$${p}` };
  const svc = createServices(db, crypto);
  const ready = seed(db, crypto);
  const delay = () => new Promise((r) => setTimeout(r, 120));

  const actor = async () => {
    const id = getToken();
    if (!id) return null;
    const u = await db.get('users', id);
    return u ? { id: u.id, role: u.role } : null;
  };
  const wrap = (fn) => async (...args) => { await ready; await delay(); return fn(await actor(), ...args); };
  const authed = (user) => ({ user, token: user.id });

  return {
    register: wrap(async (_, d) => authed(await svc.register(d))),
    login: wrap(async (_, d) => authed(await svc.login(d))),
    me: wrap((a) => svc.me(a)),
    updateProfile: wrap((a, d) => svc.updateProfile(a, d)),
    sellers: wrap(() => svc.listSellers()),
    seller: wrap((_, id) => svc.getSeller(id)),
    products: wrap((_, q) => svc.listProducts(q)),
    product: wrap((_, id) => svc.getProduct(id)),
    createProduct: wrap((a, d) => svc.createProduct(a, d)),
    updateProduct: wrap((a, id, d) => svc.updateProduct(a, id, d)),
    deleteProduct: wrap((a, id) => svc.deleteProduct(a, id)),
    addReview: wrap((a, id, d) => svc.addReview(a, id, d)),
    orders: wrap((a) => svc.myOrders(a)),
    placeOrder: wrap((a, d) => svc.placeOrder(a, d)),
    setOrderStatus: wrap((a, id, s) => svc.updateOrderStatus(a, id, s)),
    order: wrap((a, id) => svc.getOrder(a, id)),
    addWip: wrap((a, id, d) => svc.addWip(a, id, d)),
    removeWip: wrap((a, id, w) => svc.removeWip(a, id, w)),
    heartWip: wrap((a, id, w) => svc.heartWip(a, id, w)),
    requests: wrap((a, q = {}) => svc.listRequests({ ...q, mine: q.mine === '1', actor: a })),
    request: wrap((_, id) => svc.getRequest(id)),
    createRequest: wrap((a, d) => svc.createRequest(a, d)),
    cancelRequest: wrap((a, id) => svc.cancelRequest(a, id)),
    placeBid: wrap((a, id, d) => svc.placeBid(a, id, d)),
    withdrawBid: wrap((a, id) => svc.withdrawBid(a, id)),
    acceptBid: wrap((a, id, d) => svc.acceptBid(a, id, d)),
    adminOverview: wrap((a) => svc.adminOverview(a)),
    removeUser: wrap((a, id) => svc.removeUser(a, id)),
    resetDemo: () => { storage.set(KEY, null); storage.set(TOKEN_KEY, null); location.reload(); },
  };
}

export const api = DEMO ? makeDemoApi() : httpApi;
export { CATEGORIES, WIP_STAGES } from '../../../shared/services.js';
export * as customizer from '../../../shared/customizer.js';
export { DEMO_ACCOUNTS, DEMO_PASSWORD } from '../../../shared/seed.js';
