import { useEffect } from 'react';
import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Providers, useAuth } from './lib/store';
import { DemoBar, Footer, Navbar } from './components/Layout';
import { Loading, Sparkles } from './components/ui';
import Home from './pages/Home';
import Shop from './pages/Shop';
import Product from './pages/Product';
import { Maker, Makers } from './pages/Makers';
import { Wishes, WishNew, WishDetail } from './pages/Wishes';
import { Cart, Orders } from './pages/Orders';
import Dashboard from './pages/Dashboard';
import Admin from './pages/Admin';
import OrderDetail from './pages/OrderDetail';
import { Login, Register } from './pages/Auth';

function Only({ roles, children }) {
  const { user, authReady } = useAuth();
  const loc = useLocation();
  if (!authReady) return <Loading />;
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(loc.pathname + loc.search)}`} replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
}

function ScrollTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

export default function App() {
  return (
    <Providers>
      <HashRouter>
        <ScrollTop />
        <Sparkles />
        <DemoBar />
        <Navbar />
        <main className="main">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/shop" element={<Shop />} />
            <Route path="/product/:id" element={<Product />} />
            <Route path="/makers" element={<Makers />} />
            <Route path="/maker/:id" element={<Maker />} />
            <Route path="/wishes" element={<Wishes />} />
            <Route path="/wishes/new" element={<Only roles={['buyer']}><WishNew /></Only>} />
            <Route path="/wishes/:id" element={<WishDetail />} />
            <Route path="/cart" element={<Cart />} />
            <Route path="/orders" element={<Only roles={['buyer']}><Orders /></Only>} />
            <Route path="/orders/:id" element={<Only roles={['buyer', 'seller']}><OrderDetail /></Only>} />
            <Route path="/dashboard/*" element={<Only roles={['seller']}><Dashboard /></Only>} />
            <Route path="/admin" element={<Only roles={['admin']}><Admin /></Only>} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="*" element={<div className="container section"><h1 className="title">This path leads into the woods.</h1><p>The page you were looking for isn't here.</p></div>} />
          </Routes>
        </main>
        <Footer />
      </HashRouter>
    </Providers>
  );
}
