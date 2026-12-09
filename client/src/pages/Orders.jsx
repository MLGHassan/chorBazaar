import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth, useCart, useToast, useConfirm } from '../lib/store';
import { useLoad } from '../lib/useLoad';
import { ago, date, rs } from '../lib/format';
import { Empty, Field, Loading, StatusPill, Thumb } from '../components/ui';
import { CustomSummary, CustomSvg } from '../components/Customizer';

export function Cart() {
  const cart = useCart();
  const { user } = useAuth();
  const toast = useToast();
  const confirm = useConfirm();
  const nav = useNavigate();
  const [f, setF] = useState({ address: '', phone: '', note: '' });
  const [busy, setBusy] = useState(false);

  const checkout = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const orders = await api.placeOrder({ ...f, items: cart.items.map((i) => ({ productId: i.productId, qty: i.qty, custom: i.custom?.config })) });
      cart.clear();
      toast(orders.length > 1 ? `${orders.length} orders placed, one per maker ✨` : 'Order placed ✨');
      nav('/orders');
    } catch (err) { toast(err.message, 'err'); }
    finally { setBusy(false); }
  };

  if (!cart.items.length) {
    return <div className="container section"><Empty icon="🧺" title="Your basket is empty"><Link to="/shop" className="btn btn-primary">Find something lovely</Link></Empty></div>;
  }
  const shops = new Set(cart.items.map((i) => i.snapshot.shop)).size;

  return (
    <div className="container section">
      <h1 className="title">Your basket</h1>
      <div className="cart-layout">
        <div className="cart-items">
          {cart.items.map((i) => (
            <div key={i.key} className="card cart-item">
              <Link to={`/product/${i.productId}`} className="cart-thumb">{i.custom ? <CustomSvg template={i.custom.template} config={i.custom.config} /> : <Thumb image={i.snapshot.image} category={i.snapshot.category} seed={i.productId} />}</Link>
              <div className="grow">
                <Link to={`/product/${i.productId}`}><strong>{i.snapshot.title}</strong></Link>
                <div className="muted small">{i.snapshot.shop} · made in {i.snapshot.leadDays || 1} days{i.custom ? ' · ✦ your custom colours' : ''}</div>
                {i.custom && <CustomSummary custom={i.custom} size={0} />}
                <div className="row gap-sm mt-sm">
                  <div className="qty sm">
                    <button onClick={() => cart.setQty(i.key, i.qty - 1)} aria-label="Less">−</button><span>{i.qty}</span>
                    <button onClick={() => cart.setQty(i.key, i.qty + 1)} aria-label="More">+</button>
                  </div>
                  <button className="link small" onClick={() => cart.remove(i.key)}>Remove</button>
                </div>
              </div>
              <strong>{rs(i.qty * i.snapshot.price)}</strong>
            </div>
          ))}
        </div>

        <form className="card form checkout" onSubmit={checkout}>
          <h3>Checkout</h3>
          <div className="row between"><span>Total</span><strong className="price-big sm">{rs(cart.total)}</strong></div>
          <p className="muted small">💵 Pay with Cash on Delivery.{shops > 1 ? ` Your basket has items from ${shops} makers, so it will be split into ${shops} orders.` : ''}</p>
          {!user ? (
            <Link to="/login?next=/cart" className="btn btn-primary btn-block">Log in to checkout</Link>
          ) : user.role !== 'buyer' ? (
            <p className="note">Only buyer accounts can place orders.</p>
          ) : (
            <>
              <Field label="Delivery address"><textarea rows={3} value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} required /></Field>
              <Field label="Phone"><input value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} placeholder="03xx xxxxxxx" required /></Field>
              <Field label="Note for the maker (optional)"><input value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} placeholder="Gift wrap, name to add…" /></Field>
              <button className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Placing…' : 'Place order'}</button>
            </>
          )}
        </form>
      </div>
    </div>
  );
}

