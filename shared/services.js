import { cleanCustomizerSettings, cleanCustomConfig } from './customizer.js';

// db can be the mongo adapter or the json one (see server/db), both have find/get/insert/update/remove

export const CATEGORIES = ['Crochet', 'Jewelry', 'Decor', 'Candles', 'Art', 'Clothing', 'Other'];
export const WIP_STAGES = ['Yarn & materials picked', 'Started', 'Halfway there', 'Details & finishing', 'Packed with love'];
export const ORDER_FLOW = { pending: ['shipped', 'cancelled'], shipped: ['delivered'], delivered: [], cancelled: [] };

export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
const fail = (status, msg) => { throw new HttpError(status, msg); };

const need = (actor, ...roles) => {
  if (!actor) fail(401, 'Please log in first.');
  if (roles.length && !roles.includes(actor.role)) fail(403, 'You are not allowed to do that.');
};
const str = (v, field, { min = 1, max = 2000 } = {}) => {
  const s = (v ?? '').toString().trim();
  if (s.length < min) fail(400, `${field} is required.`);
  if (s.length > max) fail(400, `${field} is too long.`);
  return s;
};
const num = (v, field, { min = 0, max = 1e9, int = false } = {}) => {
  const n = Number(v);
  if (!Number.isFinite(n) || n < min || n > max || (int && !Number.isInteger(n))) fail(400, `${field} must be a valid number.`);
  return n;
};

export const publicUser = (u) => u && ({
  id: u.id, name: u.name, email: u.email, role: u.role, shopName: u.shopName || '', story: u.story || '',
  location: u.location || '', hue: u.hue ?? 280, createdAt: u.createdAt,
});
const sellerCard = (u) => u && ({ id: u.id, name: u.name, shopName: u.shopName || u.name, location: u.location || '', hue: u.hue ?? 280 });

