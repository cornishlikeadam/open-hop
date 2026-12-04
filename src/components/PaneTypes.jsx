import React, { useEffect, useRef, useState } from 'react';
import { Search, Play, Mic, Square, Bot, Minus, Plus, Save, ExternalLink } from 'lucide-react';
import RealTerminal from './RealTerminal';
import { searchTheWeb, runPaneHelper, runComputerAction } from '../lib/api';

export function searchQueryOf(thread) {
  const raw = String(thread?.contextUrl || '');
  if (!raw.startsWith('hop://search')) return '';
  try {
    return new URL(raw.replace('hop://', 'https://hop.local/')).searchParams.get('q') || '';
  } catch {
    return '';
  }
}

/** Search pane: web results, or videos when you ask for videos. Tap one to open it beside. */
export function SearchPane({ thread, onOpenResult, onSearch }) {
  const initial = searchQueryOf(thread) || thread.title || '';
  const [q, setQ] = useState(initial);
  const [kind, setKind] = useState('');
  const [state, setState] = useState({ loading: true, results: [], error: '', provider: '', kind: '' });

  const run = async (query, k = kind) => {
    if (!query.trim()) return;
    setState((s) => ({ ...s, loading: true, error: '' }));
    try {
      const out = await searchTheWeb(query, k);
      setState({ loading: false, results: out.results || [], error: '', provider: out.provider, kind: out.kind });
    } catch (err) {
      setState({ loading: false, results: [], error: err.message || 'Search failed.', provider: '', kind: '' });
    }
  };

  useEffect(() => {
    run(initial, '');
  }, [initial]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="pane-search">
      <form
        className="pane-browser__address"
        onSubmit={(e) => {
          e.preventDefault();
          onSearch?.(thread.id, q);
          run(q);
        }}
      >
        <Search size={13} />
        <input value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search the web" placeholder="Search the web or videos" />
        <select value={kind} onChange={(e) => { setKind(e.target.value); run(q, e.target.value); }} aria-label="Result type">
          <option value="">Auto</option>
          <option value="web">Web</option>
          <option value="video">Videos</option>
        </select>
        <button type="submit" className="btn btn-sm">Go</button>
      </form>
      {state.loading ? (
        <p className="panes-loading" role="status">Searching…</p>
      ) : state.error ? (
        <p className="panes-blocked" role="alert">{state.error}</p>
      ) : !state.results.length ? (
        <p className="panes-brief">No results. Try other words.</p>
      ) : (
        <ol className={`pane-search__list ${state.kind === 'video' ? 'pane-search__list--video' : ''}`}>
          {state.results.map((r) => (
            <li key={r.url}>
              <button type="button" className="pane-search__hit" onClick={(e) => { e.stopPropagation(); onOpenResult(r); }}>
                {r.thumbnail && <img src={r.thumbnail} alt="" loading="lazy" />}
                <span>
                  <strong>{r.title}</strong>
                  <em>{r.site}</em>
                  {r.snippet && <small>{r.snippet}</small>}
                </span>
              </button>
            </li>
          ))}
        </ol>
      )}
      {state.provider && <p className="pane-search__src">Results from {state.provider === 'brave' ? 'Brave Search' : state.provider === 'youtube-api' || state.provider === 'youtube-page' ? 'YouTube' : state.provider === 'wikipedia' ? 'Wikipedia (add a Brave key for full web results)' : 'DuckDuckGo'} · tap one to open it beside this pane</p>}
    </div>
  );
}

/** Reader: the page's text in a calm reading column. */
export function ReaderPane({ thread }) {
  const url = /^https?:/.test(thread.contextUrl || '') ? thread.contextUrl : '';
  const [page, setPage] = useState(null);
  const [error, setError] = useState('');
  const [size, setSize] = useState(17);
  useEffect(() => {
    if (!url) return;
    let live = true;
    runComputerAction(thread.id, 'navigate', { url }, 'owner')
      .then((res) => {
        const b = res.thread?.browser || res.result || res.board?.threads?.find((t) => t.id === thread.id)?.browser;
        if (live) setPage(b || null);
      })
      .catch((err) => live && setError(err.message || 'Could not read this page.'));
    return () => { live = false; };
  }, [url, thread.id]);
  if (!url) return <p className="panes-brief">Open a page in this pane to read it here.</p>;
  return (
    <article className="pane-reader" style={{ fontSize: size }}>
      <div className="pane-reader__tools">
        <button type="button" className="btn btn-sm" aria-label="Smaller text" onClick={() => setSize((s) => Math.max(13, s - 1))}><Minus size={12} /></button>
        <button type="button" className="btn btn-sm" aria-label="Larger text" onClick={() => setSize((s) => Math.min(26, s + 1))}><Plus size={12} /></button>
        <a className="btn btn-sm" href={url} target="_blank" rel="noopener noreferrer"><ExternalLink size={12} /> Source</a>
      </div>
      {error ? <p role="alert">{error}</p> : !page ? <p role="status">Reading…</p> : (
        <>
          <h3>{page.title}</h3>
          {String(page.textPreview || '').split(/\n{2,}|(?<=[.!?])\s{2,}/).filter(Boolean).map((para, i) => <p key={i}>{para}</p>)}
        </>
      )}
    </article>
  );
}

