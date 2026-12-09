import React, { useEffect, useRef, useState } from 'react';
import { api } from './api.js';
import { LOCALITIES } from './districts.js';
import { LocateModal } from './components/LocateModal.jsx';
import { BookingModal } from './components/BookingModal.jsx';
import { WorkerProfileModal } from './components/WorkerProfileModal.jsx';
import { AdminPanel } from './components/AdminPanel.jsx';
import {
  BookingCard,
  BookingFilterBar,
  DialogModal,
  Modal,
  Msg,
  SLOTS,
  Stars,
  fmt,
  getIcon,
  money,
  useBookingFilter,
} from './components/ui.jsx';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || 'Unexpected interface error' };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="main-wrap" style={{ paddingTop: '3rem' }}>
          <div className="panel" style={{ maxWidth: 540, margin: '0 auto', textAlign: 'center' }}>
            <h2>Something went wrong</h2>
            <p className="mut-text" style={{ margin: '.5rem 0 1.2rem' }}>{this.state.message}</p>
            <button
              type="button"
              className="btn"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.reload();
              }}
            >
              Reload Application
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const INITIAL_FILTERS = {
  category: '',
  q: '',
  sort: 'rating',
  minRating: '',
  budget: '',
  minPrice: '',
  maxPrice: '',
  minExp: '',
  date: '',
  timeSlot: '',
};

export default function App() {
  return (
    <ErrorBoundary>
      <MainApp />
    </ErrorBoundary>
  );
}

