import { useEffect, useState } from 'react';

export const SLOTS = ['09:00-11:00', '11:00-13:00', '14:00-16:00', '16:00-18:00'];
export const SLOT_LABELS = {
  '09:00-11:00': 'Morning · 9 AM – 11 AM',
  '11:00-13:00': 'Midday · 11 AM – 1 PM',
  '14:00-16:00': 'Afternoon · 2 PM – 4 PM',
  '16:00-18:00': 'Evening · 4 PM – 6 PM',
};

export const ICON = {
  Electrician: '⚡',
  Plumber: '🚰',
  Carpenter: '🪚',
  Painter: '🎨',
  'AC Repair': '❄️',
  Cleaning: '🧹',
  'Appliance Repair': '🔌',
  'Pest Control': '🛡️',
  'CCTV Installation': '📹',
  Gardener: '🌿',
  'Home Cook': '🍳',
  'Car Wash': '🚗',
  Locksmith: '🔑',
  'RO Service': '💧',
  'Home Salon': '✂️',
  'Moving & Packing': '📦',
  'Solar Service': '☀️',
  'Roofing & Waterproofing': '🏠',
};
export const getIcon = (name = '') => {
  if (ICON[name]) return ICON[name];
  const n = name.toLowerCase();
  if (n.includes('cctv') || n.includes('camera')) return '📹';
  if (n.includes('garden') || n.includes('lawn')) return '🌿';
  if (n.includes('cook') || n.includes('chef')) return '🍳';
  if (n.includes('clean')) return '🧹';
  if (n.includes('electr')) return '⚡';
  if (n.includes('plumb')) return '🚰';
  if (n.includes('paint')) return '🎨';
  if (n.includes('carpent')) return '🪚';
  if (n.includes('ac') || n.includes('cool')) return '❄️';
  if (n.includes('pest')) return '🛡️';
  if (n.includes('car') || n.includes('auto')) return '🚗';
  if (n.includes('water') || n.includes('ro')) return '💧';
  return '🔧';
};

export const ST = ['pending', 'accepted', 'on_the_way', 'working', 'completed', 'rejected', 'cancelled'];
export const FLOW_STEPS = [
  { key: 'pending', label: 'Requested' },
  { key: 'accepted', label: 'Accepted' },
  { key: 'on_the_way', label: 'On the way' },
  { key: 'working', label: 'In progress' },
  { key: 'completed', label: 'Completed' },
];

