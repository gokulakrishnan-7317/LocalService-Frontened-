import { useMemo, useState } from 'react';
import { DISTRICTS, LOCALITIES, POPULAR_DISTRICTS, REGION_GROUPS, nearest } from '../districts.js';
import { Modal } from './ui.jsx';

export function LocateModal({ district, area, counts = {}, onPick, onClose }) {
  const [q, setQ] = useState('');
  const [region, setRegion] = useState('All');
  const [selectedDistrict, setSelectedDistrict] = useState(district || '');
  const [customArea, setCustomArea] = useState(area || '');
  const [msg, setMsg] = useState('');
  const [detecting, setDetecting] = useState(false);

  const detectCurrent = () => {
    if (!navigator.geolocation) {
      return setMsg('Browser geolocation is unavailable. Please select a district manually.');
    }
    setDetecting(true);
    setMsg('Detecting your nearest Tamil Nadu service hub…');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setDetecting(false);
        const match = nearest(coords.latitude, coords.longitude);
        if (match) {
          setSelectedDistrict(match.district);
          setCustomArea('');
          setMsg(`Detected ${match.district} (~${match.km} km from city center). Choose a locality below or apply.`);
        } else {
          setMsg('Your GPS location appears outside Tamil Nadu. Please choose a district below.');
        }
      },
      () => {
        setDetecting(false);
        setMsg('Location permission denied or timed out. Choose your district below.');
      },
      { timeout: 10000 }
    );
  };

  const filteredDistricts = useMemo(() => {
    const base = region === 'All'
      ? DISTRICTS
      : REGION_GROUPS.find((r) => r.region === region)?.districts || DISTRICTS;
    const term = q.trim().toLowerCase();
    if (!term) return base;
    return base.filter((d) => {
      const locs = LOCALITIES[d] || [];
      return d.toLowerCase().includes(term) || locs.some((l) => l.toLowerCase().includes(term));
    });
  }, [q, region]);

  const localities = LOCALITIES[selectedDistrict] || [];

  const applySelection = (d = selectedDistrict, a = customArea) => {
    onPick(d, d ? a.trim() : '');
  };

  return (
    <Modal onClose={onClose} wide>
      <div className="locate-modal">
        <div className="locate-header">
          <span className="pill">📍 Service Location</span>
          <h2>Choose your city &amp; locality</h2>
          <p className="mut-text">Find verified pros operating in your district and neighborhood across Tamil Nadu.</p>
        </div>

        <div className="gps-card">
          <div>
            <strong>Auto-detect current location</strong>
            <div className="mut-text">Instantly match your nearest Tamil Nadu district</div>
          </div>
          <button type="button" className="btn" onClick={detectCurrent} disabled={detecting}>
            {detecting ? 'Locating…' : '📍 Detect GPS'}
          </button>
        </div>
        {msg && <div className="alert ok" style={{ marginBottom: '.8rem' }}><span>ℹ</span><span>{msg}</span></div>}

        <div className="locate-section">
          <div className="section-label">Popular Service Hubs</div>
          <div className="chip-wrap">
            <button
              type="button"
              className={`chip ${selectedDistrict === '' ? 'on' : ''}`}
              onClick={() => applySelection('', '')}
            >
              🌐 All Tamil Nadu
            </button>
            {POPULAR_DISTRICTS.map((d) => (
              <button
                key={d}
                type="button"
                className={`chip ${selectedDistrict === d ? 'on' : ''}`}
                onClick={() => { setSelectedDistrict(d); setCustomArea(''); }}
              >
                {d} {counts[d] ? <span className="chip-count">{counts[d]}</span> : null}
              </button>
            ))}
          </div>
        </div>

        <div className="locate-split">
          <div className="locate-pane">
            <div className="section-label">Browse by Region &amp; District</div>
            <div className="region-tabs">
              {['All', ...REGION_GROUPS.map((r) => r.region)].map((r) => (
                <button
                  key={r}
                  type="button"
                  className={`mini-tab ${region === r ? 'on' : ''}`}
                  onClick={() => setRegion(r)}
                >
                  {r}
                </button>
              ))}
            </div>
            <input
              placeholder="Search district or locality (e.g. Pollachi, Adyar)..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
              aria-label="Search district or locality"
            />
            <div className="district-grid">
              {filteredDistricts.map((d) => (
                <button
                  key={d}
                  type="button"
                  className={`district-btn ${selectedDistrict === d ? 'on' : ''}`}
                  onClick={() => { setSelectedDistrict(d); setCustomArea(''); }}
                >
                  <span>{d}</span>
                  {counts[d] ? <span className="badge-count">{counts[d]} pros</span> : <span className="mut-xs">0</span>}
                </button>
              ))}
              {filteredDistricts.length === 0 && <p className="mut-text">No matching district or locality.</p>}
            </div>
          </div>

          <div className="locate-pane locality-pane">
            <div className="section-label">
              {selectedDistrict ? `Locality in ${selectedDistrict} (Optional)` : 'Select a District'}
            </div>
            {selectedDistrict ? (
              <>
                <div className="chip-wrap">
                  <button
                    type="button"
                    className={`chip ${customArea === '' ? 'on' : ''}`}
                    onClick={() => setCustomArea('')}
                  >
                    All of {selectedDistrict}
                  </button>
                  {localities.map((loc) => (
                    <button
                      key={loc}
                      type="button"
                      className={`chip ${customArea.toLowerCase() === loc.toLowerCase() ? 'on' : ''}`}
                      onClick={() => setCustomArea(loc)}
                    >
                      {loc}
                    </button>
                  ))}
                </div>
                <div className="field" style={{ marginTop: '.8rem' }}>
                  <label>Or enter your street / town / pin area</label>
                  <input
                    placeholder={`e.g. ${localities[0] || 'Main Road, Bus Stand'}`}
                    value={customArea}
                    onChange={(e) => setCustomArea(e.target.value)}
                  />
                </div>
                <div className="row end" style={{ marginTop: '1rem' }}>
                  <button type="button" className="btn alt" onClick={() => applySelection('', '')}>Reset to All TN</button>
                  <button type="button" className="btn" onClick={() => applySelection()}>
                    Show pros in {customArea ? `${customArea}, ${selectedDistrict}` : selectedDistrict}
                  </button>
                </div>
              </>
            ) : (
              <div className="empty-box">
                <p className="mut-text">Pick any district on the left to filter by specific neighborhoods, or view professionals across all of Tamil Nadu.</p>
                <button type="button" className="btn" onClick={() => applySelection('', '')}>Browse All Tamil Nadu</button>
              </div>
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
}
