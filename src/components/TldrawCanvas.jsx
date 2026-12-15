import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Tldraw } from 'tldraw';
import 'tldraw/tldraw.css';
import { useSync } from '@tldraw/sync';
import { BoardShapeUtil } from '../tldraw/BoardShapeUtil.jsx';
import { RoomShapeUtil } from '../tldraw/RoomShapeUtil.jsx';
import { threadsToBoardShapes, linksToBoundArrows, shapePatch } from '../lib/tldraw-migrate.js';
import { registerBoardExecHandler } from '../tldraw/boardActions.js';

const shapeUtils = [BoardShapeUtil, RoomShapeUtil];

/**
 * Plain-language Canvas error state (state layer): no raw stack, and no
 * destructive hard reset — saved boards are untouched by a reload.
 */
function CanvasErrorFallback() {
  return (
    <div className="tldraw-canvas__state" role="alert">
      <h2>Canvas hit a snag</h2>
      <p>Your saved boards are safe. Reload the canvas to try again.</p>
      <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>
        Reload canvas
      </button>
    </div>
  );
}

const canvasComponents = { ErrorFallback: CanvasErrorFallback };
const ENV_SYNC_BASE = (import.meta.env.VITE_TLDRAW_SYNC_URL || '').replace(/\/$/, '');

function storageKey(roomId) {
  return `openhop_tldraw_${roomId}`;
}
function backupKey(roomId) {
  return `openhop_tldraw_${roomId}_backup`;
}

function readLocal(roomId) {
  try {
    const raw = localStorage.getItem(storageKey(roomId));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    // New format wraps {snapshot, savedAt}; legacy stored the raw snapshot.
    if (parsed && parsed.snapshot && parsed.savedAt) return parsed;
    if (parsed && parsed.store) return { snapshot: parsed, savedAt: null };
    return null;
  } catch {
    return null;
  }
}

function writeLocal(roomId, snapshot) {
  try {
    localStorage.setItem(storageKey(roomId), JSON.stringify({ snapshot, savedAt: new Date().toISOString() }));
    return true;
  } catch {
    return false;
  }
}

let csrfCache = null;
async function csrfToken() {
  if (csrfCache) return csrfCache;
  try {
    const res = await fetch('/api/session');
    const data = await res.json();
    csrfCache = data.csrfToken || null;
  } catch {
    csrfCache = null;
  }
  return csrfCache;
}

async function fetchServerSnapshot(roomId) {
  try {
    const res = await fetch(`/api/canvas/${encodeURIComponent(roomId)}/snapshot`);
    if (!res.ok) return null;
    const data = await res.json();
    return data?.snapshot ? { snapshot: data.snapshot, savedAt: data.savedAt || null } : null;
  } catch {
    return null;
  }
}

async function putServerSnapshot(roomId, snapshot) {
  const token = await csrfToken();
  const res = await fetch(`/api/canvas/${encodeURIComponent(roomId)}/snapshot`, {
    method: 'PUT',
    headers: { 'content-type': 'application/json', ...(token ? { 'x-csrf-token': token } : {}) },
    body: JSON.stringify({ snapshot }),
  });
  if (!res.ok) throw new Error(`save failed (${res.status})`);
  return res.json();
}

/** Sync base: explicit env wins; otherwise same-origin when the standalone
 *  server advertises tldrawSync in /api/health (dev page on 5179 -> API 8789). */
async function resolveSyncBase() {
  if (ENV_SYNC_BASE) return ENV_SYNC_BASE;
  try {
    const res = await fetch('/api/health');
    const data = await res.json();
    if (!data.tldrawSync) return '';
    const { protocol, hostname, port } = window.location;
    const wsProto = protocol === 'https:' ? 'wss:' : 'ws:';
    const wsPort = port === '5179' ? ':8789' : port ? `:${port}` : '';
    return `${wsProto}//${hostname}${wsPort}/tldraw`;
  } catch {
    return '';
  }
}

function SyncCanvas({ roomId, syncBase, onEditor, onError, onReady }) {
  const store = useSync({ uri: `${syncBase}/${encodeURIComponent(roomId)}` });
  useEffect(() => {
    if (store.status === 'error') onError?.(store.error?.message || 'connection failed');
    if (store.status === 'synced-remote') onReady?.();
  }, [store.status, store.error, onError, onReady]);
  if (store.status === 'loading') return <div className="tldraw-canvas__state">Connecting to the canvas room…</div>;
  if (store.status === 'error') return null;
  return <Tldraw store={store.store} shapeUtils={shapeUtils} components={canvasComponents} onMount={(editor) => onEditor?.(editor)} />;
}

