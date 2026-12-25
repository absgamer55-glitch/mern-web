import { lazy, Suspense, useEffect, useRef } from 'react';
import { track } from './pixel.js';
import { Routes, Route, useLocation, useNavigationType } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import Footer from './components/Footer.jsx';
import WhatsAppButton from './components/WhatsAppButton.jsx';
import Protected from './components/Protected.jsx';
import Home from './pages/Home.jsx';
import Shop from './pages/Shop.jsx';
import Product from './pages/Product.jsx';
import Cart from './pages/Cart.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
const Admin = lazy(() => import('./pages/Admin.jsx')); // shoppers never download the admin code
import Profile from './pages/Profile.jsx';
import Support from './pages/Support.jsx';
import Orders from './pages/Orders.jsx';
import PaymentResult from './pages/PaymentResult.jsx';
import ForgotPassword from './pages/ForgotPassword.jsx';
import ResetPassword from './pages/ResetPassword.jsx';
import Unsubscribe from './pages/Unsubscribe.jsx';
import PrivacyPolicy from './pages/PrivacyPolicy.jsx';
import ReturnPolicy from './pages/ReturnPolicy.jsx';
import Faq from './pages/Faq.jsx';
import { gaPage } from './ga.js';
import { useSeo } from './seo.js';

// Go back to the top when a new page opens. Typing in the search box
// (which only replaces the URL) does not jump the page.
function ScrollToTop() {
  const location = useLocation();
  const navType = useNavigationType();
  const prev = useRef(location.pathname);
  useEffect(() => {
    const pathChanged = prev.current !== location.pathname;
    prev.current = location.pathname;
    if (pathChanged || navType === 'PUSH') window.scrollTo(0, 0);
  }, [location.key]);
  return null;
}

function NotFound() {
  useSeo({ title: 'Page not found | FD Scents', noindex: true });
  return <p className="p-16 text-center">Page not found.</p>;
}

export default function App() {
  // Sign in / sign up are clean pages: no footer.
  const { pathname } = useLocation();
  const bare = ['/login', '/register', '/forgot-password'].includes(pathname) || pathname.startsWith('/reset-password/');
  const firstView = useRef(true); // the pixel in index.html already counted the first page
  useEffect(() => { if (firstView.current) { firstView.current = false; return; } track('PageView'); }, [pathname]);
  useEffect(() => { gaPage(pathname); }, [pathname]);
  return (
    <div className="flex min-h-screen flex-col">
      <ScrollToTop />
      <Navbar />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/shop" element={<Shop />} />
          <Route path="/product/:id" element={<Product />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/faq" element={<Faq />} />
          <Route path="/page/:slug" element={<Faq />} />
          <Route path="/privacy" element={<PrivacyPolicy />} />
          <Route path="/returns" element={<ReturnPolicy />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password/:token" element={<ResetPassword />} />
          <Route path="/unsubscribe/:token" element={<Unsubscribe />} />
          <Route path="/profile" element={<Protected><Profile /></Protected>} />
          <Route path="/orders" element={<Protected><Orders /></Protected>} />
          <Route path="/payment/result/:id" element={<Protected><PaymentResult /></Protected>} />
          <Route path="/payment/cancelled/:id" element={<Protected><PaymentResult cancelled /></Protected>} />
          <Route path="/support" element={<Protected><Support /></Protected>} />
          <Route path="/admin" element={<Protected adminOnly><Suspense fallback={<p className="p-16 text-center">Loading…</p>}><Admin /></Suspense></Protected>} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      {!bare && <Footer />}
      {!bare && !pathname.startsWith('/admin') && <WhatsAppButton />}
    </div>
  );
}
