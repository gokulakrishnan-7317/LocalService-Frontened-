import { useEffect, useMemo, useState } from 'react';
import { api } from '../api.js';
import { ICON, Modal, Msg, SLOTS, SLOT_LABELS, Stars, money } from './ui.jsx';

const todayStr = () => new Date().toLocaleDateString('en-CA');

function buildDateStrip() {
  const days = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date();
    d.setDate(d.getDate() + i);
    days.push({
      iso: d.toLocaleDateString('en-CA'),
      dow: d.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase(),
      day: d.getDate(),
      month: d.toLocaleDateString('en-US', { month: 'short' }),
    });
  }
  return days;
}

export function BookingModal({ w, userArea, onClose, onDone }) {
  const dateStrip = useMemo(() => buildDateStrip(), []);
  const [step, setStep] = useState(1);
  const [date, setDate] = useState(todayStr());
  const [timeSlot, setTimeSlot] = useState(SLOTS[0]);
  const [address, setAddress] = useState(userArea ? `${userArea}, ${w.district || ''}` : '');
  const [issue, setIssue] = useState('');
  const [avail, setAvail] = useState({ bookedSlots: [], pendingSlots: [] });
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [err, setErr] = useState('');
  const [confirmedRef, setConfirmedRef] = useState('');

  useEffect(() => {
    if (!date) return;
    setLoadingSlots(true);
    api(`/workers/${w._id}/availability?date=${date}`)
      .then((res) => {
        setAvail(res);
        if (res.bookedSlots.includes(timeSlot)) {
          const free = SLOTS.find((s) => !res.bookedSlots.includes(s));
          if (free) setTimeSlot(free);
        }
      })
      .catch(() => setAvail({ bookedSlots: [], pendingSlots: [] }))
      .finally(() => setLoadingSlots(false));
  }, [date, w._id]);

  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    if (avail.bookedSlots.includes(timeSlot)) {
      return setErr('That time slot is already booked. Please choose an available slot.');
    }
    setSubmitting(true);
    try {
      const res = await api('/bookings', 'POST', { workerId: w._id, date, timeSlot, address, issue });
      setConfirmedRef(res.reference);
    } catch (x) {
      setErr(x.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedRef) {
    return (
      <Modal onClose={onDone}>
        <div className="confirm-screen">
          <div className="confirm-check">✓</div>
          <span className="pill st-accepted">Booking Request Sent</span>
          <h2>Appointment Requested!</h2>
          <p className="mut-text">
            Your request has been sent to <b>{w.name}</b>. You will get an alert and unlock their direct contact once accepted.
          </p>
          <div className="ref-card">
            <span>Booking Reference</span>
            <strong className="mono">{confirmedRef}</strong>
            <small>{date} · {timeSlot} · {money(w.price)}</small>
          </div>
          <div className="row center" style={{ marginTop: '1.2rem' }}>
            <button type="button" className="btn" onClick={onDone}>Track in My Bookings →</button>
          </div>
        </div>
      </Modal>
    );
  }

  return (
    <Modal onClose={onClose} wide>
      <div className="book-blue-header">
        <div className="row between">
          <div>
            <small>Step {step} of 2</small>
            <h2 style={{ margin: 0, color: '#fff' }}>Book Appointment</h2>
          </div>
          <div className="book-price-tag">{money(w.price)}</div>
        </div>
      </div>

      <div className="booking-modal-grid" style={{ marginTop: '1.1rem' }}>
        <form onSubmit={submit} className="booking-form">
          <div className="selected-service-card">
            <div className="avatar sm">{ICON[w.category?.name] || '🔧'}</div>
            <div style={{ flex: 1 }}>
              <strong>{w.name}</strong>
              <div className="mut-xs">
                {w.category?.name} · {w.experience ?? 0} yrs exp · 📍 {[w.area, w.district].filter(Boolean).join(', ')}
              </div>
            </div>
            <span className="pill st-accepted">{money(w.price)}</span>
          </div>

          {step === 1 ? (
            <>
              <div className="field">
                <div className="row between">
                  <label style={{ margin: 0 }}>Select Date</label>
                  <input
                    type="date"
                    min={todayStr()}
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    style={{ width: 'auto', padding: '.3rem .55rem', fontSize: '.82rem' }}
                    aria-label="Custom date"
                  />
                </div>
                <div className="date-strip">
                  {dateStrip.map((d) => (
                    <button
                      type="button"
                      key={d.iso}
                      className={`date-pill ${date === d.iso ? 'on' : ''}`}
                      onClick={() => setDate(d.iso)}
                    >
                      <small>{d.dow}</small>
                      <b>{d.day}</b>
                    </button>
                  ))}
                </div>
              </div>

              <div className="field">
                <div className="row between">
                  <label style={{ margin: 0 }}>Select Time</label>
                  <span className="mut-xs">{loadingSlots ? 'Checking slots…' : 'Live availability'}</span>
                </div>
                <div className="slot-grid">
                  {SLOTS.map((t) => {
                    const booked = avail.bookedSlots.includes(t);
                    const pending = avail.pendingSlots.includes(t);
                    const active = timeSlot === t && !booked;
                    return (
                      <button
                        type="button"
                        key={t}
                        disabled={booked}
                        className={`slot-btn ${active ? 'on' : ''} ${booked ? 'booked' : ''}`}
                        onClick={() => setTimeSlot(t)}
                      >
                        <strong>{t}</strong>
                        <small>{booked ? 'Booked' : pending ? 'In demand' : SLOT_LABELS[t].split('·')[0]}</small>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="row end" style={{ marginTop: '1.1rem' }}>
                <button type="button" className="btn alt" onClick={onClose}>Cancel</button>
                <button
                  type="button"
                  className="btn"
                  disabled={avail.bookedSlots.includes(timeSlot)}
                  onClick={() => setStep(2)}
                >
                  Continue →
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="field">
                <label>Complete Service Address</label>
                <input
                  required
                  placeholder="Door no, street, landmark, locality..."
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                />
              </div>

              <div className="field">
                <label>Describe what needs to be done</label>
                <textarea
                  required
                  rows={3}
                  placeholder="Briefly explain the issue, appliance/area, or urgency..."
                  value={issue}
                  onChange={(e) => setIssue(e.target.value)}
                />
              </div>

              <Msg e={err} />

              <div className="row between" style={{ marginTop: '1.1rem' }}>
                <button type="button" className="btn alt" onClick={() => setStep(1)}>← Change Slot</button>
                <button className="btn" disabled={submitting}>
                  {submitting ? 'Confirming…' : `Confirm Booking · ${money(w.price)}`}
                </button>
              </div>
            </>
          )}
        </form>

        <aside className="booking-summary">
          <div className="summary-header">Appointment Summary</div>
          <div className="summary-pro">
            <strong>{w.name}</strong>
            <span>{w.category?.name} · {w.experience ?? 0} yrs exp</span>
            <div className="mut-xs">
              {w.ratingCount ? <><Stars n={w.avgRating} /> {w.avgRating} ({w.ratingCount})</> : 'Verified New Pro'}
            </div>
          </div>

          <div className="summary-rows">
            <div><span>Date</span><b>{date}</b></div>
            <div><span>Time Slot</span><b>{timeSlot}</b></div>
            <div><span>Visit / Inspection Fee</span><b>{money(w.price)}</b></div>
            <div><span>OTP Protection Fee</span><b className="free-tag">FREE</b></div>
          </div>

          <div className="summary-total">
            <span>Estimated Total</span>
            <strong>{money(w.price)}</strong>
          </div>

          <ul className="summary-perks">
            <li>🔐 4-digit completion OTP generated automatically</li>
            <li>📞 Direct contact unlocked after acceptance</li>
            <li>🛡 Pay only after inspecting completed work</li>
          </ul>
        </aside>
      </div>
    </Modal>
  );
}
