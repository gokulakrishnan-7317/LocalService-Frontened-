import { useEffect, useMemo, useState } from 'react';
import { api } from '../api.js';
import { DISTRICTS, LOCALITIES } from '../districts.js';
import {
  BookingCard,
  BookingFilterBar,
  DialogModal,
  ICON,
  Msg,
  SLOTS,
  fmt,
  fmtShort,
  label,
  money,
  useBookingFilter,
} from './ui.jsx';

const EMPTY = {
  name: '',
  email: '',
  phone: '',
  password: '',
  category: '',
  district: '',
  area: '',
  experience: '',
  price: '',
  description: '',
};

const CHART_COLORS = ['#1d68f3', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6', '#06b6d4', '#f97316', '#64748b'];

function BookingsAreaChart({ bookings, range = 7 }) {
  const days = useMemo(() => {
    const arr = [];
    for (let i = range - 1; i >= 0; i--) {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - i);
      const key = d.toLocaleDateString('en-CA');
      const count = bookings.filter((b) => {
        const bd = new Date(b.createdAt || b.date);
        return !isNaN(bd) && bd.toLocaleDateString('en-CA') === key;
      }).length;
      arr.push({
        key,
        label: d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
        count,
      });
    }
    return arr;
  }, [bookings, range]);

  const maxVal = Math.max(5, ...days.map((d) => d.count));
  const W = 540;
  const H = 195;
  const padL = 34;
  const padR = 16;
  const padT = 16;
  const padB = 30;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const pts = days.map((d, i) => ({
    ...d,
    x: padL + (days.length > 1 ? (i / (days.length - 1)) * innerW : innerW / 2),
    y: padT + innerH - (d.count / maxVal) * innerH,
  }));

  const linePath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const areaPath = `${linePath} L ${pts[pts.length - 1].x} ${padT + innerH} L ${pts[0].x} ${padT + innerH} Z`;

  return (
    <div className="chart-wrap">
      <svg viewBox={`0 0 ${W} ${H}`} className="area-svg" role="img" aria-label="Bookings overview">
        <defs>
          <linearGradient id="areaCobalt" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1d68f3" stopOpacity="0.26" />
            <stop offset="100%" stopColor="#1d68f3" stopOpacity="0.01" />
          </linearGradient>
        </defs>
        {[0, 0.25, 0.5, 0.75, 1].map((t, idx) => {
          const y = padT + innerH - t * innerH;
          const val = Math.round(t * maxVal);
          return (
            <g key={idx}>
              <line x1={padL} y1={y} x2={W - padR} y2={y} stroke="#e2e8f0" strokeDasharray="3 3" />
              <text x={padL - 8} y={y + 4} textAnchor="end" fontSize="10" fill="#94a3b8">{val}</text>
            </g>
          );
        })}
        <path d={areaPath} fill="url(#areaCobalt)" />
        <path d={linePath} fill="none" stroke="#1d68f3" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
        {pts.map((p, idx) => (
          <g key={p.key}>
            <circle cx={p.x} cy={p.y} r="4.2" fill="#fff" stroke="#1d68f3" strokeWidth="2.4" />
            {(range <= 7 || idx % 5 === 0 || idx === pts.length - 1) && (
              <text x={p.x} y={H - 8} textAnchor="middle" fontSize="10" fill="#64748b">{p.label}</text>
            )}
            <title>{`${p.label}: ${p.count} bookings`}</title>
          </g>
        ))}
      </svg>
    </div>
  );
}

