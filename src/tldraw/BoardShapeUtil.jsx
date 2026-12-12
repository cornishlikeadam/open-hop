import { HTMLContainer, Rectangle2d, ShapeUtil, T, resizeBox } from 'tldraw';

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
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '10px 12px 8px',
            flex: 'none',
          }}
        >
          <span
            aria-hidden="true"
            style={{ width: 8, height: 8, borderRadius: '50%', background: statusColor(meta), flex: 'none' }}
          />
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
          {boardType === 'video' && meta?.youtubeId ? (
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
                Video — open on the Pad to play
              </span>
            </>
          ) : isTerminal ? (
            <pre style={{ margin: 0, padding: 12, fontFamily: 'var(--font-mono)', fontSize: 12, whiteSpace: 'pre-wrap' }}>{`$ ls\nREADME.md  notes.md\n$ echo "Open Hop ready"\nOpen Hop ready_`}</pre>
          ) : (
            <div style={{ padding: 12, fontSize: 13, lineHeight: 1.45, overflow: 'auto', height: '100%' }}>
              {content || 'Empty board'}
            </div>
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

  indicator(shape) {
    return <rect width={shape.props.w} height={shape.props.h} rx={12} />;
  }

  onResize(shape, info) {
    return resizeBox(shape, info);
  }
}