function MainApp() {
  const [user, setUser] = useState(null);
  const [view, setView] = useState('browse');
  const [cats, setCats] = useState([]);
  const [f, setF] = useState(INITIAL_FILTERS);
  const [district, setDistrict] = useState(localStorage.getItem('district') || '');
  const [area, setArea] = useState(localStorage.getItem('area') || '');
  const [locateOpen, setLocateOpen] = useState(false);
  const [stats, setStats] = useState({ totalWorkers: 0, totalCompleted: 0, byDistrict: {}, byCategory: {} });
  const [activeBookingCount, setActiveBookingCount] = useState(0);

  const pickLocation = (d, a = '') => {
    setDistrict(d);
    setArea(a);
    localStorage.setItem('district', d);
    localStorage.setItem('area', a);
    setLocateOpen(false);
    setView('browse');
  };

  useEffect(() => {
    if (localStorage.getItem('token')) {
      api('/auth/me').then(setUser).catch(() => localStorage.removeItem('token'));
    }
    api('/categories').then(setCats).catch(() => {});
    api('/workers/stats').then(setStats).catch(() => {});
  }, []);

  useEffect(() => {
    if (user?.role === 'user') {
      api('/bookings')
        .then((list) => {
          setActiveBookingCount((list || []).filter((b) => ['pending', 'accepted', 'on_the_way', 'working'].includes(b.status)).length);
        })
        .catch(() => {});
    } else {
      setActiveBookingCount(0);
    }
  }, [user, view]);

  const logout = () => {
    localStorage.removeItem('token');
    setUser(null);
    setView('browse');
  };

  const role = user?.role;
  const locationText = district ? (area ? `${area}, ${district}` : district) : 'All Tamil Nadu';

  if (role === 'admin') {
    return <AdminPanel user={user} onLogout={logout} />;
  }

  if (role === 'worker') {
    return (
      <div className="amz-shell">
        <header className="amz-navbar">
          <div className="amz-brand" onClick={() => setView('browse')}>
            <span className="brand-mark sm">N</span>
            <div>
              <strong>NearbyPro</strong>
              <small>pro portal</small>
            </div>
          </div>
          <div className="row" style={{ marginLeft: 'auto' }}>
            <Notifications />
            <div className="amz-nav-box">
              <small>Signed in as Pro</small>
              <b>{user.name}</b>
            </div>
            <button type="button" className="amz-out-btn" onClick={logout}>Log out</button>
          </div>
        </header>
        <main className="amz-main">
          <WorkerDash />
        </main>
      </div>
    );
  }

  const quickCat = (catId) => {
    setF((prev) => ({ ...prev, category: catId }));
    setView('browse');
  };

  const applyQuickToday = () => {
    setF((prev) => ({ ...prev, date: new Date().toLocaleDateString('en-CA'), timeSlot: '' }));
    setView('browse');
  };

  return (
    <div className="amz-shell">
      {/* Row 1: Amazon-Style Deep Navy Primary Header */}
      <header className="amz-navbar">
        <button type="button" className="amz-brand btn-reset" onClick={() => setView('browse')}>
          <span className="brand-mark sm">N</span>
          <div>
            <strong>NearbyPro</strong>
            <small>.tn</small>
          </div>
        </button>

        <button type="button" className="amz-loc-btn" onClick={() => setLocateOpen(true)}>
          <span className="amz-pin">📍</span>
          <span>
            <small>Service in</small>
            <b>{locationText}</b>
          </span>
        </button>

        <form
          className="amz-searchbar"
          onSubmit={(e) => {
            e.preventDefault();
            setView('browse');
            document.getElementById('amz-results')?.scrollIntoView({ behavior: 'smooth' });
          }}
        >
          <select
            className="amz-search-cat"
            value={f.category}
            onChange={(e) => quickCat(e.target.value)}
            aria-label="Search category"
          >
            <option value="">All</option>
            {cats.map((c) => (
              <option key={c._id} value={c._id}>{c.name}</option>
            ))}
          </select>
          <input
            className="amz-search-input"
            placeholder="Search NearbyPro for electricians, plumbers, RS Puram..."
            value={f.q}
            onChange={(e) => {
              setF({ ...f, q: e.target.value });
              if (view !== 'browse') setView('browse');
            }}
            aria-label="Search NearbyPro"
          />
          {f.q && (
            <button type="button" className="amz-search-clear" onClick={() => setF({ ...f, q: '' })} aria-label="Clear search">
              ✕
            </button>
          )}
          <button type="submit" className="amz-search-go" aria-label="Search">
            🔍
          </button>
        </form>

        <div className="amz-nav-actions">
          {user ? (
            <button type="button" className="amz-nav-box btn-reset" onClick={() => setView('bookings')}>
              <small>Hello, {user.name.split(' ')[0]}</small>
              <b>Account &amp; Bookings</b>
            </button>
          ) : (
            <button type="button" className="amz-nav-box btn-reset" onClick={() => setView('auth')}>
              <small>Hello, Sign in</small>
              <b>Accounts</b>
            </button>
          )}

          {user && <Notifications />}

          <button
            type="button"
            className="amz-bookings-btn"
            onClick={() => setView(user ? 'bookings' : 'auth')}
          >
            <span className="amz-bag-count">{activeBookingCount}</span>
            <span>Bookings</span>
          </button>

          {user && (
            <button type="button" className="amz-out-btn" onClick={logout}>
              Log out
            </button>
          )}
        </div>
      </header>

      {/* Row 2: Amazon-Style Sub-Nav Strip */}
      <nav className="amz-subnav" aria-label="Quick categories">
        <button
          type="button"
          className={`amz-sub-link ${view === 'browse' && !f.category && !f.minRating && !f.budget && !f.date ? 'on' : ''}`}
          onClick={() => { setF(INITIAL_FILTERS); setView('browse'); }}
        >
          ☰ All Services
        </button>
        {cats.slice(0, 6).map((c) => (
          <button
            key={c._id}
            type="button"
            className={`amz-sub-link ${view === 'browse' && f.category === c._id ? 'on' : ''}`}
            onClick={() => quickCat(c._id)}
          >
            {getIcon(c.name)} {c.name}
          </button>
        ))}
        <button
          type="button"
          className={`amz-sub-link ${f.minRating === '4' ? 'on' : ''}`}
          onClick={() => { setF({ ...f, minRating: f.minRating === '4' ? '' : '4' }); setView('browse'); }}
        >
          ★ Top Rated 4+
        </button>
        <button
          type="button"
          className={`amz-sub-link ${f.budget === 'under500' ? 'on' : ''}`}
          onClick={() => { setF({ ...f, budget: f.budget === 'under500' ? '' : 'under500', minPrice: '', maxPrice: '' }); setView('browse'); }}
        >
          🏷️ Under ₹500
        </button>
        <button
          type="button"
          className={`amz-sub-link ${f.date ? 'on' : ''}`}
          onClick={applyQuickToday}
        >
          📅 Available Today
        </button>
        <button
          type="button"
          className="amz-sub-link"
          onClick={() => setLocateOpen(true)}
        >
          📍 Change Location
        </button>
      </nav>

      <main className="amz-main">
        {view === 'browse' && (
          <Browse
            cats={cats}
            f={f}
            setF={setF}
            district={district}
            area={area}
            stats={stats}
            onOpenLocate={() => setLocateOpen(true)}
            onClearLocation={() => pickLocation('', '')}
            onChangeArea={(a) => pickLocation(district, a)}
            user={user}
            goLogin={() => setView('auth')}
            goBookings={() => setView('bookings')}
          />
        )}
        {view === 'auth' && (
          <Auth
            onDone={(u) => {
              setUser(u);
              setView('browse');
            }}
          />
        )}
        {view === 'bookings' && <UserBookings />}
      </main>

      <footer className="amz-footer">
        <button type="button" className="amz-back-top" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
          Back to top
        </button>
        <div className="amz-footer-bar">
          <div>
            <b>NearbyPro</b> · Trusted Local Service Booking across 38 Districts in Tamil Nadu
          </div>
          <div className="mut-xs" style={{ color: '#cbd5e1' }}>
            OTP-Verified Completion · Direct Contact After Acceptance · Upfront Visit Fees
          </div>
        </div>
      </footer>

      {locateOpen && (
        <LocateModal
          district={district}
          area={area}
          counts={stats.byDistrict}
          onPick={pickLocation}
          onClose={() => setLocateOpen(false)}
        />
      )}
    </div>
  );
}