function TopServicesDonut({ bookings, cats }) {
  const items = useMemo(() => {
    const counts = {};
    bookings.forEach((b) => {
      const name = b.category?.name || 'Other';
      counts[name] = (counts[name] || 0) + 1;
    });
    const list = Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);
    if (list.length === 0 && cats.length > 0) {
      return cats.slice(0, 5).map((c, idx) => ({
        name: c.name,
        count: 0,
        pct: 0,
        color: CHART_COLORS[idx % CHART_COLORS.length],
      }));
    }
    const total = list.reduce((s, [, n]) => s + n, 0) || 1;
    return list.map(([name, count], idx) => ({
      name,
      count,
      pct: Math.round((count / total) * 100),
      color: CHART_COLORS[idx % CHART_COLORS.length],
    }));
  }, [bookings, cats]);

  const totalCount = items.reduce((s, x) => s + x.count, 0);
  const r = 42;
  const circ = 2 * Math.PI * r;
  let offset = 0;

  return (
    <div className="donut-layout">
      <svg viewBox="0 0 120 120" className="donut-svg" role="img" aria-label="Popular services breakdown">
        <circle cx="60" cy="60" r={r} fill="none" stroke="#e2e8f0" strokeWidth="16" />
        {totalCount > 0 &&
          items.map((item) => {
            const len = (item.count / totalCount) * circ;
            const seg = (
              <circle
                key={item.name}
                cx="60"
                cy="60"
                r={r}
                fill="none"
                stroke={item.color}
                strokeWidth="16"
                strokeDasharray={`${len} ${circ - len}`}
                strokeDashoffset={-offset}
                transform="rotate(-90 60 60)"
              />
            );
            offset += len;
            return seg;
          })}
        <text x="60" y="57" textAnchor="middle" fontSize="16" fontWeight="800" fill="#0f172a">
          {totalCount}
        </text>
        <text x="60" y="72" textAnchor="middle" fontSize="8.5" fill="#64748b">
          Bookings
        </text>
      </svg>

      <div className="donut-legend">
        {items.map((it) => (
          <div key={it.name} className="legend-row">
            <span className="legend-name">
              <i style={{ background: it.color }} />
              {it.name}
            </span>
            <b>{totalCount ? `${it.pct}%` : '0%'}</b>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminPanel({ user, onLogout }) {
  const [tab, setTab] = useState('dash');
  const [chartRange, setChartRange] = useState(7);
  const [ov, setOv] = useState(null);
  const [loadErr, setLoadErr] = useState('');
  const [workers, setWorkers] = useState([]);
  const [cats, setCats] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [notifs, setNotifs] = useState([]);
  const [f, setF] = useState(EMPTY);
  const [editId, setEditId] = useState(null);
  const [catName, setCatName] = useState('');
  const [msg, setMsg] = useState({});
  const [dialog, setDialog] = useState(null);
  const [wq, setWq] = useState('');
  const [wDist, setWDist] = useState('');
  const [wCat, setWCat] = useState('');
  const [uq, setUq] = useState('');
  const [calDate, setCalDate] = useState('');
  const [payFilter, setPayFilter] = useState('all');

  const [bf, setBf, filteredBookings] = useBookingFilter(bookings);

  // ALL useMemo hooks MUST stay above any early return!
  const calendarGroups = useMemo(() => {
    const map = {};
    bookings.forEach((b) => {
      const k = new Date(b.date).toLocaleDateString('en-CA');
      if (calDate && k !== calDate) return;
      if (!map[k]) map[k] = [];
      map[k].push(b);
    });
    return Object.entries(map).sort((a, b) => b[0].localeCompare(a[0]));
  }, [bookings, calDate]);

  const districtStats = useMemo(() => {
    const m = {};
    workers.forEach((w) => {
      const d = w.district || 'Unassigned';
      m[d] = (m[d] || 0) + 1;
    });
    return Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 8);
  }, [workers]);

  const load = async () => {
    if (document.hidden) return;
    try {
      setLoadErr('');
      const [o, w, c, b, n] = await Promise.all([
        api('/admin/overview'),
        api('/admin/workers'),
        api('/categories'),
        api('/bookings'),
        api('/notifications').catch(() => []),
      ]);
      setOv(o);
      setWorkers(Array.isArray(w) ? w : []);
      setCats(Array.isArray(c) ? c : []);
      setBookings(Array.isArray(b) ? b : []);
      setNotifs(Array.isArray(n) ? n : []);
    } catch (e) {
      setLoadErr(e.message || 'Failed to load admin workspace');
    }
  };

  useEffect(() => {
    load();
    const t = setInterval(load, 15000);
    return () => clearInterval(t);
  }, []);

  const run = async (fn, ok) => {
    try {
      await fn();
      setMsg({ ok });
      await load();
      return true;
    } catch (x) {
      setMsg({ e: x.message });
      return false;
    }
  };

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const saveWorker = async (e) => {
    e.preventDefault();
    const body = {
      ...f,
      price: +f.price,
      experience: f.experience === '' ? undefined : +f.experience,
    };
    const ok = await run(
      () => (editId ? api('/admin/workers/' + editId, 'PUT', body) : api('/admin/workers', 'POST', body)),
      editId ? 'Professional updated successfully' : 'Professional account created'
    );
    if (ok) {
      setF(EMPTY);
      setEditId(null);
    }
  };

  const askCancelBooking = (b) => {
    setDialog({
      title: `Cancel booking ${b.reference}?`,
      message: `Both ${b.user?.name || 'Customer'} and ${b.worker?.name || 'Pro'} will be notified.`,
      needText: true,
      inputLabel: 'Cancellation reason',
      placeholder: 'e.g. Worker unavailable, customer requested reschedule...',
      confirmLabel: 'Cancel Booking',
      tone: 'warn',
      onConfirm: (note) => run(() => api(`/bookings/${b._id}/status`, 'PATCH', { status: 'cancelled', note }), 'Booking cancelled'),
    });
  };

  const askDeleteBooking = (b) => {
    setDialog({
      title: `Delete booking ${b.reference}?`,
      message: 'This permanently removes the booking and its review from the system.',
      confirmLabel: 'Delete Booking',
      tone: 'danger',
      onConfirm: () => run(() => api('/admin/bookings/' + b._id, 'DELETE'), 'Booking deleted'),
    });
  };

  const askDeleteAllBookings = () => {
    setDialog({
      title: `Delete all ${bookings.length} bookings?`,
      message: 'This action cannot be undone and clears all bookings and reviews.',
      matchText: 'DELETE',
      inputLabel: 'Type DELETE to confirm',
      placeholder: 'DELETE',
      confirmLabel: 'Delete All',
      tone: 'danger',
      onConfirm: () => run(() => api('/admin/bookings', 'DELETE', { confirm: 'DELETE' }), 'All bookings deleted'),
    });
  };

  const askDeleteWorker = (w) => {
    setDialog({
      title: `Remove ${w.name}?`,
      message: 'This deletes the professional account along with all their bookings and reviews.',
      confirmLabel: 'Delete Professional',
      tone: 'danger',
      onConfirm: () => run(() => api('/admin/workers/' + w._id, 'DELETE'), 'Professional removed'),
    });
  };

  const S = ov?.byStatus || {};
  const todayIso = new Date().toLocaleDateString('en-CA');
  const todayBookingsCount = bookings.filter((b) => {
    const d = new Date(b.date);
    return !isNaN(d) && d.toLocaleDateString('en-CA') === todayIso;
  }).length;
  const completionRate = ov?.bookings ? Math.round(((S.completed || 0) / ov.bookings) * 100) : 0;

  const upcomingBookings = bookings
    .filter((b) => ['pending', 'accepted', 'on_the_way', 'working'].includes(b.status))
    .slice(0, 5);
  const recentBookings = bookings.slice(0, 5);

  const filteredWorkers = workers.filter((w) => {
    if (wDist && w.district !== wDist) return false;
    if (wCat && w.category?._id !== wCat) return false;
    if (wq.trim()) {
      const q = wq.trim().toLowerCase();
      const hay = [w.name, w.email, w.phone, w.district, w.area, w.category?.name].filter(Boolean).join(' ').toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const filteredUsers = (ov?.users || []).filter((u) => {
    if (!uq.trim()) return true;
    const q = uq.trim().toLowerCase();
    return [u.name, u.email, u.phone].filter(Boolean).join(' ').toLowerCase().includes(q);
  });

  const paymentRows = bookings.filter((b) => {
    if (payFilter === 'paid') return b.status === 'completed';
    if (payFilter === 'pending') return ['pending', 'accepted', 'on_the_way', 'working'].includes(b.status);
    return true;
  });

  const unreadNotifs = notifs.filter((n) => !n.read).length;
  const districtLocalities = LOCALITIES[f.district] || [];

  const NAV_ITEMS = [
    ['dash', '📊', 'Dashboard'],
    ['bookings', '📅', 'Bookings', bookings.length],
    ['calendar', '🗓️', 'Calendar'],
    ['users', '👥', 'Customers', ov?.users?.length || 0],
    ['categories', '🏷️', 'Services', cats.length],
    ['workers', '🧰', 'Staff / Pros', workers.length],
    ['payments', '💳', 'Payments'],
    ['reports', '📈', 'Reports'],
    ['notifs', '🔔', 'Notifications', unreadNotifs || undefined],
    ['settings', '⚙️', 'Settings'],
  ];

  const TITLES = {
    dash: 'Dashboard',
    bookings: 'Bookings Management',
    calendar: 'Schedule Calendar',
    users: 'Customers Directory',
    categories: 'Service Categories',
    workers: 'Staff & Service Professionals',
    payments: 'Payments & Ledger',
    reports: 'Reports & Analytics',
    notifs: 'System Notifications',
    settings: 'Platform Settings',
  };

  return (
    <div className="suite-shell">
      <aside className="suite-sidebar">
        <div className="suite-brand">
          <span className="brand-mark sm">N</span>
          <div>
            <strong>NearbyPro</strong>
            <small>Admin Control</small>
          </div>
        </div>

        <nav className="suite-nav">
          {NAV_ITEMS.map(([k, ic, title, count]) => (
            <button
              key={k}
              className={`suite-nav-btn ${tab === k ? 'on' : ''}`}
              onClick={() => { setTab(k); setMsg({}); }}
            >
              <span><span className="nav-ic">{ic}</span> {title}</span>
              {count !== undefined && <span className="navy-badge">{count}</span>}
            </button>
          ))}
        </nav>

        <div className="suite-sidebar-foot">
          <div className="mut-xs" style={{ color: '#94a3b8' }}>Admin Session</div>
          <div style={{ fontSize: '.8rem', fontWeight: 600, color: '#e2e8f0', wordBreak: 'break-all', marginBottom: '.55rem' }}>
            {user?.email || 'admin@local.com'}
          </div>
          {onLogout && (
            <button type="button" className="suite-logout-btn" onClick={onLogout}>
              🚪 Log out
            </button>
          )}
        </div>
      </aside>

      <div className="suite-main">
        <header className="suite-topbar">
          <div>
            <h1 className="suite-page-title">{TITLES[tab]}</h1>
          </div>

          <div className="row">
            <input
              className="adm-quick-search"
              placeholder="Search bookings, ref, pros..."
              value={bf.q}
              onChange={(e) => {
                setBf({ ...bf, q: e.target.value });
                if (tab !== 'bookings') setTab('bookings');
              }}
            />
            <button type="button" className="btn alt" onClick={load} title="Refresh data">
              ↻ Sync
            </button>
            <button type="button" className="btn" onClick={() => setTab('workers')}>
              + Add Staff
            </button>
            <button type="button" className="icon-btn" onClick={() => setTab('notifs')} aria-label="Notifications">
              🔔{unreadNotifs > 0 && <span className="notif-badge">{unreadNotifs}</span>}
            </button>
            <div className="adm-user-pill">
              <span className="adm-user-dot">A</span>
              <span>{user?.name || 'Admin'}</span>
            </div>
          </div>
        </header>

        <div className="suite-body">
          {loadErr && (
            <div className="alert err">
              <span>⚠</span>
              <span style={{ flex: 1 }}>{loadErr}</span>
              <button type="button" className="btn alt" onClick={load}>Retry</button>
            </div>
          )}
          <Msg e={msg.e} ok={msg.ok} />

          {!ov && !loadErr ? (
            <div className="panel">Loading dashboard metrics and bookings…</div>
          ) : null}

          {ov && tab === 'dash' && (
            <>
              <div className="kpi-4-grid">
                <div className="kpi-stat-card">
                  <div>
                    <span className="kpi-label">Total Bookings</span>
                    <strong className="kpi-val">{ov.bookings}</strong>
                    <small className="kpi-sub ok">▲ {completionRate}% completion rate</small>
                  </div>
                  <div className="kpi-ico blue">📅</div>
                </div>
                <div className="kpi-stat-card">
                  <div>
                    <span className="kpi-label">Revenue</span>
                    <strong className="kpi-val">{money(ov.completedRevenue)}</strong>
                    <small className="kpi-sub ok">+{money(ov.pipelineRevenue)} in pipeline</small>
                  </div>
                  <div className="kpi-ico green">₹</div>
                </div>
                <div className="kpi-stat-card">
                  <div>
                    <span className="kpi-label">Today&apos;s Bookings</span>
                    <strong className="kpi-val">{todayBookingsCount}</strong>
                    <small className="kpi-sub warn">{S.pending || 0} pending approval</small>
                  </div>
                  <div className="kpi-ico amber">🕒</div>
                </div>
                <div className="kpi-stat-card">
                  <div>
                    <span className="kpi-label">Customers</span>
                    <strong className="kpi-val">{ov.users?.length || 0}</strong>
                    <small className="kpi-sub ok">{ov.workers} active staff/pros</small>
                  </div>
                  <div className="kpi-ico purple">👥</div>
                </div>
              </div>

              <div className="dash-row-main">
                <div className="panel">
                  <div className="row between" style={{ marginBottom: '.6rem' }}>
                    <h3 style={{ margin: 0 }}>Bookings Overview</h3>
                    <div className="row" style={{ gap: '.35rem' }}>
                      <button type="button" className={`mini-tab ${chartRange === 7 ? 'on' : ''}`} onClick={() => setChartRange(7)}>
                        7 Days
                      </button>
                      <button type="button" className={`mini-tab ${chartRange === 30 ? 'on' : ''}`} onClick={() => setChartRange(30)}>
                        This Month
                      </button>
                    </div>
                  </div>
                  <BookingsAreaChart bookings={bookings} range={chartRange} />
                </div>

                <div className="panel">
                  <div className="row between" style={{ marginBottom: '.7rem' }}>
                    <h3 style={{ margin: 0 }}>Upcoming Bookings</h3>
                    <button type="button" className="btn-link" onClick={() => setTab('calendar')}>View All</button>
                  </div>
                  {upcomingBookings.length === 0 ? (
                    <p className="mut-text">No active or pending bookings right now.</p>
                  ) : (
                    <div className="mini-list">
                      {upcomingBookings.map((b) => (
                        <div key={b._id} className="mini-row">
                          <div className="mini-time">
                            <b>{b.timeSlot?.split('-')[0] || 'Slot'}</b>
                            <small>{fmtShort(b.date)}</small>
                          </div>
                          <div className="mini-mid">
                            <b>{b.user?.name || 'Customer'}</b>
                            <span>{b.category?.name || 'Service'} · {b.worker?.name || 'Pro'}</span>
                          </div>
                          <span className={`pill st-${b.status}`}>{label(b.status)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="dash-row-bottom">
                <div className="panel">
                  <h3 style={{ marginBottom: '.8rem' }}>Popular Services</h3>
                  <TopServicesDonut bookings={bookings} cats={cats} />
                </div>

                <div className="panel">
                  <div className="row between" style={{ marginBottom: '.7rem' }}>
                    <h3 style={{ margin: 0 }}>Recent Bookings</h3>
                    <button type="button" className="btn-link" onClick={() => setTab('bookings')}>View All</button>
                  </div>
                  {recentBookings.length === 0 ? (
                    <p className="mut-text">No bookings recorded yet.</p>
                  ) : (
                    <div className="mini-list">
                      {recentBookings.map((b) => (
                        <div key={b._id} className="mini-row">
                          <span className="mono ref-badge">{b.reference}</span>
                          <div className="mini-mid">
                            <b>{b.user?.name || 'Customer'}</b>
                            <span>{b.category?.name} · {b.worker?.name}</span>
                          </div>
                          <div style={{ textAlign: 'right' }}>
                            <b>{money(b.price)}</b>
                            <div>
                              <span className={`pill ${b.status === 'completed' ? 'st-completed' : 'st-pending'}`}>
                                {b.status === 'completed' ? 'Paid' : label(b.status)}
                              </span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}

          {ov && tab === 'bookings' && (
            <>
              <BookingFilterBar f={bf} setF={setBf} list={bookings} admin workers={workers} cats={cats} />
              <div className="row between" style={{ marginBottom: '.9rem' }}>
                <span className="mut-text">Showing {filteredBookings.length} of {bookings.length} bookings</span>
                {bookings.length > 0 && (
                  <button className="btn bad" onClick={askDeleteAllBookings}>Delete All Bookings</button>
                )}
              </div>
              {filteredBookings.length === 0 && <div className="empty-box">No bookings match your active filters.</div>}
              {filteredBookings.map((b) => (
                <BookingCard
                  key={b._id}
                  b={b}
                  role="admin"
                  actions={
                    <>
                      {['pending', 'accepted', 'on_the_way'].includes(b.status) && (
                        <button className="btn alt" onClick={() => askCancelBooking(b)}>Cancel</button>
                      )}
                      <button className="btn bad" onClick={() => askDeleteBooking(b)}>Delete</button>
                    </>
                  }
                />
              ))}
            </>
          )}

          {ov && tab === 'calendar' && (
            <>
              <div className="panel row between">
                <div>
                  <h3 style={{ margin: 0 }}>Daily Schedule View</h3>
                  <span className="mut-text">Inspect booked slots across all professionals by date.</span>
                </div>
                <div className="row">
                  <input type="date" value={calDate} onChange={(e) => setCalDate(e.target.value)} style={{ width: 'auto' }} />
                  {calDate && <button type="button" className="btn alt" onClick={() => setCalDate('')}>All Dates</button>}
                </div>
              </div>

              {calendarGroups.length === 0 ? (
                <div className="empty-box">No bookings scheduled for the selected date.</div>
              ) : (
                calendarGroups.map(([dateKey, items]) => (
                  <div key={dateKey} className="panel">
                    <div className="row between" style={{ marginBottom: '.85rem' }}>
                      <h3 style={{ margin: 0 }}>📅 {fmt(dateKey)}</h3>
                      <span className="pill">{items.length} {items.length === 1 ? 'appointment' : 'appointments'}</span>
                    </div>
                    <div className="cal-slots-grid">
                      {SLOTS.map((slot) => {
                        const slotItems = items.filter((i) => i.timeSlot === slot);
                        return (
                          <div key={slot} className="cal-slot-col">
                            <div className="cal-slot-head">{slot}</div>
                            {slotItems.length === 0 ? (
                              <div className="mut-xs" style={{ padding: '.5rem 0' }}>Open</div>
                            ) : (
                              slotItems.map((b) => (
                                <div key={b._id} className="cal-item">
                                  <div className="row between">
                                    <b>{b.worker?.name}</b>
                                    <span className={`pill st-${b.status}`}>{label(b.status)}</span>
                                  </div>
                                  <div className="mut-xs">{b.category?.name} · {b.user?.name}</div>
                                  <div className="mono mut-xs">{b.reference}</div>
                                </div>
                              ))
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))
              )}
            </>
          )}

          {ov && tab === 'workers' && (
            <>
              <form className="panel" onSubmit={saveWorker}>
                <div className="row between" style={{ marginBottom: '.6rem' }}>
                  <h3 style={{ margin: 0 }}>{editId ? 'Edit Professional Profile' : 'Onboard New Service Professional'}</h3>
                  {editId && (
                    <button type="button" className="btn alt" onClick={() => { setEditId(null); setF(EMPTY); }}>
                      Cancel Edit
                    </button>
                  )}
                </div>
                <div className="grid2">
                  <div className="field"><label>Full Name</label><input required value={f.name} onChange={set('name')} /></div>
                  <div className="field"><label>Login Email</label><input type="email" required value={f.email} onChange={set('email')} /></div>
                  <div className="field"><label>Mobile Number</label><input required value={f.phone || ''} onChange={set('phone')} /></div>
                  <div className="field"><label>{editId ? 'New Password (optional)' : 'Password'}</label><input type="password" minLength={6} required={!editId} value={f.password || ''} onChange={set('password')} /></div>
                  <div className="field">
                    <label>Category</label>
                    <select required value={f.category} onChange={set('category')}>
                      <option value="" disabled>Choose category</option>
                      {cats.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
                    </select>
                  </div>
                  <div className="field"><label>Visit Charge (₹)</label><input type="number" min="0" required value={f.price} onChange={set('price')} /></div>
                  <div className="field"><label>Experience (years)</label><input type="number" min="0" value={f.experience ?? ''} onChange={set('experience')} /></div>
                  <div className="field">
                    <label>District</label>
                    <select required value={f.district || ''} onChange={set('district')}>
                      <option value="" disabled>Choose district</option>
                      {DISTRICTS.map((d) => <option key={d}>{d}</option>)}
                    </select>
                  </div>
                </div>
                <div className="field">
                  <label>Service Area / Locality</label>
                  <input placeholder="e.g. RS Puram, Pollachi, Anna Nagar" value={f.area || ''} onChange={set('area')} />
                  {districtLocalities.length > 0 && (
                    <div className="chip-wrap" style={{ marginTop: '.45rem' }}>
                      {districtLocalities.map((loc) => (
                        <button key={loc} type="button" className={`mini-tab ${f.area === loc ? 'on' : ''}`} onClick={() => setF({ ...f, area: loc })}>
                          {loc}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <div className="field">
                  <label>Bio &amp; Specialties</label>
                  <textarea rows={2} value={f.description || ''} onChange={set('description')} />
                </div>
                <div className="row end" style={{ marginTop: '1rem' }}>
                  <button className="btn">{editId ? 'Save Changes' : 'Create Professional'}</button>
                </div>
              </form>

              <div className="panel filter-panel">
                <div className="filters-grid">
                  <input placeholder="Search pro by name, email, area..." value={wq} onChange={(e) => setWq(e.target.value)} />
                  <select value={wDist} onChange={(e) => setWDist(e.target.value)}>
                    <option value="">All districts</option>
                    {DISTRICTS.map((d) => <option key={d} value={d}>{d}</option>)}
                  </select>
                  <select value={wCat} onChange={(e) => setWCat(e.target.value)}>
                    <option value="">All categories</option>
                    {cats.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
                  </select>
                </div>
              </div>

              {filteredWorkers.length === 0 && <div className="empty-box">No professionals match these filters.</div>}
              {filteredWorkers.map((w) => (
                <div className="admin-item" key={w._id}>
                  <div className="row">
                    <div className="avatar sm">{ICON[w.category?.name] || '🔧'}</div>
                    <div>
                      <div className="row" style={{ gap: '.45rem' }}>
                        <h3 style={{ margin: 0 }}>{w.name}</h3>
                        {w.active === false ? <span className="pill off">Inactive</span> : <span className="pill st-accepted">Active</span>}
                      </div>
                      <div className="mut-text">
                        {w.category?.name} · 📍 {[w.area, w.district].filter(Boolean).join(', ') || '⚠ No district'} · {money(w.price)} · {w.ratingCount ? `★ ${w.avgRating}` : 'New'}
                      </div>
                      <div className="mut-xs">📞 {w.phone} · ✉ {w.email} · {bookings.filter((b) => b.worker?._id === w._id).length} jobs</div>
                    </div>
                  </div>
                  <div className="row">
                    <button className="btn alt" onClick={() => { setBf({ ...bf, worker: w._id }); setTab('bookings'); }}>Jobs</button>
                    <button className="btn alt" onClick={() => { setEditId(w._id); setF({ ...EMPTY, ...w, password: '', category: w.category?._id || '' }); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Edit</button>
                    <button className="btn alt" onClick={() => run(() => api(`/admin/workers/${w._id}/active`, 'PATCH', { active: w.active === false }), 'Status updated')}>
                      {w.active === false ? 'Activate' : 'Pause'}
                    </button>
                    <button className="btn bad" onClick={() => askDeleteWorker(w)}>Delete</button>
                  </div>
                </div>
              ))}
            </>
          )}

          {ov && tab === 'categories' && (
            <>
              <form
                className="panel row"
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (await run(() => api('/admin/categories', 'POST', { name: catName }), 'Category added')) setCatName('');
                }}
              >
                <input placeholder="New service category (e.g. Carpentry, Landscaping)" required value={catName} onChange={(e) => setCatName(e.target.value)} style={{ flex: 1 }} />
                <button className="btn">Add Category</button>
              </form>
              {cats.map((c) => (
                <div className="admin-item" key={c._id}>
                  <div className="row">
                    <span style={{ fontSize: '1.3rem' }}>{ICON[c.name] || '🔧'}</span>
                    <b>{c.name}</b>
                    <span className="badge-count">{workers.filter((w) => w.category?._id === c._id).length} pros</span>
                  </div>
                  <button className="btn bad" onClick={() => run(() => api('/admin/categories/' + c._id, 'DELETE'), 'Category deleted')}>
                    Delete
                  </button>
                </div>
              ))}
            </>
          )}

          {ov && tab === 'users' && (
            <>
              <div className="panel">
                <input placeholder="Search customer by name, email or mobile..." value={uq} onChange={(e) => setUq(e.target.value)} />
              </div>
              {filteredUsers.length === 0 && <div className="empty-box">No customers found.</div>}
              {filteredUsers.map((u) => {
                const bCount = bookings.filter((b) => b.user?._id === u._id).length;
                return (
                  <div className="admin-item" key={u._id}>
                    <div className="row">
                      <div className="init-avatar">{(u.name || 'U')[0].toUpperCase()}</div>
                      <div>
                        <b>{u.name}</b>
                        <div className="mut-text">📞 {u.phone || '-'} · ✉ {u.email}</div>
                      </div>
                    </div>
                    <div className="row">
                      <span className="pill">{bCount} {bCount === 1 ? 'booking' : 'bookings'}</span>
                      <span className="mut-xs">Joined {fmt(u.createdAt)}</span>
                    </div>
                  </div>
                );
              })}
            </>
          )}

          {ov && tab === 'payments' && (
            <>
              <div className="kpi-4-grid">
                <div className="kpi-stat-card">
                  <div>
                    <span className="kpi-label">Collected (OTP Verified)</span>
                    <strong className="kpi-val">{money(ov.completedRevenue)}</strong>
                    <small className="kpi-sub ok">{S.completed || 0} settled bookings</small>
                  </div>
                  <div className="kpi-ico green">✓</div>
                </div>
                <div className="kpi-stat-card">
                  <div>
                    <span className="kpi-label">Pending Collection</span>
                    <strong className="kpi-val">{money(ov.pipelineRevenue)}</strong>
                    <small className="kpi-sub warn">Active &amp; pending jobs</small>
                  </div>
                  <div className="kpi-ico amber">💳</div>
                </div>
              </div>

              <div className="panel">
                <div className="row between" style={{ marginBottom: '.85rem' }}>
                  <h3 style={{ margin: 0 }}>Transaction Ledger</h3>
                  <div className="row">
                    {[['all', 'All'], ['paid', 'Paid'], ['pending', 'Pending']].map(([k, title]) => (
                      <button key={k} type="button" className={`mini-tab ${payFilter === k ? 'on' : ''}`} onClick={() => setPayFilter(k)}>
                        {title}
                      </button>
                    ))}
                  </div>
                </div>
                {paymentRows.length === 0 ? (
                  <p className="mut-text">No transactions in this filter.</p>
                ) : (
                  <div className="mini-list">
                    {paymentRows.map((b) => (
                      <div key={b._id} className="mini-row">
                        <span className="mono ref-badge">{b.reference}</span>
                        <div className="mini-mid">
                          <b>{b.user?.name} → {b.worker?.name}</b>
                          <span>{b.category?.name} · {fmt(b.date)} · {b.timeSlot}</span>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <b>{money(b.price)}</b>
                          <div>
                            <span className={`pill ${b.status === 'completed' ? 'st-completed' : ['cancelled', 'rejected'].includes(b.status) ? 'st-cancelled' : 'st-pending'}`}>
                              {b.status === 'completed' ? 'Paid' : ['cancelled', 'rejected'].includes(b.status) ? 'Void' : 'Pending'}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

          {ov && tab === 'reports' && (
            <>
              <div className="kpi-4-grid">
                <div className="kpi-stat-card">
                  <div>
                    <span className="kpi-label">Completed Revenue</span>
                    <strong className="kpi-val">{money(ov.completedRevenue)}</strong>
                    <small className="kpi-sub ok">Verified jobs</small>
                  </div>
                  <div className="kpi-ico green">₹</div>
                </div>
                <div className="kpi-stat-card">
                  <div>
                    <span className="kpi-label">Pipeline Value</span>
                    <strong className="kpi-val">{money(ov.pipelineRevenue)}</strong>
                    <small className="kpi-sub">In progress &amp; pending</small>
                  </div>
                  <div className="kpi-ico blue">📈</div>
                </div>
                <div className="kpi-stat-card">
                  <div>
                    <span className="kpi-label">Completion Rate</span>
                    <strong className="kpi-val">{completionRate}%</strong>
                    <small className="kpi-sub">{S.completed || 0} of {ov.bookings}</small>
                  </div>
                  <div className="kpi-ico amber">★</div>
                </div>
                <div className="kpi-stat-card">
                  <div>
                    <span className="kpi-label">Active Pros</span>
                    <strong className="kpi-val">{workers.filter((w) => w.active !== false).length}</strong>
                    <small className="kpi-sub">{ov.workers} total onboarded</small>
                  </div>
                  <div className="kpi-ico blue">🧰</div>
                </div>
              </div>

              <div className="dash-row-bottom">
                <div className="panel">
                  <h3 style={{ marginBottom: '.8rem' }}>Top Districts by Professionals</h3>
                  <div className="report-bars">
                    {districtStats.map(([d, n]) => (
                      <div key={d} className="report-bar-row">
                        <span>{d}</span>
                        <div className="bar-track"><div className="bar-fill blue" style={{ width: `${Math.min(100, (n / Math.max(1, workers.length)) * 100)}%` }} /></div>
                        <b>{n}</b>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="panel">
                  <h3 style={{ marginBottom: '.8rem' }}>Service Category Share</h3>
                  <TopServicesDonut bookings={bookings} cats={cats} />
                </div>
              </div>
            </>
          )}

          {ov && tab === 'notifs' && (
            <div className="panel">
              <div className="row between" style={{ marginBottom: '.85rem' }}>
                <h3 style={{ margin: 0 }}>Activity &amp; Alerts</h3>
                {unreadNotifs > 0 && (
                  <button
                    type="button"
                    className="btn alt"
                    onClick={() => run(() => api('/notifications/read', 'POST'), 'Marked all notifications as read')}
                  >
                    Mark all read
                  </button>
                )}
              </div>
              {notifs.length === 0 ? (
                <p className="mut-text">No notifications yet.</p>
              ) : (
                <div className="mini-list">
                  {notifs.map((n) => (
                    <div key={n._id} className={`mini-row ${n.read ? '' : 'unread-row'}`}>
                      <div className="mini-mid">
                        <b>{n.subject}</b>
                        <span>{n.text}</span>
                      </div>
                      <small className="mut-xs">{fmt(n.createdAt)}</small>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {ov && tab === 'settings' && (
            <div className="panel">
              <h3>Platform Configuration</h3>
              <div className="booking-details" style={{ marginTop: '.8rem' }}>
                <div>
                  <span className="detail-label">Administrator Account</span>
                  <p><b>{user?.name || 'Admin'}</b> · {user?.email || 'admin@local.com'}</p>
                </div>
                <div>
                  <span className="detail-label">Coverage Area</span>
                  <p>38 Districts across Tamil Nadu with GPS &amp; Locality matching</p>
                </div>
                <div>
                  <span className="detail-label">Completion Security</span>
                  <p>4-Digit Customer OTP Verification (Max 5 attempts)</p>
                </div>
                <div>
                  <span className="detail-label">Active Catalog</span>
                  <p>{cats.length} Service Categories · {workers.length} Service Pros</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <DialogModal dialog={dialog} onClose={() => setDialog(null)} />
    </div>
  );
}
