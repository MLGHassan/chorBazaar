import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, customizer as C } from '../api';
import { Customizer } from '../components/Customizer';
import { useAuth, useCart, useToast } from '../lib/store';
import { useLoad } from '../lib/useLoad';
import { ago, rs } from '../lib/format';
import { Avatar, Empty, Loading, StarInput, Stars, Thumb } from '../components/ui';

export default function Product() {
  const { id } = useParams();
  const { user } = useAuth();
  const cart = useCart();
  const toast = useToast();
  const nav = useNavigate();
  const { data: p, error, loading, reload } = useLoad(() => api.product(id), [id]);
  const [img, setImg] = useState(0);
  const [qty, setQty] = useState(1);
  const [rating, setRating] = useState(5);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [design, setDesign] = useState(null);
  const designRef = useRef(null);
  useEffect(() => { if (p?.customizer?.enabled) setDesign(C.startingConfig(p.customizer)); }, [p?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (loading) return <Loading />;
  if (error) return <div className="container section"><Empty icon="🍂" title="Item not found">{error}</Empty></div>;

  const isBuyerish = !user || user.role === 'buyer';
  const addToCart = () => {
    cart.add(p, qty);
    toast(`Added ${p.title} to your basket`);
  };
  const submitReview = async (e) => {
    e.preventDefault();
    setBusy(true);
    try { await api.addReview(p.id, { rating, text }); setText(''); toast('Thank you for your review!'); reload(true); }
    catch (err) { toast(err.message, 'err'); }
    finally { setBusy(false); }
  };

  return (
    <div className="container section">
      <Link to="/shop" className="link small">← Back to the market</Link>
      <div className="product-layout">
        <div className="gallery">
          <div className="gallery-main card"><Thumb image={p.images?.[img]} category={p.category} seed={p.id} /></div>
          {p.images?.length > 1 && (
            <div className="gallery-thumbs">
              {p.images.map((src, i) => <button key={i} className={i === img ? 'active' : ''} onClick={() => setImg(i)}><img src={src} alt="" /></button>)}
            </div>
          )}
        </div>

        <div className="product-info">
          <span className="chip">{p.category}</span>
          <h1 className="title">{p.title}</h1>
          <Stars value={p.rating} count={p.reviewCount} />
          <div className="price-big">{rs(p.price)}</div>
          <div className="info-chips">
            <span className="chip chip-soft">✦ Made in {p.leadDays || 1} day{p.leadDays === 1 ? '' : 's'}</span>
            <span className="chip chip-soft">{p.stock > 0 ? `${p.stock} available` : 'Sold out'}</span>
            <span className="chip chip-soft">💵 Cash on Delivery</span>
          </div>
          <p className="desc">{p.description}</p>

          {isBuyerish && (
            p.stock > 0 ? (
              <div className="row gap buy-row">
                <div className="qty">
                  <button onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Less">−</button>
                  <span>{qty}</span>
                  <button onClick={() => setQty((q) => Math.min(p.stock, q + 1))} aria-label="More">+</button>
                </div>
                <button className="btn btn-primary" onClick={addToCart}>Add to basket</button>
                <button className="btn btn-ghost" onClick={() => { cart.add(p, qty); nav('/cart'); }}>Buy now</button>
              </div>
            ) : <p className="muted">This one is sold out. You can ask for one to be made.</p>
          )}
          {isBuyerish && p.customizer?.enabled && p.stock > 0 && (
            <button className="customize-cta" onClick={() => designRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>
              <span>🧶</span><span><strong>Pick your own colours</strong><small>Try yarn{C.templateById(p.customizer.template)?.kind === 'bead' ? ' colours and bead styles' : ' swatches'} on a live preview{p.customizer.extraCost ? ` · +${rs(p.customizer.extraCost)}` : ''}</small></span><span>→</span>
            </button>
          )}
          {isBuyerish && (
            <Link className="wish-hint" to={`/wishes/new?category=${p.category}&title=${encodeURIComponent(`Something like "${p.title}"`)}`}>
              🪄 Want it in different colours or sizes? <u>Make a custom wish</u>
            </Link>
          )}

          <Link to={`/maker/${p.seller.id}`} className="card maker-mini">
            <Avatar name={p.seller.shopName} hue={p.seller.hue} />
            <div><strong>{p.seller.shopName}</strong><div className="muted small">by {p.seller.name}{p.seller.location ? ` · ${p.seller.location}` : ''}</div></div>
            <span className="link small">Visit shop →</span>
          </Link>
        </div>
      </div>

      {p.customizer?.enabled && design && (
        <section className="section" ref={designRef} style={{ scrollMarginTop: 90 }}>
          <div className="card design-card">
            <div className="section-head">
              <div><span className="eyebrow">yarn palette customizer</span><h2 className="title">Design your own {C.templateById(p.customizer.template)?.name.toLowerCase()}</h2></div>
              <div className="design-price">
                <span className="muted small">Custom price</span>
                <strong className="price-big sm">{rs(p.price + (p.customizer.extraCost || 0))}</strong>
              </div>
            </div>
            <Customizer settings={p.customizer} value={design} onChange={setDesign} />
            {isBuyerish && p.stock > 0 && (
              <div className="row gap wrap design-actions">
                <span className="muted small grow">{p.seller.shopName} will make it in your colours. Made in about {p.leadDays || 1} days.</span>
                <button className="btn btn-primary" onClick={() => { cart.add(p, 1, { template: p.customizer.template, config: design }); toast('Your design is in the basket ✨'); }}>Add my design to basket</button>
              </div>
            )}
          </div>
        </section>
      )}

      <section className="section">
        <h2 className="title">Reviews</h2>
        {user?.role === 'buyer' && (
          <form className="card review-form" onSubmit={submitReview}>
            <div className="row between"><strong>Leave a review</strong><StarInput value={rating} onChange={setRating} /></div>
            <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="How did it feel to unwrap it?" rows={3} required />
            <div className="row between">
              <small className="muted">You can review items that have been delivered to you.</small>
              <button className="btn btn-primary btn-sm" disabled={busy}>Post review</button>
            </div>
          </form>
        )}
        {p.reviews.length === 0 ? <p className="muted">No reviews yet.</p> : (
          <div className="reviews">
            {p.reviews.map((r) => (
              <div key={r.id} className="card review">
                <div className="row between"><strong>{r.buyerName}</strong><Stars value={r.rating} /></div>
                <p>{r.text}</p>
                <small className="muted">{ago(r.createdAt)}</small>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
