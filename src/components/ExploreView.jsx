import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Compass, Ruler, Sofa, FlaskConical } from 'lucide-react';
import { boxMath, bmrTdee, furnitureFit } from '../lib/explore-math';

const EASE_OUT = [0.22, 1, 0.36, 1];

function Section({ id, icon: Icon, title, blurb, children }) {
  return (
    <section className="explore-group" aria-labelledby={`explore-group-${id}`}>
      <header className="explore-group__head">
        <span className="explore-group__icon" aria-hidden="true">
          <Icon size={15} />
        </span>
        <div>
          <h2 id={`explore-group-${id}`} className="explore-group__title">
            {title}
          </h2>
          <p className="explore-group__blurb">{blurb}</p>
        </div>
      </header>
      {children}
    </section>
  );
}

function Derivation({ children }) {
  return (
    <details className="explore-details">
      <summary>How this is computed</summary>
      <div className="explore-details__body">{children}</div>
    </details>
  );
}

/* ---------- Measure: room and box math ---------- */
function MeasureCard() {
  const [lengthCm, setLengthCm] = useState('400');
  const [widthCm, setWidthCm] = useState('300');
  const [depthCm, setDepthCm] = useState('40');
  const r = boxMath({ lengthCm, widthCm, depthCm });

  return (
    <article className="explore-card">
      <header className="explore-card__head">
        <h3 className="explore-card__title">How big is the room?</h3>
        <span className="explore-card__tag">live</span>
      </header>
      <p className="explore-card__blurb">Three numbers in. Three answers out.</p>

      <div className="explore-fields">
        <label className="explore-field">
          <span>Room length (cm)</span>
          <input className="field-input" type="number" min="1" value={lengthCm} onChange={(e) => setLengthCm(e.target.value)} />
        </label>
        <label className="explore-field">
          <span>Room width (cm)</span>
          <input className="field-input" type="number" min="1" value={widthCm} onChange={(e) => setWidthCm(e.target.value)} />
        </label>
        <label className="explore-field">
          <span>Room depth (cm)</span>
          <input className="field-input" type="number" min="1" value={depthCm} onChange={(e) => setDepthCm(e.target.value)} />
        </label>
      </div>

      {r.valid && (
        <svg className="explore-diagram" viewBox="0 0 220 130" role="img" aria-label="Room box diagram with computed measurements">
          <rect x="10" y="20" width="200" height="90" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <text x="110" y="16" textAnchor="middle" className="explore-diagram__label">
            {r.areaM2Rounded} m²
          </text>
          <text x="8" y="115" className="explore-diagram__label">
            {r.perimeterCmRounded} cm
          </text>
          <text x="212" y="115" textAnchor="end" className="explore-diagram__label">
            {r.volumeM3Rounded} m³
          </text>
        </svg>
      )}

      <dl className="explore-results">
        <div>
          <dt>Floor area</dt>
          <dd>{r.valid ? `${r.areaM2Rounded} m²` : '—'}</dd>
        </div>
        <div>
          <dt>Wall perimeter</dt>
          <dd>{r.valid ? `${r.perimeterCmRounded} cm` : '—'}</dd>
        </div>
        <div>
          <dt>Space</dt>
          <dd>{r.valid ? `${r.volumeM3Rounded} m³` : '—'}</dd>
        </div>
      </dl>

      <Derivation>
        <p>
          Area = length × width, volume = length × width × depth. All inputs are centimetres; the body shows square
          metres and cubic metres.
        </p>
      </Derivation>
    </article>
  );
}