export default function TldrawCanvas({ threads = [], links = [], roomId = 'open-hop-main', onSyncThread, onComputerAction }) {
  const [editor, setEditor] = useState(null);
  const [seeded, setSeeded] = useState(false);
  const [syncBase, setSyncBase] = useState(null); // null = resolving
  const [forceLocal, setForceLocal] = useState(false);
  const [syncError, setSyncError] = useState('');
  const [saveState, setSaveState] = useState('idle'); // idle|saving|saved|local
  const [confirmReset, setConfirmReset] = useState(false);
  const [hasBackup, setHasBackup] = useState(() => Boolean(localStorage.getItem(backupKey(roomId))));
  const [shapeCount, setShapeCount] = useState(0);
  const saveTimer = useRef(null);
  const threadsRef = useRef(threads);
  const linksRef = useRef(links);
  threadsRef.current = threads;
  linksRef.current = links;

  useEffect(() => {
    let alive = true;
    resolveSyncBase().then((base) => {
      if (alive) setSyncBase(base);
    });
    return () => {
      alive = false;
    };
  }, []);

  // Live terminal inside board shapes execs through the same App handler as the Pad.
  useEffect(() => {
    registerBoardExecHandler(
      onComputerAction ? (threadId, command) => onComputerAction(threadId, 'exec', { command }, 'owner') : null,
    );
    return () => registerBoardExecHandler(null);
  }, [onComputerAction]);

  const useSyncMode = Boolean(syncBase) && !forceLocal && !syncError;

  const persist = useCallback(
    (snap) => {
      writeLocal(roomId, snap);
      setSaveState('saving');
      putServerSnapshot(roomId, snap)
        .then(() => aliveSave())
        .catch(() => {
          if (aliveRef.current) setSaveState('local');
        });
      function aliveSave() {
        if (aliveRef.current) setSaveState('saved');
      }
    },
    [roomId],
  );
  const aliveRef = useRef(true);
  useEffect(() => () => {
    aliveRef.current = false;
  }, []);

  const seedFromPad = useCallback(
    (ed) => {
      ed.selectAll('page');
      ed.deleteShapes(ed.getSelectedShapeIds());
      const boards = threadsToBoardShapes(threadsRef.current);
      const { arrows, bindings } = linksToBoundArrows(threadsRef.current, linksRef.current);
      ed.createShapes([...boards, ...arrows]);
      if (bindings.length) ed.createBindings(bindings);
      ed.zoomToFit();
    },
    [],
  );

  // Local mode: server snapshot > newer local copy > Pad migration.
  const handleLocalMount = useCallback(
    async (ed) => {
      setEditor(ed);
      const [server, local] = await Promise.all([fetchServerSnapshot(roomId), Promise.resolve(readLocal(roomId))]);
      const localNewer = local?.savedAt && (!server?.savedAt || local.savedAt > server.savedAt);
      const pick = localNewer ? local : server || local;
      if (pick?.snapshot) {
        try {
          ed.loadSnapshot(pick.snapshot);
        } catch {
          seedFromPad(ed);
        }
      } else {
        seedFromPad(ed);
      }
      setSeeded(true);
      setShapeCount(ed.getCurrentPageShapes().length);
    },
    [roomId, seedFromPad],
  );

  // Persistence (local mode only; sync mode persists via the room).
  useEffect(() => {
    if (!editor || useSyncMode || !seeded) return undefined;
    const unlisten = editor.store.listen(
      () => {
        setShapeCount(editor.getCurrentPageShapes().length);
        clearTimeout(saveTimer.current);
        saveTimer.current = setTimeout(() => persist(editor.getSnapshot()), 800);
      },
      { source: 'all', scope: 'document' },
    );
    return () => {
      clearTimeout(saveTimer.current);
      unlisten();
    };
  }, [editor, useSyncMode, seeded, persist]);

  // Write-back to Pad threads (local edits only, debounced per thread).
  useEffect(() => {
    if (!editor || !onSyncThread) return undefined;
    const timers = new Map();
    const unlisten = editor.store.listen(
      ({ changes }) => {
        for (const [, pair] of Object.entries(changes.updated)) {
          const rec = pair?.[1];
          if (!rec || rec.typeName !== 'shape' || rec.type !== 'board') continue;
          const threadId = rec.props?.meta?.threadId;
          if (!threadId) continue;
          const patch = shapePatch(pair[0], rec);
          if (!patch) continue;
          clearTimeout(timers.get(threadId));
          timers.set(
            threadId,
            setTimeout(() => onSyncThread(threadId, patch), 800),
          );
        }
      },
      { source: 'user', scope: 'document' },
    );
    return () => {
      for (const t of timers.values()) clearTimeout(t);
      unlisten();
    };
  }, [editor, onSyncThread]);

  const backupCurrent = () => {
    if (!editor) return;
    try {
      localStorage.setItem(backupKey(roomId), JSON.stringify({ snapshot: editor.getSnapshot(), savedAt: new Date().toISOString() }));
      setHasBackup(true);
    } catch {
      // Quota: reset proceeds without backup only after explicit confirm.
    }
  };

  const doReset = () => {
    if (!editor) return;
    backupCurrent();
    seedFromPad(editor);
    persist(editor.getSnapshot());
    setConfirmReset(false);
  };

  const doRestore = () => {
    if (!editor) return;
    try {
      const raw = localStorage.getItem(backupKey(roomId));
      if (!raw) return;
      const parsed = JSON.parse(raw);
      editor.loadSnapshot(parsed.snapshot || parsed);
      persist(editor.getSnapshot());
    } catch {
      // Corrupt backup: leave canvas as-is.
    }
  };

  const exportSnapshot = () => {
    if (!editor) return;
    const blob = new Blob([JSON.stringify(editor.getSnapshot(), null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `openhop-canvas-${roomId}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const statusText =
    syncBase === null
      ? 'Checking sync…'
      : useSyncMode
        ? syncError
          ? 'Sync unavailable'
          : 'Synced live'
        : saveState === 'saving'
          ? 'Saving…'
          : saveState === 'saved'
            ? 'Saved to server'
            : saveState === 'local'
              ? 'Saved on this device only'
              : 'Local canvas';

  return (
    <section className="tldraw-canvas" aria-label="Tldraw canvas">
      <div className="tldraw-canvas__bar">
        <span className="tldraw-canvas__title">Canvas</span>
        <span className="mono-tag mono-tag--cobalt">{roomId}</span>
        <span className={`tldraw-canvas__status ${useSyncMode ? 'is-live' : ''}`} role="status">
          <i aria-hidden="true" />
          {statusText}
        </span>
        <span className="tldraw-canvas__spacer" />
        {hasBackup && !confirmReset && (
          <button type="button" className="btn btn-sm" onClick={doRestore}>
            Restore backup
          </button>
        )}
        <button type="button" className="btn btn-sm" onClick={exportSnapshot} disabled={!editor}>
          Export
        </button>
        {!confirmReset ? (
          <button type="button" className="btn btn-sm" onClick={() => setConfirmReset(true)} disabled={!editor}>
            Re-seed from Pad
          </button>
        ) : (
          <span className="tldraw-canvas__confirm" role="alert">
            Replace this layout with the Pad board? Your current canvas is backed up first.
            <button type="button" className="btn btn-primary btn-sm" onClick={doReset}>
              Back up &amp; re-seed
            </button>
            <button type="button" className="btn btn-sm" onClick={() => setConfirmReset(false)}>
              Cancel
            </button>
          </span>
        )}
      </div>

      {syncError && !forceLocal && (
        <div className="tldraw-canvas__notice" role="alert">
          <span>Live sync couldn't connect. Your saved canvas still loads locally.</span>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => {
              setSyncError('');
              setForceLocal(true);
            }}
          >
            Continue locally
          </button>
        </div>
      )}

      <div className="tldraw-canvas__stage">
        {syncBase === null ? (
          <div className="tldraw-canvas__state">Loading canvas…</div>
        ) : useSyncMode ? (
          <SyncCanvas
            roomId={roomId}
            syncBase={syncBase}
            onEditor={(ed) => {
              setEditor(ed);
              setSeeded(true);
              setShapeCount(ed.getCurrentPageShapes().length);
            }}
            onError={setSyncError}
            onReady={() => {}}
          />
        ) : (
          <Tldraw shapeUtils={shapeUtils} components={canvasComponents} onMount={(ed) => void handleLocalMount(ed)} />
        )}
        {seeded && shapeCount === 0 && (
          <div className="tldraw-canvas__empty">
            <strong>Nothing here yet</strong>
            <span>Re-seed from Pad to bring your boards over — or just start drawing.</span>
          </div>
        )}
      </div>
    </section>
  );
}
