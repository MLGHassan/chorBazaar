import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api, CATEGORIES } from '../api';
import { useLoad } from '../lib/useLoad';
import { Empty, Loading, ProductCard } from '../components/ui';

export default function Shop() {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') || '', category = params.get('category') || '', min = params.get('min') || '', max = params.get('max') || '', sort = params.get('sort') || 'new';
  const [search, setSearch] = useState(q);
  useEffect(() => setSearch(q), [q]);

  const set = (k, v) => { const p = new URLSearchParams(params); v ? p.set(k, v) : p.delete(k); setParams(p, { replace: true }); };
  const { data, loading, error } = useLoad(() => api.products({ q, category, min, max, sort }), [q, category, min, max, sort]);

  return (
    <div className="container section">
      <div className="section-head">
        <div>
          <h1 className="title">The Market</h1>
          <p className="muted">{data ? `${data.length} handmade treasure${data.length === 1 ? '' : 's'}` : ' '}</p>
        </div>
        <form className="search" onSubmit={(e) => { e.preventDefault(); set('q', search.trim()); }}>
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search bunnies, pearls, candles…" aria-label="Search" />
          <button className="btn btn-primary btn-sm">Search</button>
        </form>
      </div>

      <div className="shop-layout">
        <aside className="card filters">
          <h3>Category</h3>
          <div className="filter-list">
            <button className={!category ? 'active' : ''} onClick={() => set('category', '')}>All</button>
            {CATEGORIES.map((c) => <button key={c} className={category === c ? 'active' : ''} onClick={() => set('category', c)}>{c}</button>)}
          </div>
          <h3>Price (Rs)</h3>
          <div className="row gap-sm">
            <input type="number" min="0" placeholder="Min" defaultValue={min} key={`min${min}`} onBlur={(e) => set('min', e.target.value)} aria-label="Minimum price" />
            <input type="number" min="0" placeholder="Max" defaultValue={max} key={`max${max}`} onBlur={(e) => set('max', e.target.value)} aria-label="Maximum price" />
          </div>
          <h3>Sort by</h3>
          <select value={sort} onChange={(e) => set('sort', e.target.value)} aria-label="Sort">
            <option value="new">Newest</option>
            <option value="price-asc">Price: low to high</option>
            <option value="price-desc">Price: high to low</option>
            <option value="rating">Best rated</option>
            <option value="fast">Fastest to make</option>
          </select>
          {(q || category || min || max) && <button className="btn btn-ghost btn-sm mt" onClick={() => setParams({})}>Clear filters</button>}
        </aside>

        <div>
          {loading ? <Loading /> : error ? <Empty icon="☁️" title="Couldn't load the market">{error}</Empty> : data.length === 0 ? (
            <Empty icon="🔮" title="Nothing here… yet">
              <p>No listing matches that. You can wish for it instead and let makers bid to create it.</p>
              <Link to="/wishes/new" className="btn btn-primary">🪄 Make a wish</Link>
            </Empty>
          ) : (
            <div className="grid products">{data.map((p) => <ProductCard key={p.id} p={p} />)}</div>
          )}
        </div>
      </div>
    </div>
  );
}
