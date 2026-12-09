import { useEffect, useState } from 'react';
import { Link, NavLink, Route, Routes, useNavigate, useParams } from 'react-router-dom';
import { api, CATEGORIES } from '../api';
import { useAuth, useToast, useConfirm } from '../lib/store';
import { useLoad } from '../lib/useLoad';
import { ago, rs } from '../lib/format';
import { Avatar, Countdown, Empty, Field, ImagePicker, Loading, StatusPill, Thumb } from '../components/ui';
import { OrderCard } from './Orders';
import { CustomizerSettings } from '../components/Customizer';

export default function Dashboard() {
  const { user } = useAuth();
  return (
    <div className="container section">
      <div className="dash-head">
        <Avatar name={user.shopName} hue={user.hue} size={56} />
        <div><span className="eyebrow">my studio</span><h1 className="title">{user.shopName}</h1></div>
        <Link to="/dashboard/new" className="btn btn-primary ml-auto">＋ New listing</Link>
      </div>
      <nav className="tabs dash-tabs">
        <NavLink end to="/dashboard">Overview</NavLink>
        <NavLink to="/dashboard/listings">Listings</NavLink>
        <NavLink to="/dashboard/orders">Orders</NavLink>
        <NavLink to="/dashboard/bids">My offers</NavLink>
        <NavLink to="/dashboard/profile">Shop profile</NavLink>
      </nav>
      <Routes>
        <Route index element={<Overview />} />
        <Route path="listings" element={<Listings />} />
        <Route path="new" element={<ProductForm />} />
        <Route path="edit/:id" element={<ProductForm />} />
        <Route path="orders" element={<SellerOrders />} />
        <Route path="bids" element={<MyBids />} />
        <Route path="profile" element={<Profile />} />
      </Routes>
    </div>
  );
}

function Overview() {
  const { user } = useAuth();
  const { data, loading } = useLoad(async () => {
    const [products, orders, myWishes, open] = await Promise.all([
      api.products({ sellerId: user.id }), api.orders(), api.requests({ mine: '1' }), api.requests({ status: 'open' }),
    ]);
    return { products, orders, myWishes, open };
  }, [user.id]);
  if (loading) return <Loading />;
  const { products, orders, myWishes, open } = data;
  const earned = orders.filter((o) => o.status === 'delivered').reduce((s, o) => s + o.total, 0);
  const pending = orders.filter((o) => o.status === 'pending');
  const unbid = open.filter((w) => !myWishes.some((m) => m.id === w.id));
  return (
    <>
      <div className="stats">
        <div className="card stat"><small>Listings</small><strong>{products.length}</strong></div>
        <div className="card stat"><small>To prepare</small><strong>{pending.length}</strong></div>
        <div className="card stat"><small>Earned (delivered)</small><strong>{rs(earned)}</strong></div>
        <div className="card stat"><small>Active offers</small><strong>{myWishes.filter((w) => w.status !== 'awarded').length}</strong></div>
      </div>
      <div className="grid-2 mt">
        <div>
          <div className="section-head"><h2 className="title-sm">Orders to prepare</h2><Link to="/dashboard/orders" className="link small">All orders →</Link></div>
          {pending.length === 0 ? <p className="muted">All caught up ✨</p> : pending.slice(0, 3).map((o) => (
            <Link key={o.id} to="/dashboard/orders" className="card mini-row">
              <strong>#{o.id.slice(-6).toUpperCase()}</strong><span className="grow muted">{o.items.map((i) => i.title).join(', ')}</span><span>{rs(o.total)}</span>
            </Link>
          ))}
        </div>
        <div>
          <div className="section-head"><h2 className="title-sm">Wishes you could grant</h2><Link to="/wishes" className="link small">The well →</Link></div>
          {unbid.length === 0 ? <p className="muted">No new wishes right now.</p> : unbid.slice(0, 4).map((w) => (
            <Link key={w.id} to={`/wishes/${w.id}`} className="card mini-row">
              <span className="chip">{w.category}</span><span className="grow">{w.title}</span><span className="muted small">{rs(w.budget)}</span><Countdown to={w.closesAt} />
            </Link>
          ))}
        </div>
      </div>
    </>
  );
}

