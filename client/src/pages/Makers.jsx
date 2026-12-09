import { Link, useParams } from 'react-router-dom';
import { api } from '../api';
import { useLoad } from '../lib/useLoad';
import { useAuth } from '../lib/store';
import { Avatar, Empty, Loading, ProductCard, Stars } from '../components/ui';

export function Makers() {
  const { data, loading } = useLoad(() => api.sellers());
  return (
    <div className="container section">
      <div className="section-head center">
        <span className="eyebrow">the hands behind the magic</span>
        <h1 className="title">Meet the makers</h1>
      </div>
      {loading ? <Loading /> : (
        <div className="grid makers">
          {data.map((m) => (
            <Link to={`/maker/${m.id}`} key={m.id} className="card maker-card">
              <Avatar name={m.shopName} hue={m.hue} size={72} />
              <h3>{m.shopName}</h3>
              <div className="muted small">by {m.name}{m.location ? ` · ${m.location}` : ''}</div>
              <Stars value={m.rating} count={m.reviewCount} />
              <p className="clamp-3 muted">{m.story || 'This maker has not written their story yet.'}</p>
              <span className="chip chip-soft">{m.productCount} listing{m.productCount === 1 ? '' : 's'}</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export function Maker() {
  const { id } = useParams();
  const { user } = useAuth();
  const { data: m, loading, error } = useLoad(() => api.seller(id), [id]);
  if (loading) return <Loading />;
  if (error) return <div className="container section"><Empty icon="🍂" title="Maker not found">{error}</Empty></div>;
  return (
    <div className="container section">
      <div className="card maker-hero" style={{ '--h': m.hue }}>
        <Avatar name={m.shopName} hue={m.hue} size={96} />
        <div>
          <span className="eyebrow">maker story</span>
          <h1 className="title">{m.shopName}</h1>
          <div className="muted">by {m.name}{m.location ? ` · ${m.location}` : ''} · <Stars value={m.rating} count={m.reviewCount} /></div>
          <p className="story">{m.story || 'This maker is still writing their story.'}</p>
          {user?.id === m.id && <Link to="/dashboard/profile" className="btn btn-ghost btn-sm">Edit my story</Link>}
        </div>
      </div>
      <h2 className="title mt">Their creations</h2>
      {m.products.length === 0 ? <Empty icon="🧵" title="No listings yet">Check back soon, or ask them through the Wishing Well.</Empty> : (
        <div className="grid products">{m.products.map((p) => <ProductCard key={p.id} p={p} />)}</div>
      )}
    </div>
  );
}
