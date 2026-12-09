import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { rs, timeLeft, fileToDataUrl } from '../lib/format';

const PASTELS = ['#FBD3E9', '#E3D7FF', '#CDEFE3', '#FFF1C9', '#D6E9FF', '#FFDCCB'];
const ACCENTS = ['#F2A6C6', '#B9A0EE', '#8ED4B8', '#F5CF73', '#9EC3F2', '#F5AD8D'];
const hash = (s = '') => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

// placeholder art for listings with no photo
export function ProductArt({ category = 'Other', seed = '', className = '' }) {
  const h = hash(seed + category);
  const a = PASTELS[h % 6], b = PASTELS[(h >>> 3) % 6 === h % 6 ? (h + 2) % 6 : (h >>> 3) % 6];
  const acc = ACCENTS[(h >>> 5) % 6], ink = '#6E5A93';
  const gid = `g${h}`;
  const motifs = {
    Crochet: (
      <g>
        <circle cx="100" cy="112" r="46" fill={acc} />
        <path d="M62 92 Q100 120 140 96 M58 112 Q100 140 146 114 M66 136 Q100 154 136 134 M84 68 Q108 110 96 156 M112 68 Q132 112 124 152" stroke="#fff" strokeOpacity=".7" strokeWidth="4" fill="none" strokeLinecap="round" />
        <path d="M140 138 Q170 150 160 176 Q150 190 176 192" stroke={acc} strokeWidth="4" fill="none" strokeLinecap="round" />
        <path d="M48 60 L150 166 M152 58 L62 170" stroke={ink} strokeOpacity=".55" strokeWidth="5" strokeLinecap="round" />
        <circle cx="48" cy="60" r="7" fill={ink} fillOpacity=".55" /><circle cx="152" cy="58" r="7" fill={ink} fillOpacity=".55" />
      </g>
    ),
    Jewelry: (
      <g>
        <path d="M60 60 Q100 120 140 60" stroke={ink} strokeOpacity=".45" strokeWidth="3" fill="none" />
        <polygon points="68,96 100,72 132,96 100,152" fill={acc} />
        <polygon points="68,96 100,72 132,96" fill="#fff" fillOpacity=".55" />
        <path d="M68 96 L132 96 M86 96 L100 152 L114 96 M86 96 L100 72 L114 96" stroke="#fff" strokeOpacity=".8" strokeWidth="2" fill="none" />
        {[0, 1, 2, 3, 4].map((i) => <circle key={i} cx={66 + i * 17} cy={64 + Math.abs(2 - i) * -4 + 14} r="5" fill="#fff" stroke={ink} strokeOpacity=".3" />)}
      </g>
    ),
    Decor: (
      <g>
        <path d="M86 112 Q84 150 80 166 L120 166 Q116 150 114 112 Z" fill="#FFF8EE" stroke={ink} strokeOpacity=".3" strokeWidth="2" />
        <path d="M44 116 Q52 56 100 52 Q148 56 156 116 Q100 128 44 116 Z" fill={acc} />
        <circle cx="76" cy="90" r="9" fill="#fff" fillOpacity=".85" /><circle cx="110" cy="74" r="7" fill="#fff" fillOpacity=".85" /><circle cx="132" cy="100" r="8" fill="#fff" fillOpacity=".85" />
        <path d="M40 172 Q70 160 100 170 Q130 180 162 168" stroke="#8ED4B8" strokeWidth="6" fill="none" strokeLinecap="round" />
      </g>
    ),
    Candles: (
      <g>
        <circle cx="100" cy="66" r="34" fill="#FFF6C8" opacity=".9" />
        <path d="M100 42 Q116 64 100 84 Q84 64 100 42 Z" fill="#F5CF73" />
        <path d="M100 58 Q107 70 100 80 Q93 70 100 58 Z" fill="#fff" />
        <line x1="100" y1="84" x2="100" y2="94" stroke={ink} strokeWidth="3" />
        <rect x="70" y="94" width="60" height="76" rx="12" fill={acc} />
        <path d="M70 108 Q78 118 84 106 Q92 122 100 106 Q110 120 116 106 Q124 116 130 106" stroke="#fff" strokeOpacity=".75" strokeWidth="4" fill="none" />
      </g>
    ),
    Art: (
      <g>
        <rect x="48" y="52" width="104" height="104" rx="8" fill="#fff" stroke={ink} strokeOpacity=".35" strokeWidth="6" />
        <circle cx="122" cy="84" r="13" fill="#F5CF73" />
        <path d="M54 150 L84 108 L104 132 L118 116 L146 150 Z" fill={acc} />
        <path d="M54 150 Q100 136 146 150 Z" fill="#8ED4B8" />
      </g>
    ),
    Clothing: (
      <g>
        <path d="M74 52 Q100 66 126 52 L162 74 L148 104 L134 98 L134 166 L66 166 L66 98 L52 104 L38 74 Z" fill={acc} />
        <path d="M74 52 Q100 76 126 52" stroke="#fff" strokeWidth="4" fill="none" />
        {[0, 1, 2].map((i) => <circle key={i} cx="100" cy={92 + i * 22} r="4" fill="#fff" />)}
        <path d="M66 140 L134 140" stroke="#fff" strokeOpacity=".6" strokeWidth="3" strokeDasharray="6 6" />
      </g>
    ),
    Other: <path d="M100 40 L114 90 L164 104 L114 118 L100 168 L86 118 L36 104 L86 90 Z" fill={acc} />,
  };
  return (
    <svg className={`product-art ${className}`} viewBox="0 0 200 200" role="img" aria-label={`${category} illustration`}>
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={a} /><stop offset="1" stopColor={b} /></linearGradient>
      </defs>
      <rect width="200" height="200" fill={`url(#${gid})`} />
      {motifs[category] || motifs.Other}
      <g fill="#fff">
        <path d="M30 34 l3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 8 -3z" opacity=".9" />
        <path d="M168 150 l2 6 6 2 -6 2 -2 6 -2 -6 -6 -2 6 -2z" opacity=".8" />
        <circle cx="160" cy="34" r="3" opacity=".8" /><circle cx="28" cy="164" r="2.5" opacity=".7" />
      </g>
    </svg>
  );
}