function Listings() {
  const { user } = useAuth();
  const toast = useToast();
  const confirm = useConfirm();
  const { data, loading, reload } = useLoad(() => api.products({ sellerId: user.id }), [user.id]);
  const del = async (p) => {
    if (!await confirm(`Delete "${p.title}"? This cannot be undone.`)) return;
    try { await api.deleteProduct(p.id); toast('Listing deleted'); reload(true); } catch (e) { toast(e.message, 'err'); }
  };
  if (loading) return <Loading />;
  if (!data.length) return <Empty icon="🧵" title="No listings yet"><Link to="/dashboard/new" className="btn btn-primary">Add your first creation</Link></Empty>;
  return (
    <div className="listing-table">
      {data.map((p) => (
        <div key={p.id} className="card listing-row">
          <div className="listing-thumb"><Thumb image={p.images?.[0]} category={p.category} seed={p.id} /></div>
          <div className="grow"><Link to={`/product/${p.id}`}><strong>{p.title}</strong></Link><div className="muted small">{p.category} · made in {p.leadDays} days</div></div>
          <span>{rs(p.price)}</span>
          <span className={`chip ${p.stock === 0 ? 'chip-warn' : 'chip-soft'}`}>{p.stock} in stock</span>
          <div className="row gap-sm">
            <Link to={`/dashboard/edit/${p.id}`} className="btn btn-ghost btn-sm">Edit</Link>
            <button className="btn btn-danger btn-sm" onClick={() => del(p)}>Delete</button>
          </div>
        </div>
      ))}
    </div>
  );
}

function ProductForm() {
  const { id } = useParams();
  const nav = useNavigate();
  const toast = useToast();
  const confirm = useConfirm();
  const [f, setF] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!id) { setF({ title: '', description: '', price: '', stock: 1, leadDays: 3, category: 'Crochet', images: [], customizer: null }); return; }
    api.product(id).then((p) => setF({ title: p.title, description: p.description, price: p.price, stock: p.stock, leadDays: p.leadDays, category: p.category, images: p.images || [], customizer: p.customizer || null }))
      .catch((e) => { toast(e.message, 'err'); nav('/dashboard/listings'); });
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!f) return <Loading />;
  const up = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    const body = { ...f, price: Number(f.price), stock: Number(f.stock), leadDays: Number(f.leadDays), customizer: f.customizer?.enabled ? { ...f.customizer, extraCost: Number(f.customizer.extraCost) || 0 } : null };
    try {
      const p = id ? await api.updateProduct(id, body) : await api.createProduct(body);
      toast(id ? 'Listing updated' : 'Your creation is live ✨');
      nav(`/product/${p.id}`);
    } catch (err) { toast(err.message, 'err'); setBusy(false); }
  };
  return (
    <form className="card form product-form" onSubmit={submit}>
      <h2 className="title-sm">{id ? 'Edit listing' : 'New listing'}</h2>
      <Field group label="Photos" hint="Up to 4. The first one is the cover. Without photos we'll show a pastel illustration.">
        <ImagePicker images={f.images} onChange={(images) => setF({ ...f, images })} onError={(m) => toast(m, 'err')} />
      </Field>
      <Field label="Title"><input value={f.title} onChange={up('title')} required maxLength={80} /></Field>
      <Field label="Description"><textarea rows={5} value={f.description} onChange={up('description')} required /></Field>
      <div className="grid-4">
        <Field label="Category"><select value={f.category} onChange={up('category')}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></Field>
        <Field label="Price (Rs)"><input type="number" min="1" value={f.price} onChange={up('price')} required /></Field>
        <Field label="Stock"><input type="number" min="0" value={f.stock} onChange={up('stock')} required /></Field>
        <Field label="Made in (days)" hint="Time to make it"><input type="number" min="0" max="120" value={f.leadDays} onChange={up('leadDays')} required /></Field>
      </div>
      <Field group label="Custom colours (optional)" hint="Buyers will see a live preview and can tap swatches onto it. Their choices come through on the order.">
        <CustomizerSettings value={f.customizer} onChange={(customizer) => setF({ ...f, customizer })} />
      </Field>
      <div className="row gap-sm">
        <button className="btn btn-primary" disabled={busy}>{id ? 'Save changes' : 'Publish listing'}</button>
        <Link to="/dashboard/listings" className="btn btn-ghost">Cancel</Link>
      </div>
    </form>
  );
}

