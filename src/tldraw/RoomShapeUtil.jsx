import { HTMLContainer, Rectangle2d, ShapeUtil, T, resizeBox } from 'tldraw';

const STATUS_COLOR = {
  'not-visited': 'var(--color-muted)',
  measured: 'var(--color-focus)',
  '3d-done': 'var(--color-sage)',
  'cant-enter': 'var(--color-error)',
  occupied: 'var(--color-amber)',
};

export class RoomShapeUtil extends ShapeUtil {
  static type = 'room';
  static props = {
    w: T.number,
    h: T.number,
    building: T.string,
    unitNumber: T.string,
    status: T.string,
    beds: T.optional(T.number),
    notes: T.optional(T.string),
  };

  getDefaultProps() {
    return { w: 220, h: 150, building: 'Sand', unitNumber: '', status: 'not-visited' };
  }

  getGeometry(shape) {
    return new Rectangle2d({ width: shape.props.w, height: shape.props.h, isFilled: true });
  }

  component(shape) {
    const { w, h, building, unitNumber, status, beds, notes } = shape.props;
    const color = STATUS_COLOR[status] || STATUS_COLOR['not-visited'];
    return (
      <HTMLContainer
        style={{
          width: w,
          height: h,
          background: 'var(--color-surface)',
          border: '1px solid var(--color-line-med)',
          borderTop: `4px solid ${color}`,
          borderRadius: 'var(--radius-card)',
          overflow: 'hidden',
          color: 'var(--color-ink)',
          fontFamily: 'var(--font-sans)',
          padding: 12,
          display: 'flex',
          flexDirection: 'column',
          gap: 6,
        }}
      >
        <strong style={{ fontSize: 15 }}>
          {building} {unitNumber}
        </strong>
        <span
          style={{
            alignSelf: 'flex-start',
            padding: '2px 8px',
            borderRadius: 'var(--radius-xs)',
            background: color,
            color: 'var(--color-on-accent)',
            fontSize: 11,
            fontWeight: 600,
          }}
        >
          {status}
        </span>
        <div style={{ fontSize: 12, color: 'var(--color-muted)' }}>
          {typeof beds === 'number' ? `${beds} beds` : 'Beds —'}
        </div>
        {notes && <div style={{ fontSize: 12, overflow: 'auto' }}>{notes}</div>}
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
