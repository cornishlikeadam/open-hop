import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Compass, Users, BookOpen, RefreshCw } from 'lucide-react';
import { hangoutCapacity, meshConnections } from '../lib/explore-math';
import { getIceStatus } from '../lib/voiceRtc';
import { runExploreCommand } from '../lib/explore-commands';
import { listCreatedRooms, releaseAgentToRoom } from '../lib/room-directory';
import { askStudyRoomAi, fetchStudyRoom } from '../lib/api';

const roomTransport = { fetchStudyRoom, askStudyRoomAi };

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

/* ---------- Shared: a real full-mesh diagram ---------- */
function MeshDiagram({ people, connections, label }) {
  const shown = Math.min(Math.max(people, 0), 6);
  const points = Array.from({ length: shown }, (_, i) => {
    const angle = (Math.PI * 2 * i) / Math.max(shown, 1) - Math.PI / 2;
    return { x: 110 + Math.cos(angle) * 30, y: 42 + Math.sin(angle) * 30 };
  });
  return (
    <svg className="explore-diagram" viewBox="0 0 220 80" role="img" aria-label={label}>
      {points.map((p, i) =>
        points.slice(i + 1).map((q, j) => (
          <line key={`${i}-${j}`} x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke="currentColor" strokeWidth="0.75" opacity="0.45" />
        ))
      )}
      {points.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r="5" className="explore-diagram__box" />
      ))}
      <text x="110" y="76" textAnchor="middle" className="explore-diagram__label">
        {people} {people === 1 ? 'person' : 'people'} · {connections} {connections === 1 ? 'connection' : 'connections'}
        {people > 6 ? ' (+ more)' : ''}
      </text>
    </svg>
  );
}

/* ---------- Together: how much a hangout can share ---------- */
function CapacityCard({ prefill = null, padBoxes = 0, padLimit = 20 }) {
  const [people, setPeople] = useState('2');
  const [boardsEach, setBoardsEach] = useState('3');
  const [boxesEach, setBoxesEach] = useState('2');
  const r = hangoutCapacity({ people, boardsEach, panesEach: boxesEach, padBoxLimit: padLimit });

  useEffect(() => {
    if (!prefill?.value) return;
    const v = prefill.value;
    if (v.people != null) setPeople(String(v.people));
    if (v.boardsEach != null) setBoardsEach(String(v.boardsEach));
    if (v.panesEach != null) setBoxesEach(String(v.panesEach));
  }, [prefill?.seq]);

  return (
    <article className="explore-card">
      <header className="explore-card__head">
        <h3 className="explore-card__title">Hangout capacity</h3>
        <span className="explore-card__tag">live</span>
      </header>
      <p className="explore-card__blurb">People in, boards and boxes out. The caps are the real ones.</p>

      <div className="explore-fields explore-fields--grid">
        <label className="explore-field">
          <span>People</span>
          <input className="field-input" type="number" min="1" value={people} onChange={(e) => setPeople(e.target.value)} />
        </label>
        <label className="explore-field">
          <span>Boards each · max 3</span>
          <input className="field-input" type="number" min="1" value={boardsEach} onChange={(e) => setBoardsEach(e.target.value)} />
        </label>
        <label className="explore-field">
          <span>Boxes each board · max 15</span>
          <input className="field-input" type="number" min="1" value={boxesEach} onChange={(e) => setBoxesEach(e.target.value)} />
        </label>
      </div>

      <MeshDiagram people={r.people} connections={r.connections} label="Voice mesh for this hangout" />

      <dl className="explore-results">
        <div>
          <dt>Shared boards</dt>
          <dd>{r.sharedBoards}</dd>
        </div>
        <div>
          <dt>Boxes on the pad</dt>
          <dd>{r.totalBoxes}</dd>
        </div>
        <div>
          <dt>Voice connections</dt>
          <dd>{r.connections}</dd>
        </div>
      </dl>

      <p className="explore-details__muted">
        This pad: {padBoxes} of {padLimit} boxes used.
        {r.overPad ? ` A hangout this size would need ${r.totalBoxes}, ${r.totalBoxes - r.padLimit} over the cap.` : ''}
      </p>
      {(r.boardsCapped || r.panesCapped) && (
        <p className="explore-warn">
          {r.boardsCapped ? 'Each person can share at most 3 boards. ' : ''}
          {r.panesCapped ? 'A board holds at most 15 boxes.' : ''}
        </p>
      )}

      <Derivation>
        <p>
          Shared boards = people × min(boards each, 3). Boxes = shared boards × min(boxes each, 15). Voice is a
          full mesh, so connections = people × (people − 1) / 2.
        </p>
        <p className="explore-details__muted">
          The caps are the same ones the app enforces: 3 shared boards per person, 15 boxes per board, 20 boxes per pad.
        </p>
      </Derivation>
    </article>
  );
}