function Notifications() {
  const [list, setList] = useState([]);
  const [open, setOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const last = useRef(null);

  const load = () =>
    !document.hidden &&
    api('/notifications')
      .then((l) => {
        if (last.current !== null && l[0] && l[0]._id !== last.current && !l[0].read) {
          setToast(l[0]);
          setTimeout(() => setToast(null), 5000);
        }
        last.current = l[0]?._id || '';
        setList(l);
      })
      .catch(() => {});

  useEffect(() => {
    load();
    const t = setInterval(load, 10000);
    return () => clearInterval(t);
  }, []);

  const unread = list.filter((n) => !n.read).length;
  const close = () => {
    setOpen(false);
    if (unread) api('/notifications/read', 'POST').then(load);
  };
  const ago = (d) => {
    const m = Math.floor((Date.now() - new Date(d)) / 60000);
    return m < 1 ? 'Just now' : m < 60 ? `${m}m ago` : m < 1440 ? `${Math.floor(m / 60)}h ago` : fmt(d);
  };

  return (
    <div className="notif-wrap">
      <button type="button" className="amz-bell-btn" onClick={() => (open ? close() : setOpen(true))} aria-label="Notifications">
        🔔{unread > 0 && <span className="notif-badge">{unread}</span>}
      </button>
      {open && (
        <>
          <div className="shade" onClick={close} />
          <div className="notif-popover">
            <div className="row between" style={{ marginBottom: '.5rem' }}>
              <h3 style={{ margin: 0 }}>Notifications</h3>
              {unread > 0 && <span className="pill">{unread} new</span>}
            </div>
            {list.length === 0 && <p className="mut-text">You are all caught up.</p>}
            {list.map((n) => (
              <div key={n._id} className={`notif-item ${n.read ? '' : 'new'}`}>
                <div className="row between">
                  <b>{n.subject}</b>
                  <small className="mut-xs">{ago(n.createdAt)}</small>
                </div>
                <p>{n.text}</p>
              </div>
            ))}
          </div>
        </>
      )}
      {toast && (
        <div className="toast" role="status">
          <b>🔔 {toast.subject}</b>
          <p>{toast.text}</p>
        </div>
      )}
    </div>
  );
}

function Auth({ onDone }) {
  const [mode, setMode] = useState('login');
  const [f, setF] = useState({});
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    setBusy(true);
    try {
      const d = await api(`/auth/${mode}`, 'POST', f);
      localStorage.setItem('token', d.token);
      onDone(d.user);
    } catch (x) {
      setErr(x.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-card">
      <aside className="auth-aside">
        <span className="pill glass-pill">✨ NearbyPro Marketplace</span>
        <h1>Sign in to book trusted local pros.</h1>
       
        <ul className="auth-perks">
          <li><span>📍</span> Hyper-local service across 38 TN districts</li>
          <li><span>📅</span> Live slot booking with instant confirmation</li>
          <li><span>🛠️</span> Everyday services — from AC repair to salon at home, all in one app</li>
        </ul>
      </aside>
      <form onSubmit={submit} className="auth-form">
        <h2>{mode === 'login' ? 'Sign in' : 'Create account'}</h2>
       

        {mode === 'register' && (
          <>
            <div className="field"><label>Your name</label><input required placeholder="First and last name" onChange={set('name')} /></div>
            <div className="field"><label>Mobile number</label><input required inputMode="tel" placeholder="10-digit mobile number" onChange={set('phone')} /></div>
          </>
        )}
        <div className="field"><label>Email</label><input type="email" required placeholder="you@gmail.com" onChange={set('email')} /></div>
        <div className="field"><label>Password</label><input type="password" required minLength={6} placeholder="Minimum 6 characters" onChange={set('password')} /></div>

        <Msg e={err} />

        <div className="col" style={{ gap: '.6rem', marginTop: '1.1rem' }}>
          <button className="btn amz-amber-btn wide" disabled={busy}>
            {busy ? 'Signing in…' : mode === 'login' ? 'Continue' : 'Create your NearbyPro account'}
          </button>
          <button
            type="button"
            className="btn alt wide"
            onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setErr(''); }}
          >
            {mode === 'login' ? 'New to NearbyPro? Create account' : 'Already have an account? Sign in'}
          </button>
        </div>
      </form>
    </div>
  );
}