export const Thumb = ({ image, category, seed, className = '' }) =>
  image ? <img className={`product-img ${className}`} src={image} alt="" /> : <ProductArt category={category} seed={seed} className={className} />;

export function Stars({ value = 0, count, size = '' }) {
  const full = Math.round(value);
  return (
    <span className={`stars ${size}`} aria-label={`${value.toFixed(1)} out of 5`}>
      {[1, 2, 3, 4, 5].map((i) => <span key={i} className={i <= full ? 'on' : ''}>★</span>)}
      {count !== undefined && <small> {count ? `${value.toFixed(1)} (${count})` : 'No reviews yet'}</small>}
    </span>
  );
}

export function StarInput({ value, onChange }) {
  return (
    <div className="star-input" role="radiogroup" aria-label="Rating">
      {[1, 2, 3, 4, 5].map((i) => (
        <button type="button" key={i} className={i <= value ? 'on' : ''} onClick={() => onChange(i)} aria-label={`${i} star${i > 1 ? 's' : ''}`}>★</button>
      ))}
    </div>
  );
}

export function Avatar({ name = '?', hue = 280, size = 44 }) {
  const initials = name.split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  return (
    <span className="avatar" style={{ width: size, height: size, fontSize: size * 0.38, background: `linear-gradient(135deg, hsl(${hue} 80% 88%), hsl(${(hue + 50) % 360} 75% 84%))` }}>
      {initials}
    </span>
  );
}

export function ProductCard({ p }) {
  return (
    <Link to={`/product/${p.id}`} className="card product-card">
      <div className="product-card-media">
        <Thumb image={p.images?.[0]} category={p.category} seed={p.id} />
        {p.stock === 0 && <span className="ribbon">Sold out</span>}
        <span className="chip chip-soft lead">✦ made in {p.leadDays || 1} day{p.leadDays === 1 ? '' : 's'}</span>
      </div>
      <div className="product-card-body">
        <div className="muted small">{p.seller?.shopName}</div>
        <h3>{p.title}</h3>
        <div className="row between">
          <strong className="price">{rs(p.price)}</strong>
          {p.reviewCount > 0 && <Stars value={p.rating} />}
        </div>
      </div>
    </Link>
  );
}

export function Countdown({ to, onEnd }) {
  const [, tick] = useState(0);
  const ended = useRef(false);
  useEffect(() => { const t = setInterval(() => tick((x) => x + 1), 1000); return () => clearInterval(t); }, []);
  const left = timeLeft(to);
  useEffect(() => { if (!left && !ended.current) { ended.current = true; onEnd?.(); } }, [left, onEnd]);
  return <span className={`countdown ${left && to - Date.now() < 6 * 3600_000 ? 'soon' : ''}`}>{left ? `⏳ ${left}` : 'Bidding closed'}</span>;
}

const STATUS_LABEL = { pending: 'Pending', shipped: 'On its way', delivered: 'Delivered', cancelled: 'Cancelled', open: 'Open for bids', closed: 'Bidding closed', awarded: 'Awarded', active: 'Active', won: 'Won ✦', lost: 'Not chosen', withdrawn: 'Withdrawn' };
export const StatusPill = ({ status }) => <span className={`pill pill-${status}`}>{STATUS_LABEL[status] || status}</span>;

export const Loading = ({ label = 'Gathering fairy dust…' }) => (
  <div className="loading"><span className="spinner" aria-hidden>✦</span>{label}</div>
);

export const Empty = ({ icon = '🧚', title, children }) => (
  <div className="empty"><div className="empty-icon">{icon}</div><h3>{title}</h3>{children}</div>
);

export function ImagePicker({ images, onChange, max = 4, onError }) {
  const add = async (files) => {
    const room = max - images.length;
    const picked = [...files].slice(0, room);
    try {
      const urls = await Promise.all(picked.map((f) => fileToDataUrl(f)));
      onChange([...images, ...urls]);
    } catch (e) { onError?.(e.message); }
  };
  return (
    <div className="image-picker">
      {images.map((src, i) => (
        <div key={i} className="image-picker-item">
          <img src={src} alt="" />
          <button type="button" aria-label="Remove photo" onClick={() => onChange(images.filter((_, j) => j !== i))}>×</button>
        </div>
      ))}
      {images.length < max && (
        <label className="image-picker-add">
          <input type="file" accept="image/*" multiple onChange={(e) => { add(e.target.files); e.target.value = ''; }} />
          <span>＋</span><small>Add photo</small>
        </label>
      )}
    </div>
  );
}

// use group for fields with buttons inside, otherwise the label clicks the first button
export function Field({ label, hint, children, group = false }) {
  const Tag = group ? 'div' : 'label';
  return (
    <Tag className="field">
      <span className="field-label">{label}</span>
      {children}
      {hint && <span className="field-hint">{hint}</span>}
    </Tag>
  );
}

export const Sparkles = () => (
  <div className="sparkles" aria-hidden>
    {Array.from({ length: 18 }).map((_, i) => (
      <span key={i} style={{ left: `${(i * 53) % 100}%`, top: `${(i * 37) % 100}%`, animationDelay: `${(i % 7) * 0.9}s`, fontSize: `${8 + (i % 4) * 4}px` }}>✦</span>
    ))}
  </div>
);
