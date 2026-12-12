import { HTMLContainer, Rectangle2d, ShapeUtil, T, resizeBox, useEditor, useValue } from 'tldraw';
import RealTerminal from '../components/RealTerminal.jsx';
import { getBoardExecHandler } from './boardActions.js';

const TYPE_LABEL = {
  note: 'Note',
  video: 'Video',
  terminal: 'Terminal',
  prompt: 'Prompt Engineer',
  inspo: 'Inspo',
  utility: 'Utility',
  custom: 'Custom',
};

/** Mirrors the Pad status dot: stopped / human-wheel / co-pilot / running. */
function statusColor(meta) {
  if (!meta) return 'var(--color-sage)';
  if (meta.state === 'STOPPED' || meta.agentStatus === 'stopped') return 'var(--color-muted)';
  if (meta.controlHolder === 'human') return 'var(--color-amber)';
  if (meta.agentStatus === 'co-pilot') return 'var(--color-accent)';
  return 'var(--color-sage)';
}

const stopGesture = (e) => e.stopPropagation();

/**
 * Live body when the board is selected: real YouTube playback / real shell.
 * Posters otherwise, so dragging and perf stay tldraw-native. Pointer/wheel
 * events stop here so tldraw doesn't steal them for pan/zoom/drag.
 */
function LiveBody({ shape }) {
  const { boardType, meta, title } = shape.props;
  if (boardType === 'video' && meta?.youtubeId) {
    return (
      <div style={{ position: 'absolute', inset: 0 }} onPointerDown={stopGesture} onWheel={stopGesture}>
        <iframe
          title={title}
          src={`https://www.youtube-nocookie.com/embed/${meta.youtubeId}?autoplay=1&mute=1&playsinline=1&rel=0&modestbranding=1`}
          allow="autoplay; encrypted-media; picture-in-picture"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          style={{ width: '100%', height: '100%', border: 0, display: 'block', background: 'var(--color-media-black)' }}
        />
      </div>
    );
  }
  if (boardType === 'terminal') {
    const exec = getBoardExecHandler();
    if (!exec || !meta?.threadId) {
      return <pre style={{ margin: 0, padding: 12, fontFamily: 'var(--font-mono)', fontSize: 12, whiteSpace: 'pre-wrap' }}>{`$ ls\nREADME.md  notes.md\n$ echo "Open Hop ready"\nOpen Hop ready_`}</pre>;
    }
    if (exec && meta?.threadId) {
      const thread = { id: meta.threadId, title, computerId: meta.computerId || 'VM', files: {} };
      return (
        <div className="real-term-inline" style={{ position: 'absolute', inset: 0 }} onPointerDown={stopGesture} onWheel={stopGesture}>
          <RealTerminal thread={thread} onExecFallback={(cmd) => exec(meta.threadId, cmd)} />
        </div>
      );
    }
  }
  return null;
}

function BoardBody({ shape }) {
  const editor = useEditor();
  const isSelected = useValue(
    'board-shape-selected',
    () => editor.getSelectedShapeIds().includes(shape.id),
    [editor, shape.id],
  );
  const { w, h, title, boardType, content, meta } = shape.props;
  const isTerminal = boardType === 'terminal';
  return (
    <HTMLContainer
      style={{
        width: w,
        height: h,
        background: isTerminal ? 'var(--color-media-black)' : 'var(--color-surface)',
        border: '1px solid var(--color-line-med)',
        borderRadius: 'var(--radius-card)',
        boxShadow: 'var(--shadow-2)',
        overflow: 'hidden',
        color: isTerminal ? 'var(--color-terminal)' : 'var(--color-ink)',
        fontFamily: 'var(--font-sans)',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 12px 8px', flex: 'none' }}>
        <span aria-hidden="true" style={{ width: 8, height: 8, borderRadius: '50%', background: statusColor(meta), flex: 'none' }} />
        <strong style={{ fontSize: 15, fontWeight: 600, letterSpacing: '-0.01em', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{title}</strong>
        <span
          style={{
            marginLeft: 'auto',
            flex: 'none',
            padding: '2px 8px',
            borderRadius: 'var(--radius-xs)',
            fontSize: 11,
            fontWeight: 600,
            background: 'var(--color-surface-2)',
            color: 'var(--color-ink-2)',
          }}
        >
          {TYPE_LABEL[boardType] || boardType}
        </span>
      </div>
      {meta?.computerId && (
        <div style={{ padding: '0 12px 6px', fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--color-muted)' }}>
          {meta.computerId}
        </div>
      )}
      <div style={{ flex: 1, minHeight: 0, overflow: 'hidden', position: 'relative' }}>
        {isSelected ? (
          <LiveBody shape={shape} />
        ) : boardType === 'video' && meta?.youtubeId ? (
          <>
            <img
              src={`https://i.ytimg.com/vi/${meta.youtubeId}/hqdefault.jpg`}
              alt={title}
              style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
              draggable={false}
            />
            <span
              style={{
                position: 'absolute',
                left: 10,
                bottom: 10,
                padding: '2px 8px',
                borderRadius: 'var(--radius-pill)',
                background: 'var(--color-accent)',
                color: 'var(--color-on-accent)',
                fontSize: 11,
                fontWeight: 600,
              }}
            >
              Click board to play here
            </span>
          </>
        ) : isTerminal ? (
          <pre style={{ margin: 0, padding: 12, fontFamily: 'var(--font-mono)', fontSize: 12, whiteSpace: 'pre-wrap' }}>{`$ ls\nREADME.md  notes.md\n$ echo "Open Hop ready"\nOpen Hop ready_`}</pre>
        ) : (
          <div style={{ padding: 12, fontSize: 13, lineHeight: 1.45, overflow: 'auto', height: '100%' }}>{content || 'Empty board'}</div>
        )}
        {isSelected && boardType !== 'video' && boardType !== 'terminal' && (
          <div style={{ padding: 12, fontSize: 13, lineHeight: 1.45, overflow: 'auto', height: '100%' }}>{content || 'Empty board'}</div>
        )}
      </div>
      {meta?.contextUrl && (
        <div
          style={{
            flex: 'none',
            padding: '6px 12px',
            borderTop: '1px solid var(--color-line)',
            fontFamily: 'var(--font-mono)',
            fontSize: 11,
            color: 'var(--color-muted)',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {String(meta.contextUrl).replace(/^https?:\/\//, '')}
        </div>
      )}
    </HTMLContainer>
  );
}

export class BoardShapeUtil extends ShapeUtil {
  static type = 'board';
  static props = {
    w: T.number,
    h: T.number,
    title: T.string,
    boardType: T.string,
    content: T.optional(T.string),
    meta: T.optional(T.object),
  };

  getDefaultProps() {
    return { w: 320, h: 240, title: 'New Board', boardType: 'note', content: '' };
  }

  getGeometry(shape) {
    return new Rectangle2d({ width: shape.props.w, height: shape.props.h, isFilled: true });
  }

  component(shape) {
    return <BoardBody shape={shape} />;
  }

  indicator(shape) {
    return <rect width={shape.props.w} height={shape.props.h} rx={12} />;
  }

  onResize(shape, info) {
    return resizeBox(shape, info);
  }
}
