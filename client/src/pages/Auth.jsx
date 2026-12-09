import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from '../api';
import { useAuth, useToast } from '../lib/store';
import { Field } from '../components/ui';

const home = (role) => (role === 'seller' ? '/dashboard' : role === 'admin' ? '/admin' : '/');

export function Login() {
  const { login } = useAuth();
  const toast = useToast();
  const nav = useNavigate();
  const [params] = useSearchParams();
  const [f, setF] = useState({ email: '', password: '' });
  const [busy, setBusy] = useState(false);

  const go = async (creds) => {
    setBusy(true);
    try {
      const u = await login(creds);
      toast(`Welcome back, ${u.name.split(' ')[0]} ✨`);
      nav(params.get('next') || home(u.role));
    } catch (e) { toast(e.message, 'err'); setBusy(false); }
  };

  return (
    <div className="container section auth-page">
      <form className="card form auth-card" onSubmit={(e) => { e.preventDefault(); go(f); }}>
        <div className="center"><span className="eyebrow">welcome back</span><h1 className="title">Log in</h1></div>
        <Field label="Email"><input type="email" autoComplete="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} required /></Field>
        <Field label="Password"><input type="password" autoComplete="current-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} required /></Field>
        <button className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Opening the door…' : 'Log in'}</button>
        <p className="center muted small">New here? <Link className="link" to="/register">Create an account</Link></p>
        <div className="demo-accounts">
          <small className="muted">Try a demo account (password <code>{DEMO_PASSWORD}</code>):</small>
          <div className="row gap-sm wrap">
            {DEMO_ACCOUNTS.map((a) => <button type="button" key={a.email} className="chip chip-btn" disabled={busy} onClick={() => go({ email: a.email, password: DEMO_PASSWORD })}>{a.label}</button>)}
          </div>
        </div>
      </form>
    </div>
  );
}

export function Register() {
  const { register } = useAuth();
  const toast = useToast();
  const nav = useNavigate();
  const [params] = useSearchParams();
  const [f, setF] = useState({ name: '', email: '', password: '', role: params.get('role') === 'seller' ? 'seller' : 'buyer', shopName: '' });
  const [busy, setBusy] = useState(false);
  const up = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const u = await register(f);
      toast(`Welcome to ChorBazaar, ${u.name.split(' ')[0]} ✨`);
      nav(u.role === 'seller' ? '/dashboard/profile' : '/');
    } catch (err) { toast(err.message, 'err'); setBusy(false); }
  };

  return (
    <div className="container section auth-page">
      <form className="card form auth-card" onSubmit={submit}>
        <div className="center"><span className="eyebrow">join the market</span><h1 className="title">Create an account</h1></div>
        <div className="role-pick">
          {[['buyer', '🧺', 'I want to shop', 'Buy handmade things and make wishes'], ['seller', '🧶', 'I make things', 'Open a shop and grant wishes']].map(([v, icon, t, d]) => (
            <button type="button" key={v} className={f.role === v ? 'active' : ''} onClick={() => setF({ ...f, role: v })}>
              <span className="role-icon">{icon}</span><strong>{t}</strong><small>{d}</small>
            </button>
          ))}
        </div>
        <Field label="Your name"><input value={f.name} onChange={up('name')} autoComplete="name" required /></Field>
        {f.role === 'seller' && <Field label="Shop name"><input value={f.shopName} onChange={up('shopName')} placeholder="e.g. Moonlit Stitches" required /></Field>}
        <Field label="Email"><input type="email" value={f.email} onChange={up('email')} autoComplete="email" required /></Field>
        <Field label="Password" hint="At least 6 characters."><input type="password" minLength={6} value={f.password} onChange={up('password')} autoComplete="new-password" required /></Field>
        <button className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Sprinkling fairy dust…' : 'Create account'}</button>
        <p className="center muted small">Already have one? <Link className="link" to="/login">Log in</Link></p>
      </form>
    </div>
  );
}