/* ---------- Compute: real equation (Mifflin–St Jeor) ---------- */
function ComputeCard() {
  const [weightKg, setWeightKg] = useState('70');
  const [heightCm, setHeightCm] = useState('175');
  const [age, setAge] = useState('30');
  const [sex, setSex] = useState('male');
  const [activity, setActivity] = useState('moderate');
  const r = bmrTdee({ weightKg, heightCm, age, sex, activity });

  return (
    <article className="explore-card">
      <header className="explore-card__head">
        <h3 className="explore-card__title">Energy needs</h3>
        <span className="explore-card__tag">live</span>
      </header>
      <p className="explore-card__blurb">Two real numbers from real inputs. No guesswork.</p>

      <div className="explore-fields explore-fields--grid">
        <label className="explore-field">
          <span>Weight (kg)</span>
          <input className="field-input" type="number" min="1" value={weightKg} onChange={(e) => setWeightKg(e.target.value)} />
        </label>
        <label className="explore-field">
          <span>Height (cm)</span>
          <input className="field-input" type="number" min="1" value={heightCm} onChange={(e) => setHeightCm(e.target.value)} />
        </label>
        <label className="explore-field">
          <span>Age</span>
          <input className="field-input" type="number" min="1" value={age} onChange={(e) => setAge(e.target.value)} />
        </label>
      </div>

      <div className="explore-segmented" role="group" aria-label="Sex">
        {['male', 'female'].map((s) => (
          <button key={s} type="button" className={`explore-seg ${sex === s ? 'explore-seg--active' : ''}`} onClick={() => setSex(s)}>
            {s === 'male' ? 'Male' : 'Female'}
          </button>
        ))}
      </div>
      <div className="explore-fields explore-fields--grid">
        <label className="explore-field explore-field--grow">
          <span>Activity · MET</span>
          <select className="field-input" value={activity} onChange={(e) => setActivity(e.target.value)}>
            <option value="sedentary">Sedentary · 1.2</option>
            <option value="light">Light · 1.375</option>
            <option value="moderate">Moderate · 1.55</option>
            <option value="active">Active · 1.725</option>
            <option value="very">Very active · 1.9</option>
          </select>
        </label>
      </div>

      {r.valid && (
        <svg className="explore-diagram" viewBox="0 0 220 90" role="img" aria-label="Energy flow diagram">
          <rect x="8" y="8" width="60" height="22" rx="4" className="explore-diagram__box" />
          <text x="38" y="24" textAnchor="middle" className="explore-diagram__label">Inputs</text>
          <rect x="80" y="8" width="70" height="22" rx="4" className="explore-diagram__box" />
          <text x="115" y="24" textAnchor="middle" className="explore-diagram__label">BMR</text>
          <rect x="152" y="8" width="60" height="22" rx="4" className="explore-diagram__box explore-diagram__box--hl" />
          <text x="182" y="24" textAnchor="middle" className="explore-diagram__label">TDEE</text>
        </svg>
      )}

      <dl className="explore-results">
        <div>
          <dt>Basal needs</dt>
          <dd>{r.valid ? `${r.bmrKcal} kcal` : '—'}</dd>
        </div>
        <div>
          <dt>Total daily</dt>
          <dd>{r.valid ? `${r.tdeeKcal} kcal` : '—'}</dd>
        </div>
      </dl>

      <Derivation>
        <p>
          BMR = 10·weight + 6.25·height − 5·age + (5 male / −161 female), kilocalories per day. TDEE = BMR × activity
          multiplier.
        </p>
        <p className="explore-details__muted">Equation source: Mifflin et al. · PMID 2720636 · via PubMed.</p>
      </Derivation>
    </article>
  );
}