export function createServices(db, crypto) {
  const now = () => Date.now();

  // helpers
  async function ratingFor(productIds) {
    const all = await db.find('reviews');
    const mine = all.filter((r) => productIds.includes(r.productId));
    if (!mine.length) return { avg: 0, count: 0 };
    return { avg: mine.reduce((s, r) => s + r.rating, 0) / mine.length, count: mine.length };
  }
  async function decorateProduct(p, sellers) {
    const seller = sellers ? sellers.get(p.sellerId) : await db.get('users', p.sellerId);
    const r = await ratingFor([p.id]);
    return { ...p, seller: sellerCard(seller), rating: r.avg, reviewCount: r.count };
  }
  const requestStatus = (r) => (r.status === 'open' && r.closesAt <= now() ? 'closed' : r.status);

  // auth & users
  async function register({ name, email, password, role, shopName }) {
    name = str(name, 'Name', { max: 60 });
    email = str(email, 'Email', { max: 120 }).toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(email)) fail(400, 'Please enter a valid email.');
    password = str(password, 'Password', { min: 6, max: 100 });
    if (!['buyer', 'seller'].includes(role)) fail(400, 'Choose buyer or seller.');
    if ((await db.find('users', { email })).length) fail(409, 'An account with this email already exists.');
    const user = await db.insert('users', {
      name, email, role, passwordHash: await crypto.hash(password),
      shopName: role === 'seller' ? str(shopName || `${name}'s Studio`, 'Shop name', { max: 60 }) : '',
      story: '', location: '', hue: Math.floor(Math.random() * 360),
    });
    return publicUser(user);
  }

  async function login({ email, password }) {
    const [user] = await db.find('users', { email: (email || '').toString().trim().toLowerCase() });
    if (!user || !(await crypto.compare((password || '').toString(), user.passwordHash))) fail(401, 'Wrong email or password.');
    return publicUser(user);
  }

  async function me(actor) {
    need(actor);
    const u = await db.get('users', actor.id);
    if (!u) fail(401, 'Account no longer exists.');
    return publicUser(u);
  }

  async function updateProfile(actor, data) {
    need(actor);
    const patch = {};
    if (data.name !== undefined) patch.name = str(data.name, 'Name', { max: 60 });
    if (data.location !== undefined) patch.location = str(data.location, 'Location', { min: 0, max: 80 });
    if (data.hue !== undefined) patch.hue = num(data.hue, 'Colour', { max: 360 });
    if (actor.role === 'seller') {
      if (data.shopName !== undefined) patch.shopName = str(data.shopName, 'Shop name', { max: 60 });
      if (data.story !== undefined) patch.story = str(data.story, 'Maker story', { min: 0, max: 1500 });
    }
    return publicUser(await db.update('users', actor.id, patch));
  }

  async function listSellers() {
    const sellers = await db.find('users', { role: 'seller' });
    const products = await db.find('products');
    return Promise.all(sellers.map(async (s) => {
      const ids = products.filter((p) => p.sellerId === s.id).map((p) => p.id);
      const r = await ratingFor(ids);
      return { ...publicUser(s), email: undefined, productCount: ids.length, rating: r.avg, reviewCount: r.count };
    }));
  }

  async function getSeller(id) {
    const s = await db.get('users', id);
    if (!s || s.role !== 'seller') fail(404, 'Maker not found.');
    const products = await db.find('products', { sellerId: id });
    const map = new Map([[s.id, s]]);
    const decorated = await Promise.all(products.map((p) => decorateProduct(p, map)));
    const r = await ratingFor(products.map((p) => p.id));
    return { ...publicUser(s), email: undefined, products: decorated, rating: r.avg, reviewCount: r.count };
  }

  // products
  function cleanProduct(d, partial = false) {
    const out = {};
    const has = (k) => !partial || d[k] !== undefined;
    if (has('title')) out.title = str(d.title, 'Title', { max: 80 });
    if (has('description')) out.description = str(d.description, 'Description', { max: 2000 });
    if (has('price')) out.price = num(d.price, 'Price', { min: 1, max: 10_000_000 });
    if (has('stock')) out.stock = num(d.stock ?? 1, 'Stock', { min: 0, max: 10000, int: true });
    if (has('leadDays')) out.leadDays = num(d.leadDays ?? 0, 'Made-in days', { min: 0, max: 120, int: true });
    if (has('category')) {
      if (!CATEGORIES.includes(d.category)) fail(400, 'Pick a category.');
      out.category = d.category;
    }
    if (has('customizer')) {
      try { out.customizer = cleanCustomizerSettings(d.customizer); } catch (e) { fail(400, e.message); }
    }
    if (has('images')) {
      const imgs = Array.isArray(d.images) ? d.images.filter((x) => typeof x === 'string' && x.length < 1_500_000).slice(0, 4) : [];
      out.images = imgs;
    }
    return out;
  }

  async function listProducts({ q = '', category = '', min, max, sort = 'new', sellerId } = {}) {
    let list = await db.find('products');
    const users = new Map((await db.find('users', { role: 'seller' })).map((u) => [u.id, u]));
    list = list.filter((p) => users.has(p.sellerId));
    if (sellerId) list = list.filter((p) => p.sellerId === sellerId);
    if (category) list = list.filter((p) => p.category === category);
    if (min !== undefined && min !== '') list = list.filter((p) => p.price >= Number(min));
    if (max !== undefined && max !== '') list = list.filter((p) => p.price <= Number(max));
    const term = q.toString().trim().toLowerCase();
    if (term) {
      list = list.filter((p) => {
        const s = users.get(p.sellerId);
        return [p.title, p.description, p.category, s?.shopName, s?.name].join(' ').toLowerCase().includes(term);
      });
    }
    let out = await Promise.all(list.map((p) => decorateProduct(p, users)));
    const sorters = {
      new: (a, b) => b.createdAt - a.createdAt,
      'price-asc': (a, b) => a.price - b.price,
      'price-desc': (a, b) => b.price - a.price,
      rating: (a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount,
      fast: (a, b) => a.leadDays - b.leadDays,
    };
    out.sort(sorters[sort] || sorters.new);
    return out;
  }

  async function getProduct(id) {
    const p = await db.get('products', id);
    if (!p) fail(404, 'This item has vanished like fairy dust.');
    const reviews = await db.find('reviews', { productId: id });
    const buyers = await Promise.all(reviews.map((r) => db.get('users', r.buyerId)));
    const decorated = await decorateProduct(p);
    if (!decorated.seller) fail(404, 'This item is no longer available.');
    return {
      ...decorated,
      reviews: reviews.map((r, i) => ({ ...r, buyerName: buyers[i]?.name || 'Former customer' })).sort((a, b) => b.createdAt - a.createdAt),
    };
  }

  async function createProduct(actor, data) {
    need(actor, 'seller');
    return db.insert('products', { ...cleanProduct(data), sellerId: actor.id });
  }

  async function updateProduct(actor, id, data) {
    need(actor, 'seller', 'admin');
    const p = await db.get('products', id);
    if (!p) fail(404, 'Product not found.');
    if (actor.role !== 'admin' && p.sellerId !== actor.id) fail(403, 'This is not your listing.');
    return db.update('products', id, cleanProduct(data, true));
  }

  async function deleteProduct(actor, id) {
    need(actor, 'seller', 'admin');
    const p = await db.get('products', id);
    if (!p) fail(404, 'Product not found.');
    if (actor.role !== 'admin' && p.sellerId !== actor.id) fail(403, 'This is not your listing.');
    await db.remove('products', id);
    return { ok: true };
  }

  // orders
  async function placeOrder(actor, { items, address, phone, note }) {
    need(actor, 'buyer');
    address = str(address, 'Delivery address', { max: 300 });
    phone = str(phone, 'Phone number', { max: 30 });
    if (!Array.isArray(items) || !items.length) fail(400, 'Your cart is empty.');
    const lines = [];
    const wanted = new Map();
    for (const it of items) {
      const p = await db.get('products', it.productId);
      if (!p) fail(400, 'An item in your cart is no longer available.');
      const qty = num(it.qty, 'Quantity', { min: 1, max: 50, int: true });
      let custom = null;
      if (it.custom) {
        if (!p.customizer?.enabled) fail(400, `"${p.title}" cannot be customized.`);
        try { custom = { template: p.customizer.template, config: cleanCustomConfig(p.customizer, it.custom) }; } catch (e) { fail(400, e.message); }
      }
      wanted.set(p.id, (wanted.get(p.id) || 0) + qty);
      if (p.stock < wanted.get(p.id)) fail(400, `Only ${p.stock} left of "${p.title}".`);
      lines.push({ p, qty, custom, price: p.price + (custom ? p.customizer.extraCost || 0 : 0) });
    }
    const bySeller = new Map();
    for (const l of lines) {
      if (!bySeller.has(l.p.sellerId)) bySeller.set(l.p.sellerId, []);
      bySeller.get(l.p.sellerId).push(l);
    }
    const orders = [];
    for (const [sellerId, ls] of bySeller) {
      for (const { p, qty } of ls) {
        const fresh = await db.get('products', p.id);
        await db.update('products', p.id, { stock: fresh.stock - qty });
      }
      orders.push(await db.insert('orders', {
        buyerId: actor.id, sellerId, status: 'pending', payment: 'Cash on Delivery', address, phone,
        note: (note || '').toString().slice(0, 300), kind: 'shop',
        items: ls.map(({ p, qty, custom, price }) => ({ productId: p.id, title: p.title, price, qty, leadDays: p.leadDays, image: p.images?.[0] || '', category: p.category, custom })),
        total: ls.reduce((s, { qty, price }) => s + price * qty, 0),
        history: [{ status: 'pending', at: now() }], wip: [],
      }));
    }
    return orders;
  }

  async function decorateOrder(o) {
    const [buyer, seller] = await Promise.all([db.get('users', o.buyerId), db.get('users', o.sellerId)]);
    return { ...o, buyer: buyer ? { id: buyer.id, name: buyer.name } : null, seller: sellerCard(seller) };
  }

  async function myOrders(actor) {
    need(actor, 'buyer', 'seller');
    const list = await db.find('orders', actor.role === 'buyer' ? { buyerId: actor.id } : { sellerId: actor.id });
    const out = await Promise.all(list.map(decorateOrder));
    return out.sort((a, b) => b.createdAt - a.createdAt);
  }

  async function updateOrderStatus(actor, id, status) {
    need(actor, 'buyer', 'seller');
    const o = await db.get('orders', id);
    if (!o) fail(404, 'Order not found.');
    const isSeller = actor.role === 'seller' && o.sellerId === actor.id;
    const isBuyer = actor.role === 'buyer' && o.buyerId === actor.id;
    if (!isSeller && !isBuyer) fail(403, 'This is not your order.');
    if (isBuyer && status !== 'cancelled') fail(403, 'Only the maker can update shipping.');
    if (!ORDER_FLOW[o.status]?.includes(status)) fail(400, `Cannot move an order from ${o.status} to ${status}.`);
    if (status === 'cancelled' && o.kind === 'shop') {
      for (const it of o.items) {
        const p = await db.get('products', it.productId);
        if (p) await db.update('products', p.id, { stock: p.stock + it.qty });
      }
    }
    return decorateOrder(await db.update('orders', id, { status, history: [...(o.history || []), { status, at: now() }] }));
  }

  async function getOrder(actor, id) {
    need(actor);
    const o = await db.get('orders', id);
    if (!o) fail(404, 'Order not found.');
    if (actor.role !== 'admin' && o.buyerId !== actor.id && o.sellerId !== actor.id) fail(403, 'This is not your order.');
    return decorateOrder(o);
  }

  // wip photos
  async function ownOrderAsSeller(actor, id) {
    need(actor, 'seller');
    const o = await db.get('orders', id);
    if (!o) fail(404, 'Order not found.');
    if (o.sellerId !== actor.id) fail(403, 'This is not your order.');
    return o;
  }

  async function addWip(actor, orderId, { caption, image, stage }) {
    const o = await ownOrderAsSeller(actor, orderId);
    if (!['pending', 'shipped'].includes(o.status)) fail(400, 'Progress updates can only be added before delivery.');
    if ((o.wip || []).length >= 12) fail(400, 'An order can have at most 12 progress updates.');
    caption = str(caption, 'Caption', { max: 300 });
    if (typeof image !== 'string' || !image.startsWith('data:image/') || image.length > 1_500_000) fail(400, 'Please attach a progress photo.');
    if (stage && !WIP_STAGES.includes(stage)) fail(400, 'Unknown stage.');
    // mongo docs can't go over 16mb
    if ((o.wip || []).reduce((n, w) => n + (w.image?.length || 0), 0) + image.length > 10_000_000) fail(400, 'This order has too many large photos. Try a smaller one.');
    const entry = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), at: now(), caption, image, stage: stage || '', hearted: false };
    return decorateOrder(await db.update('orders', o.id, { wip: [...(o.wip || []), entry] }));
  }

  async function removeWip(actor, orderId, wipId) {
    const o = await ownOrderAsSeller(actor, orderId);
    return decorateOrder(await db.update('orders', o.id, { wip: (o.wip || []).filter((w) => w.id !== wipId) }));
  }

  async function heartWip(actor, orderId, wipId) {
    need(actor, 'buyer');
    const o = await db.get('orders', orderId);
    if (!o || o.buyerId !== actor.id) fail(404, 'Order not found.');
    if (!(o.wip || []).some((w) => w.id === wipId)) fail(404, 'Update not found.');
    return decorateOrder(await db.update('orders', o.id, { wip: o.wip.map((w) => (w.id === wipId ? { ...w, hearted: !w.hearted } : w)) }));
  }

  // reviews
  async function addReview(actor, productId, { rating, text }) {
    need(actor, 'buyer');
    rating = num(rating, 'Rating', { min: 1, max: 5, int: true });
    text = str(text, 'Review', { max: 800 });
    const p = await db.get('products', productId);
    if (!p) fail(404, 'Product not found.');
    const orders = await db.find('orders', { buyerId: actor.id, status: 'delivered' });
    if (!orders.some((o) => o.items.some((i) => i.productId === productId))) fail(403, 'You can review an item once it has been delivered to you.');
    if ((await db.find('reviews', { productId, buyerId: actor.id })).length) fail(409, 'You have already reviewed this item.');
    return db.insert('reviews', { productId, buyerId: actor.id, rating, text });
  }

  // wishing well (custom requests + bids)
  async function decorateRequest(r, withBids = false) {
    const bids = (await db.find('bids', { requestId: r.id })).filter((b) => b.status !== 'withdrawn');
    const buyer = await db.get('users', r.buyerId);
    const lowest = bids.length ? Math.min(...bids.map((b) => b.price)) : null;
    const out = { ...r, status: requestStatus(r), buyer: buyer ? { id: buyer.id, name: buyer.name } : null, bidCount: bids.length, lowestBid: lowest };
    if (withBids) {
      const sellers = await Promise.all(bids.map((b) => db.get('users', b.sellerId)));
      out.bids = bids.map((b, i) => ({ ...b, seller: sellerCard(sellers[i]) })).filter((b) => b.seller).sort((a, b) => a.price - b.price || a.createdAt - b.createdAt);
    }
    return out;
  }

  async function listRequests({ status = '', category = '', mine, actor } = {}) {
    let list = await db.find('requests');
    if (mine && actor?.role === 'buyer') list = list.filter((r) => r.buyerId === actor.id);
    if (mine && actor?.role === 'seller') {
      const myBids = await db.find('bids', { sellerId: actor.id });
      const ids = new Set(myBids.filter((b) => b.status !== 'withdrawn').map((b) => b.requestId));
      list = list.filter((r) => ids.has(r.id));
    }
    if (category) list = list.filter((r) => r.category === category);
    let out = await Promise.all(list.map((r) => decorateRequest(r)));
    out = out.filter((r) => r.buyer);
    if (status) out = out.filter((r) => r.status === status);
    if (mine && actor?.role === 'seller') {
      const myBids = await db.find('bids', { sellerId: actor.id });
      out = out.map((r) => ({ ...r, myBid: myBids.find((b) => b.requestId === r.id && b.status !== 'withdrawn') || null }));
    }
    return out.sort((a, b) => (a.status === 'open' ? 0 : 1) - (b.status === 'open' ? 0 : 1) || b.createdAt - a.createdAt);
  }

  async function getRequest(id) {
    const r = await db.get('requests', id);
    if (!r) fail(404, 'This wish could not be found.');
    return decorateRequest(r, true);
  }

  async function createRequest(actor, data) {
    need(actor, 'buyer');
    if (!CATEGORIES.includes(data.category)) fail(400, 'Pick a category.');
    const hours = num(data.durationHours, 'Bidding window', { min: 1, max: 24 * 14 });
    const images = Array.isArray(data.images) ? data.images.filter((x) => typeof x === 'string' && x.length < 1_500_000).slice(0, 3) : [];
    return db.insert('requests', {
      buyerId: actor.id,
      title: str(data.title, 'Title', { max: 80 }),
      description: str(data.description, 'Description', { max: 2000 }),
      category: data.category,
      budget: num(data.budget, 'Budget', { min: 1, max: 10_000_000 }),
      neededInDays: num(data.neededInDays, 'Needed within', { min: 1, max: 180, int: true }),
      closesAt: now() + hours * 3600_000,
      status: 'open', images, acceptedBidId: null, orderId: null,
    });
  }

  async function placeBid(actor, requestId, { price, days, note }) {
    need(actor, 'seller');
    const r = await db.get('requests', requestId);
    if (!r) fail(404, 'Wish not found.');
    if (requestStatus(r) !== 'open') fail(400, 'Bidding on this wish has closed.');
    price = num(price, 'Your price', { min: 1, max: 10_000_000 });
    days = num(days, 'Days to make', { min: 1, max: 180, int: true });
    note = str(note, 'A note to the buyer', { max: 600 });
    const [existing] = (await db.find('bids', { requestId, sellerId: actor.id })).filter((b) => b.status !== 'withdrawn');
    if (existing) return db.update('bids', existing.id, { price, days, note, updatedAt: now() });
    return db.insert('bids', { requestId, sellerId: actor.id, price, days, note, status: 'active' });
  }

  async function withdrawBid(actor, bidId) {
    need(actor, 'seller');
    const b = await db.get('bids', bidId);
    if (!b || b.sellerId !== actor.id) fail(404, 'Bid not found.');
    const r = await db.get('requests', b.requestId);
    if (r && requestStatus(r) === 'awarded') fail(400, 'This wish has already been awarded.');
    return db.update('bids', bidId, { status: 'withdrawn' });
  }

  async function acceptBid(actor, bidId, { address, phone }) {
    need(actor, 'buyer');
    const b = await db.get('bids', bidId);
    if (!b || b.status !== 'active') fail(404, 'Bid not found.');
    const r = await db.get('requests', b.requestId);
    if (!r || r.buyerId !== actor.id) fail(403, 'This is not your wish.');
    if (!['open', 'closed'].includes(requestStatus(r))) fail(400, 'This wish is no longer accepting offers.');
    address = str(address, 'Delivery address', { max: 300 });
    phone = str(phone, 'Phone number', { max: 30 });
    const order = await db.insert('orders', {
      buyerId: actor.id, sellerId: b.sellerId, status: 'pending', payment: 'Cash on Delivery', address, phone,
      note: `Custom wish: ${r.description}`.slice(0, 300), kind: 'wish', requestId: r.id,
      items: [{ productId: null, title: `✦ ${r.title}`, price: b.price, qty: 1, leadDays: b.days, image: r.images?.[0] || '', category: r.category, custom: null }],
      total: b.price, history: [{ status: 'pending', at: now() }], wip: [],
    });
    const bids = await db.find('bids', { requestId: r.id });
    for (const other of bids) if (other.status === 'active') await db.update('bids', other.id, { status: other.id === b.id ? 'won' : 'lost' });
    await db.update('requests', r.id, { status: 'awarded', acceptedBidId: b.id, orderId: order.id });
    return order;
  }

  async function cancelRequest(actor, id) {
    need(actor, 'buyer', 'admin');
    const r = await db.get('requests', id);
    if (!r) fail(404, 'Wish not found.');
    if (actor.role !== 'admin' && r.buyerId !== actor.id) fail(403, 'This is not your wish.');
    if (r.status === 'awarded') fail(400, 'An awarded wish cannot be cancelled. Cancel the order instead.');
    return db.update('requests', id, { status: 'cancelled' });
  }

  // admin
  async function adminOverview(actor) {
    need(actor, 'admin');
    const [users, products, orders, requests] = await Promise.all(['users', 'products', 'orders', 'requests'].map((c) => db.find(c)));
    return {
      users: users.map(publicUser).sort((a, b) => b.createdAt - a.createdAt),
      products: (await Promise.all(products.map((p) => decorateProduct(p)))).sort((a, b) => b.createdAt - a.createdAt),
      requests: (await Promise.all(requests.map((r) => decorateRequest(r)))).sort((a, b) => b.createdAt - a.createdAt),
      stats: { users: users.length, products: products.length, orders: orders.length, requests: requests.length, sales: orders.filter((o) => o.status !== 'cancelled').reduce((s, o) => s + o.total, 0) },
    };
  }

  async function removeUser(actor, id) {
    need(actor, 'admin');
    if (id === actor.id) fail(400, 'You cannot remove yourself.');
    const u = await db.get('users', id);
    if (!u) fail(404, 'User not found.');
    for (const p of await db.find('products', { sellerId: id })) await db.remove('products', p.id);
    for (const r of await db.find('requests', { buyerId: id })) if (r.status === 'open') await db.update('requests', r.id, { status: 'cancelled' });
    await db.remove('users', id);
    return { ok: true };
  }

  return {
    register, login, me, updateProfile, listSellers, getSeller,
    listProducts, getProduct, createProduct, updateProduct, deleteProduct,
    placeOrder, myOrders, getOrder, updateOrderStatus, addWip, removeWip, heartWip, addReview,
    listRequests, getRequest, createRequest, placeBid, withdrawBid, acceptBid, cancelRequest,
    adminOverview, removeUser,
  };
}
