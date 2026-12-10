import { Link } from 'react-router-dom';
import { api, CATEGORIES } from '../api';
import { useLoad } from '../lib/useLoad';
import { rs } from '../lib/format';
import { Avatar, Countdown, Loading, ProductArt, ProductCard, Stars } from '../components/ui';

const CAT_ICON = { Crochet: '🧶', Jewelry: '💎', Decor: '🍄', Candles: '🕯️', Art: '🎨', Clothing: '🧥', Other: '✨' };

export default function Home() {
  const { data } = useLoad(async () => {
    const [products, wishes, makers] = await Promise.all([api.products({ sort: 'new' }), api.requests({ status: 'open' }), api.sellers()]);
    return { products: products.slice(0, 8), wishes: wishes.slice(0, 3), makers: makers.slice(0, 4) };
  });

  return (
    <>
      <section className="hero">
        <div className="container hero-inner">
          <div className="hero-copy">
            <span className="eyebrow">Handmade in Pakistan</span>
            <h1>Little things, made by hand, <em>wished</em> into being.</h1>
            <p className="lead">Shop crochet, jewellery, candles and tiny treasures from independent makers. Can't find it? Drop a wish in the well and let makers bid to create it just for you.</p>
            <div className="row gap">
              <Link to="/shop" className="btn btn-primary">Browse the market</Link>
              <Link to="/wishes/new" className="btn btn-ghost">🪄 Make a wish</Link>
            </div>
          </div>
          <div className="hero-art">
            {(data?.products.filter((p) => p.images?.[0]).slice(0, 3) || []).map((p, i) => (
              <Link key={p.id} to={`/product/${p.id}`} className={`float-card f${i + 1}`}>
                <img src={p.images[0]} alt={p.title} />
                <span>{p.title}</span>
              </Link>
            ))}
            {!data && <div className="float-card f1"><ProductArt category="Crochet" seed="hero1" /></div>}
          </div>
        </div>
      </section>

      <section className="container section">
        <div className="cat-row">
          {CATEGORIES.map((c) => (
            <Link key={c} to={`/shop?category=${c}`} className="cat-chip"><span>{CAT_ICON[c]}</span>{c}</Link>
          ))}
        </div>
      </section>

      <section className="container section">
        <div className="section-head">
          <h2 className="title">Fresh from the workshop</h2>
          <Link to="/shop" className="link">See everything →</Link>
        </div>
        {!data ? <Loading /> : <div className="grid products">{data.products.map((p) => <ProductCard key={p.id} p={p} />)}</div>}
      </section>

      <section className="section well-band">
        <div className="container">
          <div className="section-head center">
            <span className="eyebrow">the wishing well</span>
            <h2 className="title">Can't find it? Wish for it.</h2>
            <p className="muted narrow">Describe what you dream of, set a budget and a bidding window. Makers send offers, and you choose the one that feels right.</p>
          </div>
          <div className="steps">
            <div className="step"><b>1</b><h3>Make a wish</h3><p>Tell makers what you want, your budget and when you need it.</p></div>
            <div className="step"><b>2</b><h3>Makers bid</h3><p>Makers offer a price, how many days they need and a little note.</p></div>
            <div className="step"><b>3</b><h3>Pick your maker</h3><p>Choose any offer. It becomes a Cash on Delivery order.</p></div>
          </div>
          {data?.wishes.length > 0 && (
            <div className="grid wishes">
              {data.wishes.map((w) => (
                <Link to={`/wishes/${w.id}`} key={w.id} className="card wish-card">
                  <div className="row between"><span className="chip">{w.category}</span><Countdown to={w.closesAt} /></div>
                  <h3>{w.title}</h3>
                  <p className="muted clamp-2">{w.description}</p>
                  <div className="row between wish-meta">
                    <span>Budget <strong>{rs(w.budget)}</strong></span>
                    <span>{w.bidCount} offer{w.bidCount === 1 ? '' : 's'}{w.lowestBid ? ` · from ${rs(w.lowestBid)}` : ''}</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
          <div className="center mt"><Link to="/wishes" className="btn btn-ghost">Peek into the well</Link></div>
        </div>
      </section>

      <section className="container section">
        <div className="section-head">
          <h2 className="title">Meet the makers</h2>
          <Link to="/makers" className="link">All makers →</Link>
        </div>
        <div className="grid makers">
          {data?.makers.map((m) => (
            <Link to={`/maker/${m.id}`} key={m.id} className="card maker-card">
              <Avatar name={m.shopName} hue={m.hue} size={64} />
              <h3>{m.shopName}</h3>
              <div className="muted small">by {m.name}{m.location ? ` · ${m.location}` : ''}</div>
              {m.reviewCount > 0 && <Stars value={m.rating} count={m.reviewCount} />}
              <p className="clamp-3 muted">{m.story}</p>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