const STEPS = ['pending', 'shipped', 'delivered'];
export function OrderTimeline({ order }) {
  if (order.status === 'cancelled') return <div className="timeline cancelled">Order cancelled</div>;
  const idx = STEPS.indexOf(order.status);
  return (
    <div className="timeline">
      {STEPS.map((s, i) => {
        const h = order.history?.find((x) => x.status === s);
        return (
          <div key={s} className={`tl-step ${i <= idx ? 'done' : ''}`}>
            <span className="dot">{i <= idx ? '✦' : ''}</span>
            <span>{s === 'pending' ? 'Placed' : s === 'shipped' ? 'Shipped' : 'Delivered'}</span>
            {h && <small>{date(h.at)}</small>}
          </div>
        );
      })}
    </div>
  );
}

export function OrderCard({ o, children, viewer }) {
  return (
    <div className="card order">
      <div className="row between wrap">
        <div>
          <strong>Order #{o.id.slice(-6).toUpperCase()}</strong>{o.kind === 'wish' && <span className="chip chip-soft ml">🪄 from a wish</span>}
          <div className="muted small">{date(o.createdAt)} · {viewer === 'seller' ? `for ${o.buyer?.name || 'a former customer'}` : <Link className="link" to={`/maker/${o.seller?.id}`}>{o.seller?.shopName || 'a former maker'}</Link>}</div>
        </div>
        <StatusPill status={o.status} />
      </div>
      <OrderTimeline order={o} />
      <div className="order-items">
        {o.items.map((it, i) => (
          <div key={i} className="order-item">
            <div className="order-thumb">{it.custom ? <CustomSvg template={it.custom.template} config={it.custom.config} /> : <Thumb image={it.image} category={it.category} seed={it.productId || o.id} />}</div>
            <div className="grow">
              {it.productId ? <Link to={`/product/${it.productId}`}>{it.title}</Link> : <span>{it.title}</span>}
              <div className="muted small">{it.qty} × {rs(it.price)} · made in {it.leadDays} days</div>
              {it.custom && <CustomSummary custom={it.custom} size={0} />}
            </div>
          </div>
        ))}
      </div>
      {o.wip?.length > 0 && (
        <Link to={`/orders/${o.id}`} className="wip-strip" aria-label="See progress photos">
          {o.wip.slice(-4).map((w) => <img key={w.id} src={w.image} alt="" />)}
          <span>📸 {o.wip.length} progress update{o.wip.length === 1 ? '' : 's'} · latest {ago(o.wip[o.wip.length - 1].at)}</span>
        </Link>
      )}
      {viewer === 'seller' && <div className="muted small ship-to">📦 {o.address} · ☎ {o.phone}{o.note ? <><br />📝 {o.note}</> : null}</div>}
      <div className="row between wrap order-foot">
        <span>Total <strong>{rs(o.total)}</strong> <small className="muted">· {o.payment}</small></span>
        <div className="row gap-sm wrap">{children}<Link className="btn btn-ghost btn-sm" to={`/orders/${o.id}`}>{viewer === 'seller' ? '📸 Progress & details' : 'Open order'}</Link></div>
      </div>
    </div>
  );
}

export function Orders() {
  const toast = useToast();
  const confirm = useConfirm();
  const { data, loading, reload } = useLoad(() => api.orders());
  const cancel = async (id) => {
    if (!await confirm('Cancel this order?')) return;
    try { await api.setOrderStatus(id, 'cancelled'); toast('Order cancelled'); reload(true); } catch (e) { toast(e.message, 'err'); }
  };
  return (
    <div className="container section narrow-page">
      <h1 className="title">My orders</h1>
      {loading ? <Loading /> : data.length === 0 ? (
        <Empty icon="📦" title="No orders yet"><Link to="/shop" className="btn btn-primary">Start shopping</Link></Empty>
      ) : (
        <div className="orders">
          {data.map((o) => (
            <OrderCard key={o.id} o={o} viewer="buyer">
              {o.status === 'pending' && <button className="btn btn-ghost btn-sm" onClick={() => cancel(o.id)}>Cancel</button>}
              {o.status === 'delivered' && o.items[0]?.productId && <Link className="btn btn-ghost btn-sm" to={`/product/${o.items[0].productId}`}>Leave a review</Link>}
            </OrderCard>
          ))}
        </div>
      )}
    </div>
  );
}
