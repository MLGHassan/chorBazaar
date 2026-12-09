import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth, useCart } from '../lib/store';
import { api, DEMO } from '../api';
import { Avatar } from './ui';

export const Logo = () => (
  <Link to="/" className="logo" aria-label="ChorBazaar home">
    <svg viewBox="0 0 48 40" width="38" height="32" aria-hidden>
      <path d="M24 22 C14 2 2 6 4 16 C6 24 16 24 24 22Z" fill="#E3D7FF" stroke="#B9A0EE" strokeWidth="1.5" />
      <path d="M24 22 C34 2 46 6 44 16 C42 24 32 24 24 22Z" fill="#FBD3E9" stroke="#F2A6C6" strokeWidth="1.5" />
      <path d="M24 22 C16 28 10 36 16 38 C20 39 23 32 24 22Z" fill="#CDEFE3" stroke="#8ED4B8" strokeWidth="1.5" />
      <path d="M24 22 C32 28 38 36 32 38 C28 39 25 32 24 22Z" fill="#FFF1C9" stroke="#F5CF73" strokeWidth="1.5" />
      <circle cx="24" cy="22" r="2.5" fill="#6E5A93" />
    </svg>
    <span>Chor<em>Bazaar</em></span>
  </Link>
);

export function Navbar() {
  const { user, logout } = useAuth();
  const { count } = useCart();
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const nav = useNavigate();
  const loc = useLocation();
  useEffect(() => { setOpen(false); setMenu(false); }, [loc.pathname]);

  return (
    <header className="nav">
      <div className="container nav-inner">
        <Logo />
        <button className="nav-burger" aria-label="Menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>☰</button>
        <nav className={`nav-links ${open ? 'open' : ''}`}>
          <NavLink to="/shop">Shop</NavLink>
          <NavLink to="/wishes">Wishing Well</NavLink>
          <NavLink to="/makers">Makers</NavLink>
          {user?.role === 'seller' && <NavLink to="/dashboard">My Studio</NavLink>}
          {user?.role === 'admin' && <NavLink to="/admin">Admin</NavLink>}
        </nav>
        <div className="nav-actions">
          {user?.role !== 'seller' && user?.role !== 'admin' && (
            <Link to="/cart" className="cart-btn" aria-label={`Cart, ${count} items`}>
              <span aria-hidden>🧺</span>{count > 0 && <b>{count}</b>}
            </Link>
          )}
          {user ? (
            <div className="user-menu">
              <button className="user-btn" onClick={() => setMenu((m) => !m)} aria-expanded={menu}>
                <Avatar name={user.name} hue={user.hue} size={34} />
                <span className="hide-sm">{user.name.split(' ')[0]}</span>
              </button>
              {menu && (
                <div className="dropdown" onMouseLeave={() => setMenu(false)}>
                  <div className="dropdown-head"><strong>{user.name}</strong><small>{user.role === 'seller' ? user.shopName : user.role}</small></div>
                  {user.role === 'buyer' && <><Link to="/orders">My orders</Link><Link to="/wishes?mine=1">My wishes</Link></>}
                  {user.role === 'seller' && <><Link to="/dashboard">My studio</Link><Link to={`/maker/${user.id}`}>View my shop</Link></>}
                  {user.role === 'admin' && <Link to="/admin">Moderation</Link>}
                  <button onClick={() => { logout(); nav('/'); }}>Log out</button>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link to="/login" className="btn btn-ghost btn-sm">Log in</Link>
              <Link to="/register" className="btn btn-primary btn-sm hide-sm">Join</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-inner">
        <div>
          <Logo />
          <p className="muted">A little fairy market for handmade things, made by real people across Pakistan.</p>
        </div>
        <div className="footer-links">
          <Link to="/shop">Shop all</Link>
          <Link to="/wishes">Make a wish</Link>
          <Link to="/makers">Meet the makers</Link>
          <Link to="/register?role=seller">Sell with us</Link>
        </div>
        <p className="muted small footer-note">Payments are Cash on Delivery. · CS 370 · Team Raapchik ✦</p>
      </div>
    </footer>
  );
}

export function DemoBar() {
  if (!DEMO) return null;
  return (
    <div className="demo-bar">
      ✦ Preview mode: data is saved only in this browser. <button onClick={() => api.resetDemo()}>Reset demo data</button>
    </div>
  );
}
