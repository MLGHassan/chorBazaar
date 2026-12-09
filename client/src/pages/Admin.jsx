import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useAuth, useToast, useConfirm } from '../lib/store';
import { useLoad } from '../lib/useLoad';
import { ago, rs } from '../lib/format';
import { Avatar, Loading, StatusPill, Thumb } from '../components/ui';

export default function Admin() {
  const { user } = useAuth();
  const toast = useToast();
  const confirm = useConfirm();
  const [tab, setTab] = useState('users');
  const [q, setQ] = useState('');
  const { data, loading, reload } = useLoad(() => api.adminOverview());

  const run = async (msg, fn, ok) => {
    if (!await confirm(msg)) return;
    try { await fn(); toast(ok); reload(true); } catch (e) { toast(e.message, 'err'); }
  };
  if (loading) return <Loading />;
  const term = q.toLowerCase();
  const users = data.users.filter((u) => `${u.name} ${u.email} ${u.shopName}`.toLowerCase().includes(term));
  const products = data.products.filter((p) => `${p.title} ${p.seller?.shopName}`.toLowerCase().includes(term));
  const wishes = data.requests.filter((r) => `${r.title} ${r.buyer?.name}`.toLowerCase().includes(term));

  return (
    <div className="container section">
      <span className="eyebrow">fairy godmother's desk</span>
      <h1 className="title">Moderation</h1>
      <div className="stats">
        <div className="card stat"><small>Users</small><strong>{data.stats.users}</strong></div>
        <div className="card stat"><small>Listings</small><strong>{data.stats.products}</strong></div>
        <div className="card stat"><small>Orders</small><strong>{data.stats.orders}</strong></div>
        <div className="card stat"><small>Wishes</small><strong>{data.stats.requests}</strong></div>
        <div className="card stat"><small>Sales</small><strong>{rs(data.stats.sales)}</strong></div>
      </div>
      <div className="toolbar">
        <div className="tabs">
          {[['users', 'Users'], ['products', 'Listings'], ['wishes', 'Wishes']].map(([v, l]) => <button key={v} className={tab === v ? 'active' : ''} onClick={() => setTab(v)}>{l}</button>)}
        </div>
        <input className="search-input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search…" aria-label="Search" />
      </div>

      {tab === 'users' && (
        <div className="listing-table">
          {users.map((u) => (
            <div key={u.id} className="card listing-row">
              <Avatar name={u.name} hue={u.hue} size={40} />
              <div className="grow"><strong>{u.name}</strong>{u.shopName && <span className="muted"> · {u.shopName}</span>}<div className="muted small">{u.email}</div></div>
              <span className={`pill pill-role-${u.role}`}>{u.role}</span>
              <small className="muted hide-sm">joined {ago(u.createdAt)}</small>
              {u.id !== user.id
                ? <button className="btn btn-danger btn-sm" onClick={() => run(`Remove ${u.name}? Their listings will be removed too.`, () => api.removeUser(u.id), 'User removed')}>Remove</button>
                : <span className="muted small">you</span>}
            </div>
          ))}
        </div>
      )}
      {tab === 'products' && (
        <div className="listing-table">
          {products.map((p) => (
            <div key={p.id} className="card listing-row">
              <div className="listing-thumb"><Thumb image={p.images?.[0]} category={p.category} seed={p.id} /></div>
              <div className="grow"><Link to={`/product/${p.id}`}><strong>{p.title}</strong></Link><div className="muted small">{p.seller?.shopName || 'removed maker'} · {p.category}</div></div>
              <span>{rs(p.price)}</span>
              <button className="btn btn-danger btn-sm" onClick={() => run(`Remove listing "${p.title}"?`, () => api.deleteProduct(p.id), 'Listing removed')}>Remove</button>
            </div>
          ))}
        </div>
      )}
      {tab === 'wishes' && (
        <div className="listing-table">
          {wishes.map((r) => (
            <div key={r.id} className="card listing-row">
              <div className="grow"><Link to={`/wishes/${r.id}`}><strong>{r.title}</strong></Link><div className="muted small">by {r.buyer?.name || 'removed user'} · {r.bidCount} offers · {rs(r.budget)}</div></div>
              <StatusPill status={r.status} />
              {['open', 'closed'].includes(r.status) && <button className="btn btn-danger btn-sm" onClick={() => run(`Cancel wish "${r.title}"?`, () => api.cancelRequest(r.id), 'Wish cancelled')}>Cancel</button>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