export const label = (s) => (s || '').replace(/_/g, ' ');
export const fmt = (d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
export const fmtShort = (d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
export const money = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

export function Stars({ n = 0 }) {
  const full = Math.round(Number(n) || 0);
  return (
    <span className="stars" aria-label={`${n} out of 5 stars`}>
      {'★'.repeat(full)}
      <span className="stars-dim">{'★'.repeat(Math.max(0, 5 - full))}</span>
    </span>
  );
}

export function Msg({ e, ok }) {
  if (e) return <div className="alert err" role="alert"><span>⚠</span><span>{e}</span></div>;
  if (ok) return <div className="alert ok" role="status"><span>✓</span><span>{ok}</span></div>;
  return null;
}

export function Modal({ onClose, wide, children }) {
  useEffect(() => {
    const k = (e) => e.key === 'Escape' && onClose();
    addEventListener('keydown', k);
    document.body.style.overflow = 'hidden';
    return () => {
      removeEventListener('keydown', k);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`modal ${wide ? 'modal-wide' : ''}`} role="dialog" aria-modal="true">
        <button type="button" className="modal-close" onClick={onClose} aria-label="Close">✕</button>
        {children}
      </div>
    </div>
  );
}

export function DialogModal({ dialog, onClose }) {
  const [val, setVal] = useState('');
  useEffect(() => { setVal(''); }, [dialog]);
  if (!dialog) return null;

  const submit = (e) => {
    e.preventDefault();
    if (dialog.needText && !val.trim()) return;
    if (dialog.matchText && val.trim() !== dialog.matchText) return;
    dialog.onConfirm(val.trim());
    onClose();
  };

  const disabled =
    (dialog.needText && !val.trim()) ||
    (dialog.matchText && val.trim() !== dialog.matchText);

  return (
    <Modal onClose={onClose}>
      <form onSubmit={submit} className="dialog-form">
        <div className={`dialog-icon ${dialog.tone || 'warn'}`}>{dialog.tone === 'danger' ? '🗑' : '💬'}</div>
        <h3>{dialog.title}</h3>
        {dialog.message && <p className="mut-text">{dialog.message}</p>}
        {(dialog.needText || dialog.matchText) && (
          <div className="field">
            <label>{dialog.inputLabel || 'Enter details'}</label>
            <input
              autoFocus
              required
              placeholder={dialog.placeholder || ''}
              value={val}
              onChange={(e) => setVal(e.target.value)}
            />
          </div>
        )}
        <div className="row end" style={{ marginTop: '1.2rem' }}>
          <button type="button" className="btn alt" onClick={onClose}>Cancel</button>
          <button className={`btn ${dialog.tone === 'danger' ? 'bad' : ''}`} disabled={disabled}>
            {dialog.confirmLabel || 'Confirm'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function StatusStepper({ status }) {
  if (status === 'cancelled' || status === 'rejected') {
    return (
      <div className="stepper-cancelled">
        <span className={`pill st-${status}`}>{label(status)}</span>
        <span className="mut-text">This booking is closed and no longer active.</span>
      </div>
    );
  }
  const idx = FLOW_STEPS.findIndex((s) => s.key === status);
  return (
    <div className="stepper" aria-label="Booking progress">
      {FLOW_STEPS.map((s, i) => {
        const done = i < idx || status === 'completed';
        const active = i === idx && status !== 'completed';
        return (
          <div key={s.key} className={`step ${done ? 'done' : ''} ${active ? 'active' : ''}`}>
            <div className="step-dot">{done ? '✓' : i + 1}</div>
            <span>{s.label}</span>
          </div>
        );
      })}
    </div>
  );
}

export function useBookingFilter(list) {
  const [f, setF] = useState({ status: '', q: '', cat: '', worker: '', slot: '', from: '', to: '', sort: 'newest' });
  const text = f.q.trim().toLowerCase();

  const filtered = list
    .filter((b) => {
      if (f.status === 'active') {
        if (!['pending', 'accepted', 'on_the_way', 'working'].includes(b.status)) return false;
      } else if (f.status === 'closed') {
        if (!['rejected', 'cancelled'].includes(b.status)) return false;
      } else if (f.status && b.status !== f.status) {
        return false;
      }
      if (f.cat && b.category?._id !== f.cat) return false;
      if (f.worker && b.worker?._id !== f.worker) return false;
      if (f.slot && b.timeSlot !== f.slot) return false;
      if (f.from && new Date(b.date) < new Date(f.from)) return false;
      if (f.to && new Date(b.date) > new Date(f.to + 'T23:59:59Z')) return false;
      if (text) {
        const hay = [b.reference, b.worker?.name, b.user?.name, b.address, b.issue, b.category?.name]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(text)) return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (f.sort === 'date_asc') return new Date(a.date) - new Date(b.date);
      if (f.sort === 'price_desc') return (b.price || 0) - (a.price || 0);
      return new Date(b.createdAt) - new Date(a.createdAt);
    });

  return [f, setF, filtered];
}

export function BookingFilterBar({ f, setF, list = [], admin, workers = [], cats = [] }) {
  const s = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const countStatus = (key) => {
    if (!key) return list.length;
    if (key === 'active') return list.filter((b) => ['pending', 'accepted', 'on_the_way', 'working'].includes(b.status)).length;
    if (key === 'closed') return list.filter((b) => ['rejected', 'cancelled'].includes(b.status)).length;
    return list.filter((b) => b.status === key).length;
  };
  const hasFilters = f.status || f.q || f.cat || f.worker || f.slot || f.from || f.to || f.sort !== 'newest';

  return (
    <div className="panel filter-panel">
      <div className="status-tabs">
        {[
          ['', 'All'],
          ['pending', 'Pending'],
          ['active', 'In Progress'],
          ['completed', 'Completed'],
          ['closed', 'Cancelled / Rejected'],
        ].map(([k, title]) => (
          <button
            key={k}
            type="button"
            className={`status-tab ${f.status === k ? 'on' : ''}`}
            onClick={() => setF({ ...f, status: k })}
          >
            {title} <span className="badge-count">{countStatus(k)}</span>
          </button>
        ))}
      </div>
      <div className="filters-grid">
        <input placeholder="Search ref, name, address, issue..." value={f.q} onChange={s('q')} aria-label="Search bookings" />
        <select value={f.slot} onChange={s('slot')} aria-label="Time slot">
          <option value="">All time slots</option>
          {SLOTS.map((x) => <option key={x} value={x}>{x}</option>)}
        </select>
        {admin && (
          <>
            <select value={f.cat} onChange={s('cat')} aria-label="Category">
              <option value="">All categories</option>
              {cats.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
            </select>
            <select value={f.worker} onChange={s('worker')} aria-label="Worker">
              <option value="">All workers</option>
              {workers.map((w) => <option key={w._id} value={w._id}>{w.name}</option>)}
            </select>
          </>
        )}
        <input type="date" value={f.from} onChange={s('from')} aria-label="From date" title="From booking date" />
        <input type="date" value={f.to} onChange={s('to')} aria-label="To date" title="To booking date" />
        <select value={f.sort} onChange={s('sort')} aria-label="Sort bookings">
          <option value="newest">Newest created</option>
          <option value="date_asc">Upcoming service date</option>
          <option value="price_desc">Highest amount</option>
        </select>
      </div>
      {hasFilters && (
        <div className="row end" style={{ marginTop: '.6rem' }}>
          <button
            type="button"
            className="btn-link"
            onClick={() => setF({ status: '', q: '', cat: '', worker: '', slot: '', from: '', to: '', sort: 'newest' })}
          >
            Reset all filters
          </button>
        </div>
      )}
    </div>
  );
}

export function BookingCard({ b, role, actions }) {
  const other = role === 'user' ? b.worker : b.user;
  const time = (x) => new Date(x.at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

  return (
    <article className="booking-card">
      <div className="booking-top">
        <div className="row">
          <div className="cat-badge">{getIcon(b.category?.name)}</div>
          <div>
            <div className="row" style={{ gap: '.5rem' }}>
              <h3>{b.category?.name || 'Service'}</h3>
              <span className={`pill st-${b.status}`}>{label(b.status)}</span>
            </div>
            <div className="meta-row">
              <span className="mono ref-badge">{b.reference}</span>
              <span>📅 {fmt(b.date)}</span>
              <span>🕒 {b.timeSlot}</span>
            </div>
          </div>
        </div>
        <div className="booking-price">
          <strong>{money(b.price)}</strong>
          <small>Visit charge</small>
        </div>
      </div>

      <StatusStepper status={b.status} />

      <div className="booking-details">
        <div>
          <span className="detail-label">Service Address</span>
          <p>📍 {b.address}</p>
        </div>
        <div>
          <span className="detail-label">Issue Description</span>
          <p>{b.issue}</p>
        </div>
      </div>

      {role === 'admin' ? (
        <div className="contact-box admin-contacts">
          <div>
            <span className="detail-label">Customer</span>
            <b>{b.user?.name}</b> · 📞 {b.user?.phone || '-'} · ✉ {b.user?.email}
          </div>
          <div>
            <span className="detail-label">Assigned Pro</span>
            <b>{b.worker?.name}</b> · 📞 {b.worker?.phone || '-'} · ✉ {b.worker?.email}
          </div>
        </div>
      ) : (
        <div className="contact-box">
          <span>{role === 'user' ? 'Assigned Pro' : 'Customer'}: <b>{other?.name}</b></span>
          {other?.phone
            ? <span>📞 {other.phone} · ✉ {other.email}</span>
            : <span className="mut-text">Contact details unlock once accepted</span>}
        </div>
      )}

      {role === 'user' && b.otp && (
        <div className="otp-box">
          <div>
            <span className="otp-title">🔐 Job Completion OTP</span>
            <small>Share this 4-digit code with the pro only after inspecting the completed work.</small>
          </div>
          <b className="mono otp-code">{b.otp}</b>
        </div>
      )}

      {role === 'admin' && b.status === 'completed' && (
        <div className="verified-strip">✔ Completed & verified with customer OTP</div>
      )}

      <div className="booking-footer">
        <div className="timeline-strip">
          {b.history.map((x, idx) => (
            <span key={idx} className="timeline-item">
              <b>{label(x.status)}</b> ({time(x)}){x.note ? `: ${x.note}` : ''}
            </span>
          ))}
        </div>
        <div className="row">{actions}</div>
      </div>
    </article>
  );
}