/* ---------- Fit: furniture fit ---------- */
function FitCard() {
  const [fW, setFW] = useState('120');
  const [fD, setFD] = useState('60');
  const [fH, setFH] = useState('45');
  const [rL, setRL] = useState('200');
  const [rW, setRW] = useState('100');
  const [rD, setRD] = useState('80');
  const [rH, setRH] = useState('200');
  const [marginCm, setMarginCm] = useState('0');
  const fit = furnitureFit({ furniture: { widthCm: fW, depthCm: fD, heightCm: fH }, room: { lengthCm: rL, widthCm: rW, depthCm: rD, heightCm: rH }, marginCm });

  return (
    <article className="explore-card">
      <header className="explore-card__head">
        <h3 className="explore-card__title">Furniture fit</h3>
        <span className={`explore-card__verdict ${fit.fits ? 'explore-card__verdict--ok' : 'explore-card__verdict--no'}`}>{fit.fits ? 'fits' : 'does not fit'}</span>
      </header>
      <p className="explore-card__blurb">Does it fit? With your clearance.</p>

      <div className="explore-fields explore-fields--grid">
        <label className="explore-field explore-field--grow">
          <span>Furniture · W / D / H (cm)</span>
          <input className="field-input" type="number" min="1" value={fW} onChange={(e) => setFW(e.target.value)} aria-label="Furniture width cm" />
          <input className="field-input" type="number" min="1" value={fD} onChange={(e) => setFD(e.target.value)} aria-label="Furniture depth cm" />
          <input className="field-input" type="number" min="1" value={fH} onChange={(e) => setFH(e.target.value)} aria-label="Furniture height cm" />
        </label>
        <label className="explore-field explore-field--grow">
          <span>Room · L / W / D / H (cm)</span>
          <input className="field-input" type="number" min="1" value={rL} onChange={(e) => setRL(e.target.value)} aria-label="Room length cm" />
          <input className="field-input" type="number" min="1" value={rW} onChange={(e) => setRW(e.target.value)} aria-label="Room width cm" />
          <input className="field-input" type="number" min="1" value={rD} onChange={(e) => setRD(e.target.value)} aria-label="Room depth cm" />
          <input className="field-input" type="number" min="1" value={rH} onChange={(e) => setRH(e.target.value)} aria-label="Room height cm" />
        </label>
      </div>
      <label className="explore-field explore-field--inline">
        <span>Clearance · cm</span>
        <input className="field-input" type="number" min="0" value={marginCm} onChange={(e) => setMarginCm(e.target.value)} />
      </label>

      {fit.valid && (
        <svg className="explore-diagram" viewBox="0 0 220 120" role="img" aria-label="Furniture fit diagram">
          <rect x="10" y="10" width="180" height="90" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <rect x="40" y="30" width={Number(fit.f.w) + fit.marginCm} height={Number(fit.f.d)} fill="none" stroke="currentColor" strokeWidth="1" strokeDasharray="4 3" />
          <text x="10" y="105" className="explore-diagram__label">
            {fit.fits ? 'clear' : `short ${fit.shortfallCm} cm`}
          </text>
        </svg>
      )}

      <dl className="explore-results">
        <div>
          <dt>Fit</dt>
          <dd>{fit.valid ? (fit.fits ? 'fits' : 'does not fit') : '—'}</dd>
        </div>
        <div>
          <dt>Shortfall</dt>
          <dd>{fit.valid ? `${fit.shortfallCm} cm` : '—'}</dd>
        </div>
      </dl>

      <Derivation>
        <p>
          Furniture clears the room when width + clearance ≤ room length and depth + clearance ≤ room width, and
          height ≤ room height. Shortfall is the largest unmet bound, in centimetres.
        </p>
      </Derivation>
    </article>
  );
}

/* ---------- Explore view ---------- */
export default function ExploreView({ onClose }) {
  return (
    <div className="explore-shell" role="region" aria-label="Explore data functions">
      <header className="explore-topbar">
        <button type="button" className="btn btn-sm" onClick={onClose} aria-label="Close explore">
          <ArrowLeft size={14} /> Back to the Pad
        </button>
        <span className="explore-topbar__title">
          <Compass size={14} /> Explore
        </span>
      </header>
      <div className="explore-body">
        <motion.div
          className="explore-group"
          initial="hidden"
          animate="show"
          variants={{ hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: EASE_OUT } } }}
        >
          <Section id="measure" icon={Ruler} title="Measure" blurb="Real numbers, real arithmetic.">
            <MeasureCard />
          </Section>
        </motion.div>

        <motion.div
          className="explore-group"
          initial="hidden"
          animate="show"
          variants={{ hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: EASE_OUT, delay: 0.06 } } }}
        >
          <Section id="compute" icon={FlaskConical} title="Compute" blurb="Published equations, live.">
            <ComputeCard />
          </Section>
        </motion.div>

        <motion.div
          className="explore-group"
          initial="hidden"
          animate="show"
          variants={{ hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: EASE_OUT, delay: 0.12 } } }}
        >
          <Section id="fit" icon={Sofa} title="Fit" blurb="Clearance-checked, honestly.">
            <FitCard />
          </Section>
        </motion.div>
      </div>
    </div>
  );
}
