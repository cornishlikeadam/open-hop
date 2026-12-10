import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Compass, FlaskConical } from 'lucide-react';
import { bmrTdee } from '../lib/explore-math';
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
  const [prefillCompute, setPrefillCompute] = useState(null);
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
    if (result.kind === 'energy') {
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
          placeholder="Try `energy 70 175 30` · `rooms` · `release cellular to What is ATP?` · `help`"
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
          variants={{ hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: EASE_OUT, delay: 0.06 } } }}
        >
          <Section id="compute" icon={FlaskConical} title="Compute" blurb="Published equations, live.">
            <ComputeCard prefill={prefillCompute} />
          </Section>
        </motion.div>

      </div>
    </div>
  );
}
