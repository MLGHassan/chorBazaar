import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, WIP_STAGES } from '../api';
import { useAuth, useConfirm, useToast } from '../lib/store';
import { useLoad } from '../lib/useLoad';
import { ago, rs } from '../lib/format';
import { Avatar, Empty, Field, ImagePicker, Loading, StatusPill, Thumb } from '../components/ui';
import { CustomSummary } from '../components/Customizer';

const STATUS_TEXT = {
  pending: ['🧺', 'Order placed', 'The maker has your order and will start soon.'],
  shipped: ['🚚', 'On its way', 'Packed and handed to the courier. Keep cash ready for delivery.'],
  delivered: ['🎁', 'Delivered', 'It has arrived. We hope it feels like magic!'],
  cancelled: ['☁️', 'Cancelled', 'This order was cancelled.'],
};
const NEXT_TEXT = { pending: 'Shipping comes next', shipped: 'Delivery comes next' };
const SELLER_NEXT = { pending: [['shipped', 'Mark as shipped']], shipped: [['delivered', 'Mark as delivered']] };

export default function OrderDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const confirm = useConfirm();
  const { data: o, loading, error, reload } = useLoad(() => api.order(id), [id]);
  const [post, setPost] = useState({ images: [], stage: WIP_STAGES[1], caption: '' });
  const [busy, setBusy] = useState(false);
  const [zoom, setZoom] = useState(null);

  if (loading) return <Loading />;
  if (error) return <div className="container section"><Empty icon="📦" title="Order not found">{error}</Empty></div>;

  const isSeller = user.role === 'seller' && o.sellerId === user.id;
  const isBuyer = user.role === 'buyer' && o.buyerId === user.id;
  const run = async (fn, ok) => {
    setBusy(true);
    try { await fn(); toast(ok); await reload(true); return true; } catch (e) { toast(e.message, 'err'); return false; } finally { setBusy(false); }
  };
  const submitWip = async (e) => {
    e.preventDefault();
    if (!post.images.length) { toast('Add a progress photo first', 'err'); return; }
    const ok = await run(() => api.addWip(o.id, { image: post.images[0], stage: post.stage, caption: post.caption }), 'Progress shared with your buyer ✨');
    if (ok) setPost({ images: [], stage: post.stage, caption: '' });
  };

  const events = [
    ...(o.history || []).map((h) => ({ kind: 'status', at: h.at, status: h.status, key: `s${h.status}${h.at}` })),
    ...(o.wip || []).map((w) => ({ kind: 'wip', at: w.at, w, key: w.id })),
  ].sort((a, b) => a.at - b.at);
  const photos = (o.wip || []).length;

  return (
    <div className="container section order-page">
      <Link to={isSeller ? '/dashboard/orders' : '/orders'} className="link small">← Back to {isSeller ? 'studio orders' : 'my orders'}</Link>

      <div className="order-page-grid">
        <aside className="card order-summary">
          <div className="row between wrap">
            <div><span className="eyebrow">order</span><h1 className="title-sm">#{o.id.slice(-6).toUpperCase()}</h1></div>
            <StatusPill status={o.status} />
          </div>
          <div className="row gap-sm">
            {isSeller
              ? <><Avatar name={o.buyer?.name || '?'} hue={200} size={36} /><span>for <strong>{o.buyer?.name || 'a former customer'}</strong></span></>
              : <><Avatar name={o.seller?.shopName || '?'} hue={o.seller?.hue} size={36} /><span>made by <Link className="link" to={`/maker/${o.seller?.id}`}>{o.seller?.shopName}</Link></span></>}
          </div>
          <div className="order-items">
            {o.items.map((it, i) => (
              <div key={i} className="detail-item">
                <div className="row gap-sm">
                  {!it.custom && <div className="order-thumb"><Thumb image={it.image} category={it.category} seed={it.productId || o.id} /></div>}
                  <div className="grow">
                    {it.productId ? <Link to={`/product/${it.productId}`}><strong>{it.title}</strong></Link> : <strong>{it.title}</strong>}
                    <div className="muted small">{it.qty} × {rs(it.price)} · made in about {it.leadDays} days</div>
                  </div>
                </div>
                {it.custom && <CustomSummary custom={it.custom} size={110} />}
              </div>
            ))}
          </div>
          <div className="row between total-row"><span>Total · {o.payment}</span><strong className="price">{rs(o.total)}</strong></div>
          {isSeller && <div className="muted small ship-to">📦 {o.address} · ☎ {o.phone}{o.note ? <><br />📝 {o.note}</> : null}</div>}
          {!isSeller && o.note && <div className="muted small ship-to">📝 {o.note}</div>}
          <div className="row gap-sm wrap">
            {isSeller && (SELLER_NEXT[o.status] || []).map(([s, l]) => <button key={s} className="btn btn-primary btn-sm" disabled={busy} onClick={() => run(() => api.setOrderStatus(o.id, s), `Order marked ${s}`)}>{l}</button>)}
            {(isSeller || isBuyer) && o.status === 'pending' && (
              <button className="btn btn-ghost btn-sm" disabled={busy} onClick={async () => (await confirm('Cancel this order?')) && run(() => api.setOrderStatus(o.id, 'cancelled'), 'Order cancelled')}>Cancel order</button>
            )}
            {isBuyer && o.status === 'delivered' && o.items[0]?.productId && <Link className="btn btn-ghost btn-sm" to={`/product/${o.items[0].productId}`}>Leave a review</Link>}
          </div>
        </aside>

        <section className="wip-section">
          <div className="section-head">
            <div>
              <span className="eyebrow">work in progress</span>
              <h2 className="title">{isSeller ? 'Share the making' : 'Watch it being made'}</h2>
              <p className="muted">{photos ? `${photos} progress photo${photos === 1 ? '' : 's'} from the maker's table.` : isSeller ? 'Post photos as you make it. Your buyer sees them here.' : 'Your maker will post photos here as your piece comes to life.'}</p>
            </div>
          </div>

          {isSeller && ['pending', 'shipped'].includes(o.status) && (
            <form className="card form wip-form" onSubmit={submitWip}>
              <h3>Post a progress update</h3>
              <div className="wip-form-grid">
                <Field group label="Photo"><ImagePicker images={post.images} max={1} onChange={(images) => setPost({ ...post, images })} onError={(m) => toast(m, 'err')} /></Field>
                <div className="grow">
                  <Field group label="Stage">
                    <div className="stage-chips">
                      {WIP_STAGES.map((s) => <button type="button" key={s} className={post.stage === s ? 'on' : ''} onClick={() => setPost({ ...post, stage: s })}>{s}</button>)}
                    </div>
                  </Field>
                  <Field label="Caption"><textarea rows={2} maxLength={300} value={post.caption} onChange={(e) => setPost({ ...post, caption: e.target.value })} placeholder="Ears are done! Starting on the bow next." required /></Field>
                </div>
              </div>
              <button className="btn btn-primary" disabled={busy}>📸 Share update</button>
            </form>
          )}

          <ol className="wip-timeline">
            {events.map((ev) => ev.kind === 'status' ? (
              <li key={ev.key} className={`tl-event status-${ev.status}`}>
                <span className="tl-node">{STATUS_TEXT[ev.status]?.[0]}</span>
                <div className="tl-body">
                  <strong>{STATUS_TEXT[ev.status]?.[1]}</strong> <small className="muted">· {ago(ev.at)}</small>
                  <div className="muted small">{STATUS_TEXT[ev.status]?.[2]}</div>
                </div>
              </li>
            ) : (
              <li key={ev.key} className="tl-event tl-wip">
                <span className="tl-node">📸</span>
                <div className="card tl-photo">
                  <button className="tl-img" onClick={() => setZoom(ev.w)} aria-label="Enlarge photo"><img src={ev.w.image} alt={ev.w.caption} /></button>
                  <div className="tl-photo-body">
                    <div className="row between wrap gap-sm">{ev.w.stage ? <span className="chip">{ev.w.stage}</span> : <span />}<small className="muted">{ago(ev.at)}</small></div>
                    <p>{ev.w.caption}</p>
                    <div className="row gap-sm">
                      {isBuyer && <button className={`heart ${ev.w.hearted ? 'on' : ''}`} aria-pressed={ev.w.hearted} onClick={() => run(() => api.heartWip(o.id, ev.w.id), ev.w.hearted ? 'Heart removed' : 'Your maker will see your heart ♥')}>{ev.w.hearted ? '♥ Loved' : '♡ Love it'}</button>}
                      {isSeller && ev.w.hearted && <span className="heart on">♥ Your buyer loved this</span>}
                      {isSeller && <button className="link small" onClick={async () => (await confirm('Remove this progress photo?')) && run(() => api.removeWip(o.id, ev.w.id), 'Update removed')}>Remove</button>}
                    </div>
                  </div>
                </div>
              </li>
            ))}
            {NEXT_TEXT[o.status] && (
              <li className="tl-event tl-next"><span className="tl-node">✦</span><div className="tl-body muted">{NEXT_TEXT[o.status]}…</div></li>
            )}
          </ol>
        </section>
      </div>

      {zoom && (
        <div className="modal-back" onClick={() => setZoom(null)}>
          <figure className="lightbox" onClick={(e) => e.stopPropagation()}>
            <img src={zoom.image} alt={zoom.caption} />
            <figcaption>{zoom.stage && <span className="chip">{zoom.stage}</span>} {zoom.caption}</figcaption>
            <button className="btn btn-ghost btn-sm" onClick={() => setZoom(null)}>Close</button>
          </figure>
        </div>
      )}
    </div>
  );
}
