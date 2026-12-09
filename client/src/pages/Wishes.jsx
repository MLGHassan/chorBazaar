import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api, CATEGORIES } from '../api';
import { useAuth, useToast, useConfirm } from '../lib/store';
import { useLoad } from '../lib/useLoad';
import { ago, rs } from '../lib/format';
import { Avatar, Countdown, Empty, Field, ImagePicker, Loading, StatusPill } from '../components/ui';

const STATUS_TABS = [['open', 'Open'], ['closed', 'Closed'], ['awarded', 'Awarded'], ['', 'All']];

export function Wishes() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const mine = params.get('mine') === '1';
  const status = params.get('status') ?? (mine ? '' : 'open');
  const category = params.get('category') || '';
  const set = (k, v) => { const p = new URLSearchParams(params); v !== null ? p.set(k, v) : p.delete(k); setParams(p, { replace: true }); };
  const { data, loading } = useLoad(() => api.requests({ status, category, mine: mine ? '1' : '' }), [status, category, mine, user?.id]);

  return (
    <div className="container section">
      <div className="well-header card">
        <div>
          <span className="eyebrow">the wishing well</span>
          <h1 className="title">Wishes waiting for a maker</h1>
          <p className="muted">Buyers describe something that isn't in the market. Makers bid with a price, how long it'll take and a note. The buyer chooses the offer they love.</p>
        </div>
        {(!user || user.role === 'buyer') && <Link to="/wishes/new" className="btn btn-primary">🪄 Make a wish</Link>}
      </div>

      <div className="toolbar">
        <div className="tabs">
          {STATUS_TABS.map(([v, l]) => <button key={l} className={status === v ? 'active' : ''} onClick={() => set('status', v)}>{l}</button>)}
        </div>
        <div className="row gap-sm">
          {user && user.role !== 'admin' && (
            <label className="toggle"><input type="checkbox" checked={mine} onChange={(e) => set('mine', e.target.checked ? '1' : null)} />{user.role === 'buyer' ? 'My wishes' : 'Wishes I bid on'}</label>
          )}
          <select value={category} onChange={(e) => set('category', e.target.value)} aria-label="Category">
            <option value="">All categories</option>
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>
      </div>

      {loading ? <Loading /> : data.length === 0 ? (
        <Empty icon="🌙" title="The well is quiet">{user?.role === 'seller' ? 'No wishes match right now. Check back soon!' : 'Be the first to make a wish.'}</Empty>
      ) : (
        <div className="grid wishes">
          {data.map((w) => (
            <Link to={`/wishes/${w.id}`} key={w.id} className="card wish-card">
              <div className="row between">
                <span className="chip">{w.category}</span>
                {w.status === 'open' ? <Countdown to={w.closesAt} /> : <StatusPill status={w.status} />}
              </div>
              <h3>{w.title}</h3>
              <p className="muted clamp-2">{w.description}</p>
              <div className="wish-stats">
                <div><small>Budget</small><strong>{rs(w.budget)}</strong></div>
                <div><small>Offers</small><strong>{w.bidCount}</strong></div>
                <div><small>Lowest</small><strong>{w.lowestBid ? rs(w.lowestBid) : '–'}</strong></div>
              </div>
              {w.myBid && <div className="my-bid">Your offer: {rs(w.myBid.price)} · {w.myBid.days} days</div>}
              <small className="muted">Wished by {w.buyer?.name} · {ago(w.createdAt)}</small>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

const DURATIONS = [[6, '6 hours'], [12, '12 hours'], [24, '1 day'], [72, '3 days'], [168, '7 days']];

export function WishNew() {
  const [params] = useSearchParams();
  const nav = useNavigate();
  const toast = useToast();
  const confirm = useConfirm();
  const [f, setF] = useState({ title: params.get('title') || '', description: '', category: params.get('category') || 'Crochet', budget: '', neededInDays: 14, durationHours: 72, images: [] });
  const [busy, setBusy] = useState(false);
  const up = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const w = await api.createRequest({ ...f, budget: Number(f.budget), neededInDays: Number(f.neededInDays), durationHours: Number(f.durationHours) });
      toast('Your wish is in the well ✨');
      nav(`/wishes/${w.id}`);
    } catch (err) { toast(err.message, 'err'); setBusy(false); }
  };

  return (
    <div className="container section narrow-page">
      <div className="center"><span className="eyebrow">toss a coin into the well</span><h1 className="title">Make a wish</h1>
        <p className="muted">Describe the piece you dream of. Makers will send you offers until the bidding window closes.</p></div>
      <form className="card form" onSubmit={submit}>
        <Field label="What do you wish for?"><input value={f.title} onChange={up('title')} placeholder="e.g. A crochet frog with a tiny crown" required maxLength={80} /></Field>
        <Field label="Describe it" hint="Colours, size, materials, who it's for. The more detail, the better the offers.">
          <textarea value={f.description} onChange={up('description')} rows={5} required maxLength={2000} />
        </Field>
        <div className="grid-2">
          <Field label="Category">
            <select value={f.category} onChange={up('category')}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
          </Field>
          <Field label="Your budget (Rs)" hint="Makers will see this."><input type="number" min="1" value={f.budget} onChange={up('budget')} required /></Field>
          <Field label="Needed within (days)"><input type="number" min="1" max="180" value={f.neededInDays} onChange={up('neededInDays')} required /></Field>
          <Field label="Bidding stays open for">
            <select value={f.durationHours} onChange={up('durationHours')}>{DURATIONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
          </Field>
        </div>
        <Field group label="Reference pictures (optional)">
          <ImagePicker images={f.images} max={3} onChange={(images) => setF({ ...f, images })} onError={(m) => toast(m, 'err')} />
        </Field>
        <button className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Tossing the coin…' : '🪄 Send my wish'}</button>
      </form>
    </div>
  );
}

export function WishDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const confirm = useConfirm();
  const nav = useNavigate();
  const { data: w, loading, error, reload } = useLoad(() => api.request(id), [id]);
  const [choosing, setChoosing] = useState(null);
  const [ship, setShip] = useState({ address: '', phone: '' });
  const [bid, setBid] = useState({ price: '', days: '', note: '' });
  const [busy, setBusy] = useState(false);

  // poll for new bids
  useEffect(() => {
    if (w?.status !== 'open') return undefined;
    const t = setInterval(() => reload(true), 10000);
    return () => clearInterval(t);
  }, [w?.status, reload]);

  const myBid = w?.bids?.find((b) => b.sellerId === user?.id && b.status === 'active');
  useEffect(() => { if (myBid) setBid({ price: myBid.price, days: myBid.days, note: myBid.note }); }, [myBid?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (loading) return <Loading />;
  if (error) return <div className="container section"><Empty icon="🌫️" title="Wish not found">{error}</Empty></div>;

  const isOwner = user?.id === w.buyerId;
  const canChoose = isOwner && ['open', 'closed'].includes(w.status);
  const act = async (fn, okMsg) => {
    setBusy(true);
    try { const r = await fn(); if (okMsg) toast(okMsg); await reload(true); return r; }
    catch (err) { toast(err.message, 'err'); return null; }
    finally { setBusy(false); }
  };

  const submitBid = (e) => {
    e.preventDefault();
    act(() => api.placeBid(w.id, { price: Number(bid.price), days: Number(bid.days), note: bid.note }), myBid ? 'Offer updated' : 'Your offer is in ✨');
  };
  const accept = async (e) => {
    e.preventDefault();
    const order = await act(() => api.acceptBid(choosing.id, ship), 'Wish granted! Your order is placed.');
    if (order) nav('/orders');
  };

  return (
    <div className="container section">
      <Link to="/wishes" className="link small">← Back to the well</Link>
      <div className="wish-layout">
        <div className="card wish-main">
          <div className="row between wrap">
            <span className="chip">{w.category}</span>
            <StatusPill status={w.status} />
          </div>
          <h1 className="title">{w.title}</h1>
          <div className="muted small">Wished by {w.buyer?.name} · {ago(w.createdAt)}</div>
          <p className="desc">{w.description}</p>
          {w.images?.length > 0 && <div className="ref-images">{w.images.map((src, i) => <img key={i} src={src} alt="Reference" />)}</div>}
          <div className="wish-stats big">
            <div><small>Budget</small><strong>{rs(w.budget)}</strong></div>
            <div><small>Needed within</small><strong>{w.neededInDays} days</strong></div>
            <div><small>{w.status === 'open' ? 'Closes in' : 'Bidding'}</small><strong>{w.status === 'open' ? <Countdown to={w.closesAt} onEnd={() => reload(true)} /> : 'Closed'}</strong></div>
          </div>
          {isOwner && w.status === 'closed' && <p className="note">Bidding has closed. You can still choose any of the offers below.</p>}
          {isOwner && ['open', 'closed'].includes(w.status) && (
            <button className="btn btn-ghost btn-sm" disabled={busy} onClick={async () => (await confirm('Cancel this wish? Makers will no longer be able to bid.')) && act(() => api.cancelRequest(w.id), 'Wish cancelled')}>Cancel wish</button>
          )}
          {!user && <p className="note">Are you a maker? <Link to={`/login?next=/wishes/${w.id}`} className="link">Log in</Link> to send an offer.</p>}
        </div>

        <div className="wish-side">
          {user?.role === 'seller' && w.status === 'open' && (
            <form className="card form bid-form" onSubmit={submitBid}>
              <h3>{myBid ? 'Update your offer' : 'Send an offer'}</h3>
              <div className="grid-2">
                <Field label="Your price (Rs)"><input type="number" min="1" value={bid.price} onChange={(e) => setBid({ ...bid, price: e.target.value })} required /></Field>
                <Field label="Days to make"><input type="number" min="1" value={bid.days} onChange={(e) => setBid({ ...bid, days: e.target.value })} required /></Field>
              </div>
              {w.lowestBid && <small className="muted">Current lowest offer: {rs(w.lowestBid)}</small>}
              <Field label="A note to the buyer"><textarea rows={3} value={bid.note} onChange={(e) => setBid({ ...bid, note: e.target.value })} placeholder="How you'll make it, materials, a little hello…" required /></Field>
              <div className="row gap-sm">
                <button className="btn btn-primary" disabled={busy}>{myBid ? 'Update offer' : 'Place offer'}</button>
                {myBid && <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => act(() => api.withdrawBid(myBid.id), 'Offer withdrawn').then(() => setBid({ price: '', days: '', note: '' }))}>Withdraw</button>}
              </div>
            </form>
          )}

          <h2 className="title-sm">Offers <span className="muted">({w.bids.length})</span></h2>
          {w.bids.length === 0 ? <Empty icon="🫧" title="No offers yet">Makers are thinking about it…</Empty> : (
            <div className="bids">
              {w.bids.map((b, i) => (
                <div key={b.id} className={`card bid ${b.status === 'won' ? 'won' : ''} ${b.sellerId === user?.id ? 'mine' : ''}`}>
                  <div className="row between">
                    <Link to={`/maker/${b.seller.id}`} className="row gap-sm"><Avatar name={b.seller.shopName} hue={b.seller.hue} size={36} /><strong>{b.seller.shopName}</strong></Link>
                    {i === 0 && w.status !== 'awarded' ? <span className="pill pill-lowest">Lowest offer</span> : b.status !== 'active' && <StatusPill status={b.status} />}
                  </div>
                  <div className="bid-numbers"><span className="price">{rs(b.price)}</span><span>· ready in {b.days} day{b.days === 1 ? '' : 's'}</span>{b.price > w.budget && <span className="chip chip-warn">over budget</span>}</div>
                  <p>{b.note}</p>
                  <small className="muted">{b.updatedAt ? `updated ${ago(b.updatedAt)}` : ago(b.createdAt)}</small>
                  {canChoose && b.status === 'active' && (
                    choosing?.id === b.id ? (
                      <form className="choose-form" onSubmit={accept}>
                        <Field label="Delivery address"><textarea rows={2} value={ship.address} onChange={(e) => setShip({ ...ship, address: e.target.value })} required /></Field>
                        <Field label="Phone"><input value={ship.phone} onChange={(e) => setShip({ ...ship, phone: e.target.value })} required /></Field>
                        <div className="row gap-sm">
                          <button className="btn btn-primary btn-sm" disabled={busy}>Confirm · {rs(b.price)} COD</button>
                          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setChoosing(null)}>Back</button>
                        </div>
                      </form>
                    ) : <button className="btn btn-primary btn-sm" onClick={() => setChoosing(b)}>Choose this maker</button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
