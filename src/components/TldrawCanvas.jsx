import React, { useEffect, useRef, useState } from 'react';
import { Tldraw } from 'tldraw';
import 'tldraw/tldraw.css';
import { useSync } from '@tldraw/sync';
import { BoardShapeUtil } from '../tldraw/BoardShapeUtil.jsx';
import { RoomShapeUtil } from '../tldraw/RoomShapeUtil.jsx';
import { threadsToBoardShapes, linksToArrows, shapePatch } from '../lib/tldraw-migrate.js';

const shapeUtils = [BoardShapeUtil, RoomShapeUtil];
const SYNC_BASE = (import.meta.env.VITE_TLDRAW_SYNC_URL || '').replace(/\/$/, '');

function storageKey(roomId) {
  return `openhop_tldraw_${roomId}`;
}

/** First load: stored snapshot wins; otherwise seed from the live Pad board. */
function seedEditor(editor, roomId, threads, links) {
  try {
    const raw = localStorage.getItem(storageKey(roomId));
    if (raw) {
      editor.loadSnapshot(JSON.parse(raw));
      return 'snapshot';
    }
  } catch {
    // Corrupt snapshot: fall through to a fresh migration.
  }
  const shapes = threadsToBoardShapes(threads);
  if (shapes.length) {
    editor.createShapes([...shapes, ...linksToArrows(threads, links)]);
    editor.zoomToFit();
  }
  return 'migrated';
}

function useLocalPersistence(editorRef, roomId) {
  useEffect(() => {
    const editor = editorRef.current;
    if (!editor) return undefined;
    let timer = null;
    const unlisten = editor.store.listen(
      () => {
        clearTimeout(timer);
        timer = setTimeout(() => {
          try {
            localStorage.setItem(storageKey(roomId), JSON.stringify(editor.getSnapshot()));
          } catch {
            // Storage quota: canvas stays live in-memory this session.
          }
        }, 400);
      },
      { source: 'all', scope: 'document' },
    );
    return () => {
      clearTimeout(timer);
      unlisten();
    };
  }, [editorRef, roomId]);
}

function LocalCanvas({ roomId, threads, links, onEditor }) {
  const editorRef = useRef(null);
  useLocalPersistence(editorRef, roomId);
  return (
    <Tldraw
      shapeUtils={shapeUtils}
      onMount={(editor) => {
        editorRef.current = editor;
        onEditor?.(editor);
        seedEditor(editor, roomId, threads, links);
      }}
    />
  );
}

/** tldraw sync: one websocket room per logical pad. Needs a TLSync server
 *  (VITE_TLDRAW_SYNC_URL, e.g. wss://sync.example.com/<roomId> is built here). */
function SyncCanvas({ roomId, onEditor }) {
  const store = useSync({ uri: `${SYNC_BASE}/${encodeURIComponent(roomId)}` });
  if (store.status === 'loading') return <div className="tldraw-canvas__state">Connecting to canvas room…</div>;
  if (store.status === 'error') {
    return (
      <div className="tldraw-canvas__state" role="alert">
        Canvas sync failed: {store.error?.message || 'unknown error'}
      </div>
    );
  }
  return <Tldraw store={store.store} shapeUtils={shapeUtils} onMount={(editor) => onEditor?.(editor)} />;
}

export default function TldrawCanvas({ threads = [], links = [], roomId = 'open-hop-main', onSyncThread }) {
  const [editor, setEditor] = useState(null);
  const [notice, setNotice] = useState('');

  // Write-back: local board edits (move/resize/rename) PATCH the server thread,
  // debounced per thread. Remote sync edits are not echoed back.
  useEffect(() => {
    if (!editor || !onSyncThread) return undefined;
    const timers = new Map();
    const unlisten = editor.store.listen(
      ({ changes }) => {
        for (const [before, after] of Object.entries(changes.updated)) {
          void before;
          const rec = after?.[1];
          if (!rec || rec.typeName !== 'shape' || rec.type !== 'board') continue;
          const threadId = rec.props?.meta?.threadId;
          if (!threadId) continue;
          const patch = shapePatch(after[0], rec);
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

  const resetToPad = () => {
    if (!editor) return;
    try {
      localStorage.removeItem(storageKey(roomId));
      editor.selectAll('page');
      editor.deleteShapes(editor.getSelectedShapeIds());
      editor.createShapes([...threadsToBoardShapes(threads), ...linksToArrows(threads, links)]);
      editor.zoomToFit();
      setNotice('Canvas re-seeded from the Pad board.');
    } catch (err) {
      setNotice(`Reset failed: ${err.message}`);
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

  return (
    <section className="tldraw-canvas" aria-label="Tldraw canvas (parity preview)">
      <div className="tldraw-canvas__bar">
        <span className="mono-tag mono-tag--cobalt">Canvas · tldraw parity preview</span>
        <span className="tldraw-canvas__mode">
          {SYNC_BASE ? `synced room: ${roomId}` : 'local persistence (set VITE_TLDRAW_SYNC_URL for sync)'}
        </span>
        <span className="tldraw-canvas__spacer" />
        {notice && <span role="status">{notice}</span>}
        <button type="button" className="btn btn-sm" onClick={resetToPad} disabled={!editor}>
          Re-seed from Pad
        </button>
        <button type="button" className="btn btn-sm" onClick={exportSnapshot} disabled={!editor}>
          Export snapshot
        </button>
      </div>
      <div className="tldraw-canvas__stage">
        {SYNC_BASE ? (
          <SyncCanvas roomId={roomId} onEditor={setEditor} />
        ) : (
          <LocalCanvas roomId={roomId} threads={threads} links={links} onEditor={setEditor} />
        )}
      </div>
    </section>
  );
}
