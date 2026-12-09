import { ICON, Modal, Stars, fmt, money } from './ui.jsx';

export function WorkerProfileModal({ data, onClose, onBook }) {
  if (!data) return null;
  const { w, reviews } = data;
  const total = reviews.length;
  const breakdown = [5, 4, 3, 2, 1].map((star) => {
    const count = reviews.filter((r) => r.rating === star).length;
    const pct = total ? Math.round((count / total) * 100) : 0;
    return { star, count, pct };
  });

  return (
    <Modal onClose={onClose} wide>
      <div className="profile-modal">
        <div className="profile-hero">
          <div className="avatar lg">{ICON[w.category?.name] || '🔧'}</div>
          <div style={{ flex: 1 }}>
            <div className="row" style={{ gap: '.5rem' }}>
              <h2 style={{ margin: 0 }}>{w.name}</h2>
              <span className="pill st-accepted">✔ Verified Pro</span>
            </div>
            <div className="mut-text" style={{ marginTop: '.2rem' }}>
              {ICON[w.category?.name] || '🔧'} {w.category?.name} · 📍 {[w.area, w.district].filter(Boolean).join(', ')}
            </div>
            <div className="row" style={{ marginTop: '.6rem', gap: '.5rem' }}>
              <span className="pill">{w.experience ?? 0} yrs experience</span>
              <span className="pill">{w.completedJobs || 0} completed jobs</span>
              <span className="pill">{money(w.price)} / visit</span>
            </div>
          </div>
          <button type="button" className="btn" onClick={() => { onClose(); onBook(w); }}>
            Book Now
          </button>
        </div>

        <div className="profile-about">
          <div className="section-label">About this professional</div>
          <p>{w.description || 'Experienced local service specialist offering reliable doorstep inspection and repair.'}</p>
        </div>

        <div className="rating-overview">
          <div className="rating-score">
            <strong>{w.ratingCount ? w.avgRating : 'New'}</strong>
            <Stars n={w.avgRating || 0} />
            <span className="mut-text">{total} {total === 1 ? 'review' : 'reviews'}</span>
          </div>
          <div className="rating-bars">
            {breakdown.map((b) => (
              <div key={b.star} className="rating-bar-row">
                <span>{b.star}★</span>
                <div className="bar-track"><div className="bar-fill" style={{ width: `${b.pct}%` }} /></div>
                <span className="mut-xs">{b.count}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="reviews-list">
          <div className="section-label">Customer Reviews</div>
          {reviews.length === 0 ? (
            <p className="mut-text">No customer reviews yet. Be the first to book and rate {w.name}.</p>
          ) : (
            reviews.map((r) => (
              <div key={r._id} className="review-item">
                <div className="row between">
                  <b>{r.user?.name || 'Verified Customer'}</b>
                  <span className="mut-xs">{fmt(r.createdAt)}</span>
                </div>
                <div><Stars n={r.rating} /></div>
                {r.comment && <p>{r.comment}</p>}
              </div>
            ))
          )}
        </div>
      </div>
    </Modal>
  );
}