/* ---------- AMAZON-STYLE STOREFRONT BROWSE ---------- */
function Browse({ cats, f, setF, district, area, stats, onOpenLocate, onClearLocation, onChangeArea, user, goLogin, goBookings }) {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [bookWorker, setBookWorker] = useState(null);
  const [profileData, setProfileData] = useState(null);
  const [minIn, setMinIn] = useState(f.minPrice || '');
  const [maxIn, setMaxIn] = useState(f.maxPrice || '');

  useEffect(() => {
    setMinIn(f.minPrice || '');
    setMaxIn(f.maxPrice || '');
  }, [f.minPrice, f.maxPrice]);

  useEffect(() => {
    setLoading(true);
    const t = setTimeout(() => {
      const params = new URLSearchParams();
      if (f.category) params.set('category', f.category);
      if (f.q.trim()) params.set('q', f.q.trim());
      if (f.sort) params.set('sort', f.sort);
      if (f.minRating) params.set('minRating', f.minRating);
      if (f.minExp) params.set('minExp', f.minExp);
      if (district) params.set('district', district);
      if (area) params.set('area', area);
      if (f.date) params.set('date', f.date);
      if (f.timeSlot) params.set('timeSlot', f.timeSlot);

      let minP = f.minPrice;
      let maxP = f.maxPrice;
      if (f.budget === 'under500') { minP = ''; maxP = '500'; }
      else if (f.budget === '500to800') { minP = '500'; maxP = '800'; }
      else if (f.budget === 'above800') { minP = '800'; maxP = ''; }
      if (minP !== '') params.set('minPrice', minP);
      if (maxP !== '') params.set('maxPrice', maxP);

      api(`/workers?${params.toString()}`)
        .then(setList)
        .catch(() => setList([]))
        .finally(() => setLoading(false));
    }, 200);
    return () => clearTimeout(t);
  }, [f, district, area]);

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const resetFilters = () => setF(INITIAL_FILTERS);
  const openProfile = (w) => api(`/workers/${w._id}/reviews`).then((reviews) => setProfileData({ w, reviews }));

  const districtLocalities = LOCALITIES[district] || [];
  const activeCount = [
    f.category,
    f.q,
    f.minRating,
    f.budget,
    f.minPrice,
    f.maxPrice,
    f.minExp,
    f.date,
    f.timeSlot,
    district,
    area,
  ].filter(Boolean).length;

  return (
    <>
      {/* Clean Amazon-Style Storefront Hero Banner */}
      <section className="amz-banner">
        <div className="amz-banner-left">
          <span className="amz-prime-tag">✔ OTP-VERIFIED SERVICE</span>
          <h1>Home &amp; local services in {district || 'Tamil Nadu'}</h1>
          <p>
            Same-day slot booking · Transparent visit charges · Direct pro contact once accepted
          </p>
          <div className="row" style={{ marginTop: '.9rem' }}>
            <button
              type="button"
              className="btn amz-amber-btn"
              onClick={() => document.getElementById('amz-results')?.scrollIntoView({ behavior: 'smooth' })}
            >
              Browse {stats.totalWorkers || list.length}+ Pros
            </button>
            <button type="button" className="amz-banner-outline" onClick={onOpenLocate}>
              📍 {district ? `Change from ${district}` : 'Select Your District'}
            </button>
          </div>
        </div>
        <div className="amz-banner-cards">
          <div className="amz-mini-tile">
            <b>{stats.totalWorkers || list.length}+</b>
            <span>Active Pros</span>
          </div>
          <div className="amz-mini-tile">
            <b>{stats.totalCompleted || 0}+</b>
            <span>Jobs Done</span>
          </div>
          <div className="amz-mini-tile">
            <b>38</b>
            <span>TN Districts</span>
          </div>
        </div>
      </section>

      {/* Clean Horizontal Category Tiles Row */}
      <section className="amz-cat-shelf" aria-label="Browse by category">
        <div className="row between" style={{ marginBottom: '.65rem' }}>
          <h2 style={{ margin: 0, fontSize: '1.12rem' }}>Browse by Service Category</h2>
          {f.category && (
            <button type="button" className="btn-link" onClick={() => setF({ ...f, category: '' })}>
              Show all categories
            </button>
          )}
        </div>
        <div className="amz-cat-row">
          <button
            type="button"
            className={`amz-cat-tile ${f.category === '' ? 'on' : ''}`}
            onClick={() => setF({ ...f, category: '' })}
          >
            <span className="amz-cat-ic">✨</span>
            <b>All Services</b>
            <small>{stats.totalWorkers || list.length} pros</small>
          </button>
          {cats.map((c) => (
            <button
              key={c._id}
              type="button"
              className={`amz-cat-tile ${f.category === c._id ? 'on' : ''}`}
              onClick={() => setF({ ...f, category: f.category === c._id ? '' : c._id })}
            >
              <span className="amz-cat-ic">{getIcon(c.name)}</span>
              <b>{c.name}</b>
              <small>{stats.byCategory?.[c._id] || 0} pros</small>
            </button>
          ))}
        </div>
      </section>

      {/* 2-Column Amazon Marketplace: Left Filter Rail + Right Pro Grid */}
      <section className="amz-shop-layout" id="amz-results">
        <aside className="amz-filter-rail" aria-label="Filters">
          <div className="row between" style={{ marginBottom: '.6rem' }}>
            <strong style={{ fontSize: '.95rem' }}>Filters</strong>
            {activeCount > 0 && (
              <button
                type="button"
                className="btn-link"
                onClick={() => { resetFilters(); if (district || area) onClearLocation(); }}
              >
                Clear all
              </button>
            )}
          </div>

          {/* Location & Locality */}
          <div className="rail-group">
            <div className="rail-title">Service Location</div>
            <div className="rail-loc-box">
              <b>📍 {district || 'All Tamil Nadu'}</b>
              {area && <div className="mut-xs">Area: {area}</div>}
              <button type="button" className="btn-link" style={{ padding: 0, marginTop: '.25rem' }} onClick={onOpenLocate}>
                Change district / area
              </button>
            </div>
            {district && districtLocalities.length > 0 && (
              <select
                value={area}
                onChange={(e) => onChangeArea(e.target.value)}
                style={{ marginTop: '.5rem' }}
                aria-label="Filter by neighborhood"
              >
                <option value="">All areas in {district}</option>
                {districtLocalities.map((loc) => (
                  <option key={loc} value={loc}>{loc}</option>
                ))}
              </select>
            )}
          </div>

          {/* Customer Review */}
          <div className="rail-group">
            <div className="rail-title">Customer Review</div>
            {[
              ['4', '★★★★☆ & Up'],
              ['3', '★★★☆☆ & Up'],
              ['', 'All Ratings'],
            ].map(([val, text]) => (
              <button
                key={text}
                type="button"
                className={`rail-opt ${f.minRating === val ? 'on' : ''}`}
                onClick={() => setF({ ...f, minRating: val })}
              >
                <span className="stars-inline">{text}</span>
              </button>
            ))}
          </div>

          {/* Visit Price */}
          <div className="rail-group">
            <div className="rail-title">Visit Charge</div>
            {[
              ['', 'Any Price'],
              ['under500', 'Under ₹500'],
              ['500to800', '₹500 – ₹800'],
              ['above800', '₹800 & Above'],
            ].map(([val, text]) => (
              <button
                key={text}
                type="button"
                className={`rail-opt ${f.budget === val && !f.minPrice && !f.maxPrice ? 'on' : ''}`}
                onClick={() => setF({ ...f, budget: val, minPrice: '', maxPrice: '' })}
              >
                {text}
              </button>
            ))}
            <form
              className="rail-price-inputs"
              onSubmit={(e) => {
                e.preventDefault();
                setF({ ...f, budget: '', minPrice: minIn, maxPrice: maxIn });
              }}
            >
              <input type="number" min="0" placeholder="₹ Min" value={minIn} onChange={(e) => setMinIn(e.target.value)} />
              <input type="number" min="0" placeholder="₹ Max" value={maxIn} onChange={(e) => setMaxIn(e.target.value)} />
              <button type="submit" className="rail-go-btn">Go</button>
            </form>
          </div>

          {/* Experience */}
          <div className="rail-group">
            <div className="rail-title">Pro Experience</div>
            {[
              ['', 'Any experience'],
              ['3', '3+ years'],
              ['5', '5+ years'],
              ['8', '8+ years'],
            ].map(([val, text]) => (
              <button
                key={text}
                type="button"
                className={`rail-opt ${f.minExp === val ? 'on' : ''}`}
                onClick={() => setF({ ...f, minExp: val })}
              >
                {text}
              </button>
            ))}
          </div>

          {/* Live Availability */}
          <div className="rail-group" style={{ borderBottom: 0, paddingBottom: 0 }}>
            <div className="rail-title">Live Availability</div>
            <input
              type="date"
              min={new Date().toLocaleDateString('en-CA')}
              value={f.date}
              onChange={set('date')}
              aria-label="Available date"
            />
            <select
              value={f.timeSlot}
              onChange={set('timeSlot')}
              style={{ marginTop: '.45rem' }}
              aria-label="Available time slot"
            >
              <option value="">Any free slot</option>
              {SLOTS.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
        </aside>

        <div className="amz-results-col">
          <div className="amz-results-bar">
            <div className="row">
              <span>
                {loading
                  ? 'Searching service professionals…'
                  : <><b>{list.length}</b> {list.length === 1 ? 'result' : 'results'} {district ? <>in <b>{area ? `${area}, ${district}` : district}</b></> : 'across Tamil Nadu'}</>}
              </span>
              {district && (
                <span className="active-tag">
                  📍 {area ? `${area}, ${district}` : district}
                  <button type="button" onClick={onClearLocation}>×</button>
                </span>
              )}
              {f.date && (
                <span className="active-tag">
                  📅 {f.date} {f.timeSlot || ''}
                  <button type="button" onClick={() => setF({ ...f, date: '', timeSlot: '' })}>×</button>
                </span>
              )}
            </div>

            <select className="amz-sort-select" value={f.sort} onChange={set('sort')} aria-label="Sort results">
              <option value="rating">Sort by: Top Rated</option>
              <option value="reviews">Sort by: Most Reviewed</option>
              <option value="price">Sort by: Price Low to High</option>
              <option value="price_desc">Sort by: Price High to Low</option>
              <option value="experience">Sort by: Most Experienced</option>
            </select>
          </div>

          {!loading && list.length === 0 ? (
            <div className="empty-box">
              <h3>No matching service professionals</h3>
              <p className="mut-text">Try clearing your district/area filter, changing the price cap, or selecting another date.</p>
              <div className="row center" style={{ marginTop: '.85rem' }}>
                {district && <button className="btn alt" onClick={onClearLocation}>All Tamil Nadu</button>}
                <button className="btn amz-amber-btn" onClick={resetFilters}>Reset All Filters</button>
              </div>
            </div>
          ) : (
            <div className="amz-pro-grid">
              {list.map((w) => (
                <article className="amz-pro-card" key={w._id}>
                  <div className="amz-card-visual">
                    <div className="amz-pro-avatar">{getIcon(w.category?.name)}</div>
                    <div className="amz-badges-col">
                      {w.avgRating >= 4 ? (
                        <span className="amz-choice-badge">Top Rated</span>
                      ) : (
                        <span className="amz-verified-badge">✔ Verified Pro</span>
                      )}
                      <span className="mut-xs">{w.category?.name}</span>
                    </div>
                  </div>

                  <h3 className="amz-pro-title" onClick={() => openProfile(w)}>{w.name}</h3>

                  <div className="amz-rating-row">
                    <Stars n={w.avgRating || 0} />
                    <span className="amz-review-link" onClick={() => openProfile(w)}>
                      {w.ratingCount ? `${w.avgRating} (${w.ratingCount})` : 'New pro'}
                    </span>
                  </div>

                  <div className="amz-meta-line">
                    📍 {[w.area !== w.district && w.area, w.district].filter(Boolean).join(', ') || 'Local'} · {w.experience ?? 0} yrs exp
                  </div>

                  {w.completedJobs > 0 && (
                    <div className="amz-bought-note">{w.completedJobs}+ jobs completed via NearbyPro</div>
                  )}

                  <p className="pro-desc">{w.description || 'Verified local service specialist with doorstep inspection and OTP-protected completion.'}</p>

                  <div className="amz-price-block">
                    <span className="amz-price">{money(w.price)}</span>
                    <small>visit charge · Free OTP protection</small>
                  </div>

                  <div className="amz-card-actions">
                    <button type="button" className="btn amz-amber-btn wide" onClick={() => (user ? setBookWorker(w) : goLogin())}>
                      Book Now
                    </button>
                    <button type="button" className="btn alt wide" onClick={() => openProfile(w)}>
                      Profile &amp; Reviews
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {profileData && (
        <WorkerProfileModal
          data={profileData}
          onClose={() => setProfileData(null)}
          onBook={(w) => (user ? setBookWorker(w) : goLogin())}
        />
      )}

      {bookWorker && (
        <BookingModal
          w={bookWorker}
          userArea={area}
          onClose={() => setBookWorker(null)}
          onDone={() => { setBookWorker(null); goBookings(); }}
        />
      )}
    </>
  );
}

/* ---------- USER BOOKINGS ---------- */
function UserBookings() {
  const [list, setList] = useState([]);
  const [msg, setMsg] = useState({});
  const [rev, setRev] = useState(null);
  const [dialog, setDialog] = useState(null);
  const [f, setF, out] = useBookingFilter(list);

  const load = () => api('/bookings').then(setList).catch(() => {});
  useEffect(() => {
    load();
    const t = setInterval(load, 10000);
    return () => clearInterval(t);
  }, []);

  const askCancel = (b) => {
    setDialog({
      title: `Cancel booking ${b.reference}?`,
      message: `Please provide a brief reason for cancelling with ${b.worker?.name}.`,
      needText: true,
      inputLabel: 'Reason for cancellation',
      placeholder: 'e.g. Rescheduling to another day...',
      confirmLabel: 'Confirm Cancellation',
      tone: 'warn',
      onConfirm: async (note) => {
        try {
          await api(`/bookings/${b._id}/status`, 'PATCH', { status: 'cancelled', note });
          setMsg({ ok: `Booking ${b.reference} cancelled.` });
          load();
        } catch (x) {
          setMsg({ e: x.message });
        }
      },
    });
  };

  const submitReview = async (e) => {
    e.preventDefault();
    try {
      await api('/reviews', 'POST', { bookingId: rev._id, rating: +rev.rating, comment: rev.comment });
      setRev(null);
      setMsg({ ok: 'Thank you! Your review has been published.' });
      load();
    } catch (x) {
      setMsg({ e: x.message });
    }
  };

  return (
    <div className="page-section">
      <div className="row between" style={{ marginBottom: '.85rem' }}>
        <div>
          <h2 style={{ margin: 0 }}>Your Bookings</h2>
          <span className="mut-text">Track worker status, view completion OTP, and review completed jobs.</span>
        </div>
      </div>

      <Msg e={msg.e} ok={msg.ok} />
      <BookingFilterBar f={f} setF={setF} list={list} />

      {out.length === 0 && <div className="empty-box">No bookings match your filters.</div>}
      {out.map((b) => (
        <BookingCard
          key={b._id}
          b={b}
          role="user"
          actions={
            <>
              {['pending', 'accepted', 'on_the_way'].includes(b.status) && (
                <button className="btn bad" onClick={() => askCancel(b)}>Cancel Booking</button>
              )}
              {b.status === 'completed' && !b.reviewed && (
                <button className="btn amz-amber-btn" onClick={() => setRev({ ...b, rating: 5, comment: '' })}>★ Rate Pro</button>
              )}
            </>
          }
        />
      ))}

      {rev && (
        <Modal onClose={() => setRev(null)}>
          <form onSubmit={submitReview}>
            <h3>Rate {rev.worker?.name}</h3>
            <p className="mut-text">How was your experience with booking {rev.reference}?</p>
            <div className="star-picker">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  className={`star-btn ${n <= rev.rating ? 'on' : ''}`}
                  onClick={() => setRev({ ...rev, rating: n })}
                >
                  ★
                </button>
              ))}
              <span>{rev.rating} / 5</span>
            </div>
            <div className="field">
              <label>Written Feedback</label>
              <textarea
                rows={3}
                placeholder="Share punctuality, work quality, and pricing feedback..."
                value={rev.comment || ''}
                onChange={(e) => setRev({ ...rev, comment: e.target.value })}
              />
            </div>
            <div className="row end" style={{ marginTop: '1rem' }}>
              <button type="button" className="btn alt" onClick={() => setRev(null)}>Cancel</button>
              <button className="btn amz-amber-btn">Submit Review</button>
            </div>
          </form>
        </Modal>
      )}

      <DialogModal dialog={dialog} onClose={() => setDialog(null)} />
    </div>
  );
}

/* ---------- WORKER DASHBOARD ---------- */
function FinishBox({ b, run }) {
  const [otp, setOtp] = useState('');
  return (
    <form
      className="otp-entry-form"
      onSubmit={(e) => {
        e.preventDefault();
        run(() => api(`/bookings/${b._id}/complete`, 'POST', { otp }), 'Job completed and verified with OTP');
      }}
    >
      <input
        className="otpin mono"
        placeholder="4-digit OTP"
        maxLength={4}
        inputMode="numeric"
        required
        value={otp}
        onChange={(e) => setOtp(e.target.value)}
        aria-label="Customer OTP"
      />
      <button className="btn">Verify &amp; Finish</button>
    </form>
  );
}

function WorkerDash() {
  const [list, setList] = useState([]);
  const [msg, setMsg] = useState({});
  const [dialog, setDialog] = useState(null);
  const [f, setF, out] = useBookingFilter(list);

  const load = () => api('/bookings').then(setList).catch(() => {});
  useEffect(() => {
    load();
    const t = setInterval(load, 10000);
    return () => clearInterval(t);
  }, []);

  const run = async (fn, ok) => {
    try {
      await fn();
      setMsg({ ok });
      load();
    } catch (x) {
      setMsg({ e: x.message });
    }
  };

  const setStatus = (b, status) => {
    if (status === 'rejected') {
      return setDialog({
        title: `Reject booking ${b.reference}?`,
        message: 'Let the customer know why you cannot take this request.',
        needText: true,
        inputLabel: 'Reason for rejecting',
        placeholder: 'e.g. Slot already full, outside service radius...',
        confirmLabel: 'Reject Request',
        tone: 'danger',
        onConfirm: (note) => run(() => api(`/bookings/${b._id}/status`, 'PATCH', { status, note }), 'Request rejected'),
      });
    }
    run(() => api(`/bookings/${b._id}/status`, 'PATCH', { status, note: '' }), 'Booking status updated');
  };

  const count = (s) => list.filter((b) => b.status === s).length;
  const activeCount = count('accepted') + count('on_the_way') + count('working');
  const earnings = list.filter((b) => b.status === 'completed').reduce((sum, b) => sum + (b.price || 0), 0);

  return (
    <div className="page-section">
      <div className="kpi-4-grid">
        <div className="kpi-stat-card"><div><span className="kpi-label">New Requests</span><strong className="kpi-val">{count('pending')}</strong><small className="kpi-sub warn">Awaiting reply</small></div><div className="kpi-ico amber">🕒</div></div>
        <div className="kpi-stat-card"><div><span className="kpi-label">Active Jobs</span><strong className="kpi-val">{activeCount}</strong><small className="kpi-sub">In progress</small></div><div className="kpi-ico blue">⚡</div></div>
        <div className="kpi-stat-card"><div><span className="kpi-label">Completed</span><strong className="kpi-val">{count('completed')}</strong><small className="kpi-sub ok">OTP verified</small></div><div className="kpi-ico green">✓</div></div>
        <div className="kpi-stat-card"><div><span className="kpi-label">Completed Earnings</span><strong className="kpi-val">{money(earnings)}</strong><small className="kpi-sub">{list.length} total</small></div><div className="kpi-ico purple">₹</div></div>
      </div>

      <Msg e={msg.e} ok={msg.ok} />
      <BookingFilterBar f={f} setF={setF} list={list} />

      {out.length === 0 && (
        <div className="empty-box">No bookings match your current view. New customer requests appear here automatically.</div>
      )}

      {out.map((b) => (
        <BookingCard
          key={b._id}
          b={b}
          role="worker"
          actions={
            <>
              {b.status === 'pending' && (
                <>
                  <button className="btn" onClick={() => setStatus(b, 'accepted')}>Accept Job</button>
                  <button className="btn bad" onClick={() => setStatus(b, 'rejected')}>Reject</button>
                </>
              )}
              {b.status === 'accepted' && (
                <>
                  <button className="btn alt" onClick={() => setStatus(b, 'on_the_way')}>Mark On The Way</button>
                  <button className="btn" onClick={() => setStatus(b, 'working')}>Start Work</button>
                </>
              )}
              {b.status === 'on_the_way' && (
                <button className="btn" onClick={() => setStatus(b, 'working')}>Start Work</button>
              )}
              {b.status === 'working' && <FinishBox b={b} run={run} />}
            </>
          }
        />
      ))}

      <DialogModal dialog={dialog} onClose={() => setDialog(null)} />
    </div>
  );
}