/** Audio: play a sound link, or record from the mic with a live level meter. */
export function AudioPane({ thread }) {
  const src = /^https?:.*\.(mp3|m4a|wav|ogg|aac)(\?|$)/i.test(thread.contextUrl || '') ? thread.contextUrl : '';
  const [rec, setRec] = useState(null);
  const [clips, setClips] = useState([]);
  const [level, setLevel] = useState(0);
  const [error, setError] = useState('');
  const raf = useRef(0);

  const start = async () => {
    setError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const ctx = new AudioContext();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      ctx.createMediaStreamSource(stream).connect(analyser);
      const buf = new Uint8Array(analyser.fftSize);
      const tick = () => {
        analyser.getByteTimeDomainData(buf);
        let peak = 0;
        for (const v of buf) peak = Math.max(peak, Math.abs(v - 128));
        setLevel(peak / 128);
        raf.current = requestAnimationFrame(tick);
      };
      tick();
      const mr = new MediaRecorder(stream);
      const chunks = [];
      mr.ondataavailable = (e) => chunks.push(e.data);
      mr.onstop = () => {
        cancelAnimationFrame(raf.current);
        setLevel(0);
        stream.getTracks().forEach((t) => t.stop());
        ctx.close();
        const url = URL.createObjectURL(new Blob(chunks, { type: mr.mimeType }));
        setClips((c) => [{ url, at: new Date().toLocaleTimeString() }, ...c].slice(0, 6));
      };
      mr.start();
      setRec(mr);
    } catch (err) {
      setError(err.message || 'Microphone access failed.');
    }
  };
  const stop = () => {
    rec?.stop();
    setRec(null);
  };
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  return (
    <div className="pane-audio">
      {src && <audio controls src={src} preload="none" />}
      <div className="pane-audio__meter" aria-hidden="true"><span style={{ transform: `scaleX(${Math.min(1, level * 1.6)})` }} /></div>
      <button type="button" className={`btn btn-sm ${rec ? 'btn-warn' : 'btn-primary'}`} onClick={(e) => { e.stopPropagation(); rec ? stop() : start(); }}>
        {rec ? <><Square size={12} /> Stop</> : <><Mic size={12} /> Record</>}
      </button>
      {error && <p role="alert" className="pane-video__hint">{error}</p>}
      <ul className="pane-audio__clips">
        {clips.map((c) => <li key={c.url}><Play size={11} /> {c.at} <audio controls src={c.url} /></li>)}
      </ul>
    </div>
  );
}

/** Document: notes saved into this pane's files, with helper reports one tap away. */
export function DocPane({ thread, reports = [] }) {
  const [text, setText] = useState(thread.files?.['doc.md'] || '');
  const [saved, setSaved] = useState('');
  const timer = useRef(0);
  const save = async (value) => {
    try {
      await runComputerAction(thread.id, 'files_write', { path: 'doc.md', contents: value }, 'owner');
      setSaved(`Saved ${new Date().toLocaleTimeString()}`);
    } catch (err) {
      setSaved(err.message || 'Not saved');
    }
  };
  const onChange = (value) => {
    setText(value);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => save(value), 1200);
  };
  return (
    <div className="pane-doc">
      <div className="pane-reader__tools">
        <button type="button" className="btn btn-sm" onClick={() => save(text)}><Save size={12} /> Save</button>
        {reports.length > 0 && (
          <button type="button" className="btn btn-sm" onClick={() => onChange(`${text}${text ? '\n\n' : ''}${reports.map((r) => r.body).join('\n\n')}`)}>
            <Bot size={12} /> Add helper reports ({reports.length})
          </button>
        )}
        <span className="pane-search__src">{saved}</span>
      </div>
      <textarea value={text} onChange={(e) => onChange(e.target.value)} onClick={(e) => e.stopPropagation()} aria-label="Document" placeholder="Write here. It saves as you type." />
    </div>
  );
}

/** Code: a real in-browser terminal when the page allows it, the sandboxed shell otherwise. */
export function CodePane({ thread }) {
  return (
    <div className="pane-code" onClick={(e) => e.stopPropagation()}>
      <RealTerminal thread={thread} onExecFallback={(command) => runComputerAction(thread.id, 'exec', { command }, 'owner')} />
    </div>
  );
}

/** The pane's AI helper: does its job, shows the answer, and reports to the parent board. */
export function HelperBar({ thread, onBoardChange }) {
  const [busy, setBusy] = useState(false);
  const [out, setOut] = useState(null);
  const go = async (e) => {
    e.stopPropagation();
    setBusy(true);
    try {
      const res = await runPaneHelper(thread.id);
      setOut(res);
      if (res.board) onBoardChange?.(res.board);
    } catch (err) {
      setOut({ mode: 'error', answer: err.message });
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="pane-helper" onClick={(e) => e.stopPropagation()}>
      <button type="button" className="btn btn-sm" onClick={go} disabled={busy}>
        <Bot size={12} /> {busy ? 'Helper working…' : 'Run helper'}
      </button>
      {out && (
        <details open className={`pane-helper__out pane-helper__out--${out.mode}`}>
          <summary>{out.mode === 'live-llm' ? `Report sent to the board · ${out.provider}` : out.mode === 'needs-key' ? 'Needs an AI key' : 'Helper'}</summary>
          <div>{out.mode === 'needs-key' ? 'Add GROQ_API_KEY (free) in Vercel and helpers will compare, read and report here.' : out.answer}</div>
        </details>
      )}
    </div>
  );
}