function VoiceCard({ voiceOn = false, peersCount = 0 }) {
  const ice = getIceStatus();
  const people = voiceOn ? peersCount + 1 : 0;
  const connections = meshConnections(people);
  return (
    <article className="explore-card">
      <header className="explore-card__head">
        <h3 className="explore-card__title">Voice room</h3>
        <span className="explore-card__tag">{voiceOn ? 'live' : 'off'}</span>
      </header>
      <p className="explore-card__blurb">A mesh call: everyone connects to everyone.</p>

      <MeshDiagram people={people} connections={connections} label="Voice mesh connections right now" />

      <dl className="explore-results">
        <div>
          <dt>In the call</dt>
          <dd>{people}</dd>
        </div>
        <div>
          <dt>Connections</dt>
          <dd>{connections}</dd>
        </div>
        <div>
          <dt>Relay</dt>
          <dd>{ice.ready ? (ice.hasRelay ? 'TURN' : 'STUN') : 'on join'}</dd>
        </div>
      </dl>

      <p className="explore-details__muted">
        {voiceOn
          ? ice.hasRelay
            ? 'Relay ready. Calls can cross strict networks.'
            : 'STUN only. Calls may fail between strict networks until TURN is configured.'
          : 'Join Voice from the Pad or the Together menu to start.'}
      </p>

      <Derivation>
        <p>
          Each person sends audio to every other person directly, so a call of n people holds n × (n − 1) / 2
          connections. STUN finds a direct path; TURN relays when a direct path is blocked.
        </p>
      </Derivation>
    </article>
  );
}

function StrangerCard({ active = false, status = 'idle', peer = null, mySharedIds = [] }) {
  const yours = Math.min(mySharedIds.length, 3);
  const theirs = Math.min((peer?.boards || []).length, 3);
  const matched = active && status === 'matched' && peer;
  return (
    <article className="explore-card">
      <header className="explore-card__head">
        <h3 className="explore-card__title">Stranger 3+3</h3>
        <span className="explore-card__tag">{matched ? 'matched' : active ? status : 'off'}</span>
      </header>
      <p className="explore-card__blurb">Two people, up to three boards each.</p>

      <svg className="explore-diagram" viewBox="0 0 220 80" role="img" aria-label="Boards shared in Stranger mode">
        {[0, 1, 2].map((i) => (
          <rect key={`mine-${i}`} x={20} y={10 + i * 22} width="60" height="16" rx="3" className={i < yours ? 'explore-diagram__box' : 'explore-diagram__slot'} />
        ))}
        {[0, 1, 2].map((i) => (
          <rect key={`theirs-${i}`} x={140} y={10 + i * 22} width="60" height="16" rx="3" className={i < theirs ? 'explore-diagram__box explore-diagram__box--hl' : 'explore-diagram__slot'} />
        ))}
        <text x="50" y="78" textAnchor="middle" className="explore-diagram__label">yours</text>
        <text x="170" y="78" textAnchor="middle" className="explore-diagram__label">theirs</text>
      </svg>

      <dl className="explore-results">
        <div>
          <dt>Yours</dt>
          <dd>{yours}/3</dd>
        </div>
        <div>
          <dt>Theirs</dt>
          <dd>{theirs}/3</dd>
        </div>
        <div>
          <dt>Together</dt>
          <dd>{yours + theirs}/6</dd>
        </div>
      </dl>

      <p className="explore-details__muted">
        {matched
          ? `Matched with @${peer.handle}${peer.isSample ? ' (sample partner)' : ''}.`
          : 'Start Stranger 3+3 from the Together menu.'}
      </p>

      <Derivation>
        <p>
          Each side can share at most 3 boards, so a match shows at most 6 boards side by side. The board chips on the
          Pad are the picker; this card only counts what is picked.
        </p>
      </Derivation>
    </article>
  );
}