const NEXT = { pending: [['shipped', 'Mark as shipped'], ['cancelled', 'Cancel']], shipped: [['delivered', 'Mark as delivered']] };
function SellerOrders() {
  const toast = useToast();
  const confirm = useConfirm();
  const [filter, setFilter] = useState('');
  const { data, loading, reload } = useLoad(() => api.orders());
  const move = async (o, s) => {
    if (s === 'cancelled' && !await confirm('Cancel this order? The buyer will see it as cancelled.')) return;
    try { await api.setOrderStatus(o.id, s); toast(`Order marked ${s}`); reload(true); } catch (e) { toast(e.message, 'err'); }
  };
  if (loading) return <Loading />;
  const list = filter ? data.filter((o) => o.status === filter) : data;
  return (
    <>
      <div className="tabs small-tabs">
        {[['', 'All'], ['pending', 'Pending'], ['shipped', 'Shipped'], ['delivered', 'Delivered'], ['cancelled', 'Cancelled']].map(([v, l]) => (
          <button key={l} className={filter === v ? 'active' : ''} onClick={() => setFilter(v)}>{l} ({v ? data.filter((o) => o.status === v).length : data.length})</button>
        ))}
      </div>
      {list.length === 0 ? <Empty icon="📦" title="No orders here" /> : (
        <div className="orders">
          {list.map((o) => (
            <OrderCard key={o.id} o={o} viewer="seller">
              {(NEXT[o.status] || []).map(([s, l]) => <button key={s} className={`btn btn-sm ${s === 'cancelled' ? 'btn-ghost' : 'btn-primary'}`} onClick={() => move(o, s)}>{l}</button>)}
            </OrderCard>
          ))}
        </div>
      )}
    </>
  );
}

function MyBids() {
  const { data, loading } = useLoad(() => api.requests({ mine: '1' }));
  if (loading) return <Loading />;
  if (!data.length) return <Empty icon="🪄" title="No offers yet"><Link to="/wishes" className="btn btn-primary">Browse the Wishing Well</Link></Empty>;
  return (
    <div className="grid wishes">
      {data.map((w) => (
        <Link key={w.id} to={`/wishes/${w.id}`} className="card wish-card">
          <div className="row between"><span className="chip">{w.category}</span>{w.status === 'open' ? <Countdown to={w.closesAt} /> : <StatusPill status={w.status} />}</div>
          <h3>{w.title}</h3>
          <div className="wish-stats">
            <div><small>Your offer</small><strong>{rs(w.myBid?.price)}</strong></div>
            <div><small>Lowest</small><strong>{rs(w.lowestBid)}</strong></div>
            <div><small>Offers</small><strong>{w.bidCount}</strong></div>
          </div>
          <div className="row between"><StatusPill status={w.myBid?.status || 'active'} /><small className="muted">{ago(w.myBid?.createdAt || w.createdAt)}</small></div>
        </Link>
      ))}
    </div>
  );
}

function Profile() {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const confirm = useConfirm();
  const [f, setF] = useState({ name: user.name, shopName: user.shopName, location: user.location, story: user.story, hue: user.hue });
  const [busy, setBusy] = useState(false);
  const up = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try { setUser(await api.updateProfile({ ...f, hue: Number(f.hue) })); toast('Shop profile saved'); }
    catch (err) { toast(err.message, 'err'); }
    finally { setBusy(false); }
  };
  return (
    <form className="card form product-form" onSubmit={save}>
      <div className="row gap"><Avatar name={f.shopName || '?'} hue={Number(f.hue)} size={72} /><div><h2 className="title-sm">Shop profile</h2><p className="muted small">This is what buyers see on your maker page.</p></div></div>
      <div className="grid-2">
        <Field label="Shop name"><input value={f.shopName} onChange={up('shopName')} required /></Field>
        <Field label="Your name"><input value={f.name} onChange={up('name')} required /></Field>
        <Field label="City"><input value={f.location} onChange={up('location')} placeholder="Karachi" /></Field>
        <Field label="Shop colour"><input type="range" min="0" max="360" value={f.hue} onChange={up('hue')} className="hue-range" /></Field>
      </div>
      <Field label="Maker story" hint="Tell buyers who you are, how you started and what you love making.">
        <textarea rows={6} value={f.story} onChange={up('story')} />
      </Field>
      <button className="btn btn-primary" disabled={busy}>Save profile</button>
    </form>
  );
}
