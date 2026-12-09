import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Compass, Ruler, Sofa, FlaskConical } from 'lucide-react';
import { boxMath, bmrTdee, furnitureFit } from '../lib/explore-math';
import { runExploreCommand } from '../lib/explore-commands';
import { listCreatedRooms, releaseAgentToRoom } from '../lib/room-directory';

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
function MeasureCard({ prefill = null }) {
  const [lengthCm, setLengthCm] = useState('400');
  const [widthCm, setWidthCm] = useState('300');
  const [depthCm, setDepthCm] = useState('40');
  const r = boxMath({ lengthCm, widthCm, depthCm });

  useEffect(() => {
    if (!prefill?.value) return;
    const v = prefill.value;
    if (v.lengthCm != null) setLengthCm(String(v.lengthCm));
    if (v.widthCm != null) setWidthCm(String(v.widthCm));
    if (v.depthCm != null) setDepthCm(String(v.depthCm));
  }, [prefill?.seq]);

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
function ComputeCard({ prefill = null }) {
  const [weightKg, setWeightKg] = useState('70');
  const [heightCm, setHeightCm] = useState('175');
  const [age, setAge] = useState('30');
  const [sex, setSex] = useState('male');
  const [activity, setActivity] = useState('moderate');
  const r = bmrTdee({ weightKg, heightCm, age, sex, activity });

  useEffect(() => {
    if (!prefill?.value) return;
    const v = prefill.value;
    if (v.weightKg != null) setWeightKg(String(v.weightKg));
    if (v.heightCm != null) setHeightCm(String(v.heightCm));
    if (v.age != null) setAge(String(v.age));
    if (v.sex === 'male' || v.sex === 'female') setSex(v.sex);
    if (v.activity) setActivity(v.activity);
  }, [prefill?.seq]);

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
function FitCard({ prefill = null }) {
  const [fW, setFW] = useState('120');
  const [fD, setFD] = useState('60');
  const [fH, setFH] = useState('45');
  const [rL, setRL] = useState('200');
  const [rW, setRW] = useState('100');
  const [rD, setRD] = useState('80');
  const [rH, setRH] = useState('200');
  const [marginCm, setMarginCm] = useState('0');
  const [rotationDeg, setRotationDeg] = useState('0');
  const fit = furnitureFit({ furniture: { widthCm: fW, depthCm: fD, heightCm: fH }, room: { lengthCm: rL, widthCm: rW, depthCm: rD, heightCm: rH }, marginCm, rotationDeg });

  useEffect(() => {
    if (!prefill?.value) return;
    const v = prefill.value;
    if (v.furniture?.widthCm != null) setFW(String(v.furniture.widthCm));
    if (v.furniture?.depthCm != null) setFD(String(v.furniture.depthCm));
    if (v.furniture?.heightCm != null) setFH(String(v.furniture.heightCm));
    if (v.room?.lengthCm != null) setRL(String(v.room.lengthCm));
    if (v.room?.widthCm != null) setRW(String(v.room.widthCm));
    if (v.room?.depthCm != null) setRD(String(v.room.depthCm));
    if (v.room?.heightCm != null) setRH(String(v.room.heightCm));
    if (v.marginCm != null) setMarginCm(String(v.marginCm));
    if (v.rotationDeg != null) setRotationDeg(String(v.rotationDeg));
  }, [prefill?.seq]);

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
      <label className="explore-field explore-field--inline">
        <span>Reorient · degrees</span>
        <input className="field-input" type="number" value={rotationDeg} onChange={(e) => setRotationDeg(e.target.value)} aria-label="Furniture reorientation in degrees" />
      </label>

      {fit.valid && (
        <svg className="explore-diagram" viewBox="0 0 220 120" role="img" aria-label="Furniture fit diagram">
          <rect x="10" y="10" width="180" height="90" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <rect
            x="40"
            y="30"
            width={Number(fit.f.w) || 40}
            height={Number(fit.f.d) || 30}
            fill="none"
            stroke="currentColor"
            strokeWidth="1"
            strokeDasharray="4 3"
            transform={`rotate(${Number(rotationDeg) || 0} ${40 + (Number(fit.f.w) || 40) / 2} ${30 + (Number(fit.f.d) || 30) / 2})`}
          />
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
function scrollToSection(elementId) {
  const el = document.getElementById(elementId);
  if (!el) return;
  let reduced = false;
  try {
    reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    reduced = false;
  }
  el.scrollIntoView({ block: 'start', behavior: reduced ? 'auto' : 'smooth' });
}

function outputFor(result) {
  if (!result.ok) {
    return { kind: 'error', error: result.error, hint: result.hint };
  }
  if (result.kind === 'help') {
    return { kind: 'help', title: 'Commands', commands: result.data.commands };
  }
  if (result.kind === 'measure') {
    const d = result.data;
    return {
      kind: 'measure',
      title: 'Room math',
      lines: [
        `Floor area ${d.areaM2Rounded} m²`,
        `Wall perimeter ${d.perimeterCmRounded} cm`,
        `Space ${d.volumeM3Rounded} m³`,
      ],
    };
  }
  if (result.kind === 'fit') {
    const d = result.data;
    return {
      kind: 'fit',
      title: 'Furniture fit',
      lines: d.fits
        ? ['Fits. Clearance checks pass.']
        : [`Doesn't fit. ${d.shortfallCm} cm short on one bound.`],
      ok: d.fits,
    };
  }
  if (result.kind === 'energy') {
    const d = result.data;
    return {
      kind: 'energy',
      title: 'Energy needs',
      lines: [
        `Basal ${d.bmrKcal} kcal/day`,
        `Total ${d.tdeeKcal} kcal/day`,
        ...(result.params?.sex === 'unknown' ? ['Assuming female; add `male` or `female`.'] : []),
      ],
    };
  }
  if (result.kind === 'scroll') return { kind: 'scroll', title: `Scrolled to ${result.params.target}` };
  return null;
}

export default function ExploreView({ onClose }) {
  const [commandInput, setCommandInput] = useState('');
  const [commandOut, setCommandOut] = useState(null);
  const [prefillMeasure, setPrefillMeasure] = useState(null);
  const [prefillCompute, setPrefillCompute] = useState(null);
  const [prefillFit, setPrefillFit] = useState(null);
  const [prefillSeq, setPrefillSeq] = useState(0);

  async function handleCommand(raw) {
    const result = runExploreCommand(raw);
    if (!result.ok) {
      setCommandOut({ kind: 'error', error: result.error, hint: result.hint });
      return;
    }
    if (result.kind === 'clear') {
      setCommandOut(null);
      return;
    }
    if (result.kind === 'close') {
      onClose?.();
      return;
    }
    if (result.kind === 'rooms') {
      let rooms = [];
      try {
        rooms = await listCreatedRooms();
      } catch (err) {
        setCommandOut({ kind: 'error', error: err.message || 'Could not list rooms.', hint: 'Retry when connected.' });
        return;
      }
      setCommandOut({ kind: 'rooms', title: 'Rooms', rooms });
      return;
    }
    if (result.kind === 'release') {
      let out;
      try {
        out = await releaseAgentToRoom(result.params);
      } catch (err) {
        out = { ok: false, error: err.message || 'The room agent could not run.', hint: 'Retry when ready.' };
      }
      if (!out.ok) {
        setCommandOut({ kind: 'error', error: out.error, hint: out.hint });
        return;
      }
      setCommandOut({
        kind: 'release',
        title: `Released agent in ${out.roomTitle}`,
        answer: out.answer,
        sourceTitle: out.sourceTitle || null,
        integration: out.integration || null,
      });
      return;
    }
    const seq = prefillSeq + 1;
    setPrefillSeq(seq);
    if (result.kind === 'measure') {
      setPrefillMeasure({ seq, value: result.params });
      scrollToSection('explore-group-measure');
    } else if (result.kind === 'fit') {
      setPrefillFit({ seq, value: result.params });
      scrollToSection('explore-group-fit');
    } else if (result.kind === 'energy') {
      setPrefillCompute({ seq, value: result.params });
      scrollToSection('explore-group-compute');
    } else if (result.kind === 'scroll') {
      scrollToSection(result.data.elementId);
    }
    setCommandOut(outputFor(result));
  }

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

      <form
        className="explore-command"
        onSubmit={(e) => {
          e.preventDefault();
          void handleCommand(commandInput);
        }}
      >
        <span className="explore-command__prompt" aria-hidden="true">
          &gt;
        </span>
        <input
          type="text"
          className="explore-command__input"
          aria-label="Command"
          placeholder="Try `measure 400 300 40` · `fit 120 60 45 in 200 100 80 200` · `energy 70 175 30` · `rooms` · `release cellular to What is ATP?` · `help`"
          value={commandInput}
          onChange={(e) => setCommandInput(e.target.value)}
        />
        <button type="submit" className="btn btn-sm">
          Run
        </button>
      </form>

      {commandOut && (
        <div className="explore-command__out" role="status" aria-live="polite">
          {commandOut.kind === 'error' ? (
            <>
              <p className="explore-command__error">{commandOut.error}</p>
              {commandOut.hint && <p className="explore-command__hint">{commandOut.hint}</p>}
            </>
          ) : commandOut.kind === 'help' ? (
            <>
              <p className="explore-command__title">{commandOut.title}</p>
              <ul className="explore-command__help">
                {commandOut.commands.map((c) => (
                  <li key={c.form}>
                    <code>{c.form}</code>
                    <span>{c.what}</span>
                  </li>
                ))}
              </ul>
            </>
          ) : commandOut.kind === 'rooms' ? (
            <>
              <p className="explore-command__title">{commandOut.title}</p>
              {commandOut.rooms.length === 0 ? (
                <p className="explore-command__hint">No rooms yet. Make one with Try a Study Room.</p>
              ) : (
                <ul className="explore-command__rooms">
                  {commandOut.rooms.map((r) => (
                    <li key={r.id} className={r.ok ? '' : 'explore-command__room--down'}>
                      <a href={r.link}>{r.title}</a>
                      {r.ok ? (
                        <span className="explore-command__roommeta">
                          {r.pinned} pinned · {r.notes} notes · {r.members} {r.members === 1 ? 'person' : 'people'}
                        </span>
                      ) : (
                        <span className="explore-command__hint">can't reach{r.error ? ` · ${r.error}` : ''}</span>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </>
          ) : commandOut.kind === 'release' ? (
            <>
              <p className="explore-command__title">{commandOut.title}</p>
              <p className="explore-command__answer">{commandOut.answer}</p>
              {[commandOut.sourceTitle ? `Source: ${commandOut.sourceTitle}` : null, commandOut.integration || null]
                .filter(Boolean)
                .join(' · ') && (
                <p className="explore-command__hint">
                  {[commandOut.sourceTitle ? `Source: ${commandOut.sourceTitle}` : null, commandOut.integration || null]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              )}
            </>
          ) : commandOut.kind === 'scroll' ? (
            <p className="explore-command__title">{commandOut.title}</p>
          ) : (
            <>
              <p className="explore-command__title">{commandOut.title}</p>
              <ul className="explore-command__lines">
                {(commandOut.lines || []).map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}

      <div className="explore-body">
        <motion.div
          className="explore-group"
          initial="hidden"
          animate="show"
          variants={{ hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: EASE_OUT } } }}
        >
          <Section id="measure" icon={Ruler} title="Measure" blurb="Real numbers, real arithmetic.">
            <MeasureCard prefill={prefillMeasure} />
          </Section>
        </motion.div>

        <motion.div
          className="explore-group"
          initial="hidden"
          animate="show"
          variants={{ hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: EASE_OUT, delay: 0.06 } } }}
        >
          <Section id="compute" icon={FlaskConical} title="Compute" blurb="Published equations, live.">
            <ComputeCard prefill={prefillCompute} />
          </Section>
        </motion.div>

        <motion.div
          className="explore-group"
          initial="hidden"
          animate="show"
          variants={{ hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: EASE_OUT, delay: 0.12 } } }}
        >
          <Section id="fit" icon={Sofa} title="Fit" blurb="Clearance-checked, honestly.">
            <FitCard prefill={prefillFit} />
          </Section>
        </motion.div>
      </div>
    </div>
  );
}