/* ---------- Rooms: study rooms this browser can reach ---------- */
function RoomsCard() {
  const [rooms, setRooms] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function load() {
    setBusy(true);
    setError('');
    try {
      setRooms(await listCreatedRooms(globalThis.localStorage, roomTransport));
    } catch (err) {
      setError(err.message || 'Could not list rooms.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="explore-card">
      <header className="explore-card__head">
        <h3 className="explore-card__title">Study rooms</h3>
        <span className="explore-card__tag">live</span>
      </header>
      <p className="explore-card__blurb">Rooms this browser can reach, each checked for real.</p>

      <button type="button" className="btn btn-sm" onClick={load} disabled={busy}>
        <RefreshCw size={12} /> {busy ? 'Checking…' : rooms ? 'Refresh rooms' : 'List my rooms'}
      </button>

      {error && (
        <p className="explore-command__error" role="alert">
          {error}
        </p>
      )}

      {rooms && (rooms.length === 0 ? (
        <p className="explore-command__hint">No rooms yet. Make one with Try a Study Room.</p>
      ) : (
        <ul className="explore-command__rooms">
          {rooms.map((r) => (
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
      ))}

      <p className="explore-command__hint">
        Send a room agent from the command bar: <code>release &lt;room&gt; to &lt;activity&gt;</code>.
      </p>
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
  if (result.kind === 'social') {
    const d = result.data;
    return {
      kind: 'social',
      title: 'Hangout capacity',
      lines: [
        `${d.people} ${d.people === 1 ? 'person' : 'people'} · ${d.sharedBoards} shared boards · ${d.totalBoxes} boxes`,
        `Voice mesh: ${d.connections} connection${d.connections === 1 ? '' : 's'}`,
        ...(d.overPad ? [`Over the pad: ${d.totalBoxes} boxes, the pad holds ${d.padLimit}.`] : []),
        ...(d.boardsCapped ? ['Boards capped at 3 per person.'] : []),
        ...(d.panesCapped ? ['Boxes capped at 15 per board.'] : []),
      ],
    };
  }
  if (result.kind === 'scroll') return { kind: 'scroll', title: `Scrolled to ${result.params.target}` };
  return null;
}

export default function ExploreView({
  onClose,
  board = null,
  voiceOn = false,
  voicePeers = [],
  strangerActive = false,
  strangerStatus = 'idle',
  strangerPeer = null,
  strangerMyIds = [],
}) {
  const [commandInput, setCommandInput] = useState('');
  const [commandOut, setCommandOut] = useState(null);
  const [prefillCapacity, setPrefillCapacity] = useState(null);
  const [prefillSeq, setPrefillSeq] = useState(0);
  const padBoxes = board?.threads?.length || 0;
  const padLimit = board?.maxComputers || 20;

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
        rooms = await listCreatedRooms(globalThis.localStorage, roomTransport);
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
        out = await releaseAgentToRoom({ ...result.params, transport: roomTransport });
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
    if (result.kind === 'social') {
      setPrefillCapacity({ seq, value: result.params });
      scrollToSection('explore-group-together');
    } else if (result.kind === 'scroll') {
      scrollToSection(result.data.elementId);
    }
    setCommandOut(outputFor(result));
  }

  return (
    <div className="explore-shell" role="region" aria-label="Explore Open Hop">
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
          placeholder="Try `social 2` · `rooms` · `release cellular to What is ATP?` · `help`"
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
          <Section id="together" icon={Users} title="Together" blurb="Open Hop's social versions, with the limits they really run on.">
            <CapacityCard prefill={prefillCapacity} padBoxes={padBoxes} padLimit={padLimit} />
            <VoiceCard voiceOn={voiceOn} peersCount={voicePeers.length} />
            <StrangerCard active={strangerActive} status={strangerStatus} peer={strangerPeer} mySharedIds={strangerMyIds} />
          </Section>
        </motion.div>

        <motion.div
          className="explore-group"
          initial="hidden"
          animate="show"
          variants={{ hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: EASE_OUT, delay: 0.06 } } }}
        >
          <Section id="rooms" icon={BookOpen} title="Rooms" blurb="Study together on a shared map.">
            <RoomsCard />
          </Section>
        </motion.div>
      </div>
    </div>
  );
}
