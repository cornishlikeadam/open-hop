import React, { useRef } from 'react';
import {
  motion,
  useInView,
  useScroll,
  useTransform,
  useSpring,
} from 'framer-motion';
import {
  Sparkles,
  ArrowRight,
  Compass,
  Layers,
  ShieldCheck,
  Radio,
  MapPin,
  Cpu,
} from 'lucide-react';

/**
 * GPU-composited clip-path + opacity text reveal (60fps, transform/clip-path only).
 * Observes an unclipped outer wrapper so IntersectionObserver never stalls on clipped children.
 */
function ClipReveal({ children, delay = 0, immediate = false, className = '' }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount: 0.05 });
  const visible = immediate || inView;

  return (
    <div ref={ref} className={className}>
      <motion.div
        initial={{ clipPath: 'inset(0% 0% 100% 0%)', opacity: 0, y: 20 }}
        animate={
          visible
            ? { clipPath: 'inset(0% 0% 0% 0%)', opacity: 1, y: 0 }
            : { clipPath: 'inset(0% 0% 100% 0%)', opacity: 0, y: 20 }
        }
        transition={{
          duration: 0.68,
          delay,
          ease: [0.22, 1, 0.36, 1],
        }}
        style={{ willChange: 'transform, opacity, clip-path' }}
      >
        {children}
      </motion.div>
    </div>
  );
}

const STICKY_CHAPTERS = [
  {
    num: '01',
    eyebrow: 'SPATIAL BROWSER PAD',
    title: 'Tabs laid out like paper on a studio desk.',
    body: 'Instead of burying ideas inside 40 cramped browser tabs, Open Hop lets you spread live web cards across an airy dot-grid pad and connect how they relate with curved organic branches.',
    accent: '#fbf3cc',
    tag: 'PAN · ZOOM · BRANCH',
    metric: 'Infinite dot-grid',
  },
  {
    num: '02',
    eyebrow: 'OPEN-LANE CONTEXT',
    title: 'Thread notes & spatial pins right beside the page.',
    body: 'Open any card for a calm side-by-side sheet: the live design or URL on the left, threaded team notes and exact (x%, y%) pins on the right — accessible via frictionless signed-cookie handles.',
    accent: '#e4f2f9',
    tag: 'SIDE-BY-SIDE SHEET',
    metric: '(x%, y%) exact pins',
  },
  {
    num: '03',
    eyebrow: 'LAMP BUNNY MINI BRIDGE',
    title: 'Accessible via Lamp Bunny Mini for extra desk effects.',
    body: 'Run Open Hop standalone in any browser, or pair it with Lamp Bunny Mini to unlock physical desk presence: 2700K warm brow glow on saves, 4-DOF expressive ear cues on pin drops, and consent-first memory.',
    accent: '#dcf4e8',
    tag: 'EXTRA EFFECTS MODE',
    metric: '2700K + 4-DOF ears',
  },
  {
    num: '04',
    eyebrow: 'ROBOTIC DISCIPLINE',
    title: 'Human warmth first. Quiet craft underneath.',
    body: 'Robotic Discipline builds calm, tactile tools where AI behaves like a respectful studio partner — auditing every generated palette to WCAG 2.1 AA and never saving a draft without your nod.',
    accent: '#eadbc0',
    tag: 'POP ART × CLAY',
    metric: 'WCAG 2.1 AA healed',
  },
];

function StickyChapterVisual({ index, scrollYProgress }) {
  const start = index * 0.25;
  const end = start + 0.25;
  const fadeIn = Math.max(0, start - 0.04);
  const fadeOut = Math.min(1, end + 0.04);

  const opacity = useTransform(
    scrollYProgress,
    index === 0
      ? [0, 0.2, 0.27]
      : index === 3
        ? [0.71, 0.78, 1]
        : [fadeIn, start + 0.05, end - 0.04, fadeOut],
    index === 0 ? [1, 1, 0] : index === 3 ? [0, 1, 1] : [0, 1, 1, 0]
  );

  const y = useTransform(
    scrollYProgress,
    index === 0 ? [0, 0.25] : [fadeIn, start + 0.06, end],
    index === 0 ? [0, -24] : [36, 0, -24]
  );

  const scale = useTransform(
    scrollYProgress,
    index === 0 ? [0, 0.25] : [fadeIn, start + 0.06, end],
    index === 0 ? [1, 0.96] : [0.94, 1, 0.96]
  );

  const chapter = STICKY_CHAPTERS[index];

  return (
    <motion.div
      className="sticky-visual-card"
      style={{
        opacity,
        y,
        scale,
        background: chapter.accent,
        willChange: 'transform, opacity',
      }}
    >
      <div className="sticky-visual-card__head">
        <span className="mono-tag">{chapter.num} · {chapter.tag}</span>
        <span className="sticky-visual-card__metric">{chapter.metric}</span>
      </div>

      {index === 0 && (
        <div className="about-mini-map" aria-hidden="true">
          <svg viewBox="0 0 360 190" className="about-mini-map__svg">
            <path d="M 118 96 C 154 96, 156 54, 198 54" className="pad-edge-path pad-edge-path--active" />
            <path d="M 118 96 C 154 96, 156 140, 198 140" className="pad-edge-path" />
          </svg>
          <div className="about-mini-node" style={{ left: 16, top: 56 }}>
            <div className="about-mini-node__bar" />
            <strong>Open Hop Hub</strong>
            <span>pad://studio</span>
          </div>
          <div className="about-mini-node" style={{ right: 16, top: 18 }}>
            <div className="about-mini-node__bar about-mini-node__bar--sky" />
            <strong>Visual Tab</strong>
            <span>2 notes · 2 pins</span>
          </div>
          <div className="about-mini-node" style={{ right: 16, bottom: 16 }}>
            <div className="about-mini-node__bar about-mini-node__bar--sage" />
            <strong>WCAG Tokens</strong>
            <span>AA 6.1:1</span>
          </div>
        </div>
      )}

      {index === 1 && (
        <div className="about-split-preview" aria-hidden="true">
          <div className="about-split-preview__left">
            <span className="mini-pill mini-pill--sage">LIVE PAGE</span>
            <div className="about-pin-badge">1</div>
            <strong>Primary CTA Specimen</strong>
            <span style={{ fontSize: '0.74rem', color: 'var(--color-muted)' }}>Anchored at 24%, 83%</span>
          </div>
          <div className="about-split-preview__right">
            <span className="mini-pill mini-pill--cobalt">THREAD</span>
            <p style={{ margin: 0, fontSize: '0.78rem' }}>
              <strong>@kendren</strong> pinned crimson CTA — passes AA cleanly.
            </p>
            <span className="mini-pill">✨ 2 · 👏 1</span>
          </div>
        </div>
      )}

      {index === 2 && (
        <div className="about-bunny-preview" aria-hidden="true">
          <div className="bunny-silhouette">
            <span className="bunny-ear bunny-ear--l" />
            <span className="bunny-ear bunny-ear--r" />
            <div className="bunny-head">
              <span className="bunny-brow-glow" />
              <span className="bunny-eye" />
              <span className="bunny-eye" />
            </div>
          </div>
          <div style={{ display: 'grid', gap: '0.35rem' }}>
            <span className="mono-tag mono-tag--sage">LAMP BUNNY MINI LINKED</span>
            <strong style={{ fontSize: '1.05rem' }}>2700K Desk Glow + 4-DOF Ear Cues</strong>
            <span style={{ fontSize: '0.82rem', color: 'var(--color-ink-2)' }}>
              Subtle physical warmth whenever you save a tab, drop a pin, or approve a consent gate.
            </span>
          </div>
        </div>
      )}

      {index === 3 && (
        <div className="about-rd-plate" aria-hidden="true">
          <div className="about-rd-plate__seal">RD</div>
          <div style={{ display: 'grid', gap: '0.3rem' }}>
            <span className="brand-eyebrow">ROBOTIC DISCIPLINE · STUDIO SPEC</span>
            <strong style={{ fontSize: '1.15rem' }}>Tactile Software &amp; Physical Companions</strong>
            <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap', marginTop: '0.2rem' }}>
              <span className="mini-pill">OPEN HOP</span>
              <span className="mini-pill mini-pill--sage">LAMP BUNNY MINI</span>
              <span className="mini-pill mini-pill--cobalt">60FPS GPU</span>
            </div>
          </div>
        </div>
      )}

      <p className="sticky-visual-card__caption">{chapter.body}</p>
    </motion.div>
  );
}

function StickyChapterText({ index, scrollYProgress, onSelect }) {
  const chapter = STICKY_CHAPTERS[index];
  const start = index * 0.25;
  const end = start + 0.25;
  const opacity = useTransform(
    scrollYProgress,
    index === 0
      ? [0, 0.2, 0.27]
      : index === 3
        ? [0.71, 0.78, 1]
        : [start - 0.04, start + 0.04, end - 0.04, end + 0.04],
    index === 0 ? [1, 1, 0.34] : index === 3 ? [0.34, 1, 1] : [0.34, 1, 1, 0.34]
  );
  const x = useTransform(
    scrollYProgress,
    index === 0
      ? [0, 0.22, 0.28]
      : index === 3
        ? [0.7, 0.78, 1]
        : [start - 0.04, start + 0.04, end - 0.04, end + 0.04],
    index === 0 ? [8, 8, 0] : index === 3 ? [0, 8, 8] : [0, 8, 8, 0]
  );

  return (
    <motion.button
      type="button"
      className="sticky-chapter-row"
      style={{ opacity, x, willChange: 'transform, opacity' }}
      onClick={() => onSelect(index)}
    >
      <span className="sticky-chapter-row__num">{chapter.num}</span>
      <div>
        <div className="brand-eyebrow">{chapter.eyebrow}</div>
        <h3>{chapter.title}</h3>
      </div>
    </motion.button>
  );
}

export default function AboutView({
  onGoPad,
  onGoLab,
  bunnyMode,
  onToggleBunnyMode,
}) {
  const pageRef = useRef(null);
  const heroRef = useRef(null);
  const rotRef = useRef(null);
  const stickyRef = useRef(null);

  // 1. Page-level smooth scroll progress bar
  const { scrollYProgress: pageProgress } = useScroll();
  const smoothProgress = useSpring(pageProgress, { stiffness: 180, damping: 28, restDelta: 0.001 });

  // 2. Multi-layer hero parallax depth
  const { scrollYProgress: heroScroll } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const heroGridY = useTransform(heroScroll, [0, 1], [0, 110]);
  const heroCardLeftY = useTransform(heroScroll, [0, 1], [0, -85]);
  const heroCardRightY = useTransform(heroScroll, [0, 1], [0, -135]);
  const heroHaloScale = useTransform(heroScroll, [0, 1], [1, 1.28]);
  const heroTitleY = useTransform(heroScroll, [0, 1], [0, 48]);

  // 3. 3D Product Rotation on scroll (Open Hop Pad × Lamp Bunny Mini)
  const { scrollYProgress: rotScroll } = useScroll({
    target: rotRef,
    offset: ['start start', 'end end'],
  });
  const smoothRot = useSpring(rotScroll, { stiffness: 120, damping: 24, mass: 0.6 });
  const rotateY = useTransform(smoothRot, [0, 0.34, 0.5, 0.66, 1], [-24, 24, 90, 156, 200]);
  const rotateX = useTransform(smoothRot, [0, 0.35, 0.65, 1], [13, -5, 10, 4]);
  const rotateZ = useTransform(smoothRot, [0, 0.5, 1], [-2.5, 2, -2]);
  const floatLayerZ = useTransform(smoothRot, [0, 0.34, 0.5, 1], [22, 40, 18, 22]);
  const bunnyEarTilt = useTransform(smoothRot, [0, 0.5, 1], [-10, 14, -8]);
  const glowOpacity = useTransform(smoothRot, [0, 0.35, 0.7, 1], [0.5, 0.95, 0.85, 0.6]);
  const frontCalloutOpacity = useTransform(smoothRot, [0, 0.42, 0.5], [1, 1, 0]);
  const backCalloutOpacity = useTransform(smoothRot, [0.5, 0.58, 1], [0, 1, 1]);

  // 4. Sticky narrative section progress
  const { scrollYProgress: stickyScroll } = useScroll({
    target: stickyRef,
    offset: ['start start', 'end end'],
  });
  const smoothSticky = useSpring(stickyScroll, { stiffness: 140, damping: 26 });

  const jumpToChapter = (index) => {
    if (!stickyRef.current) return;
    const top = stickyRef.current.getBoundingClientRect().top + window.scrollY;
    const scrollable = Math.max(1, stickyRef.current.offsetHeight - window.innerHeight);
    const ratio = Math.min(0.96, index * 0.25 + 0.1);
    window.scrollTo({ top: top + scrollable * ratio, behavior: 'smooth' });
  };

  return (
    <div ref={pageRef} className="about-page">
      {/* 60fps Scroll Progress Hairline */}
      <motion.div
        className="about-progress-bar"
        style={{ scaleX: smoothProgress, willChange: 'transform' }}
        aria-hidden="true"
      />

      {/* ================================================================
          SECTION 1: PARALLAX HERO + CLIP-PATH TEXT REVEALS
         ================================================================ */}
      <section ref={heroRef} className="about-hero">
        <motion.div
          className="about-hero__parallax-grid"
          style={{ y: heroGridY, willChange: 'transform' }}
          aria-hidden="true"
        />
        <motion.div
          className="about-hero__glow"
          style={{ scale: heroHaloScale, willChange: 'transform' }}
          aria-hidden="true"
        />

        {/* Floating Parallax Mind-Map Satellite Cards */}
        <motion.div
          className="about-float-card about-float-card--left"
          style={{ y: heroCardLeftY, willChange: 'transform' }}
          aria-hidden="true"
        >
          <div className="about-float-card__bar">
            <i /><i /><i />
            <span>openhop.studio</span>
          </div>
          <strong>Dot-Grid Browser Pad</strong>
          <span>Pan · Zoom · Connect branches</span>
        </motion.div>

        <motion.div
          className="about-float-card about-float-card--right"
          style={{ y: heroCardRightY, willChange: 'transform' }}
          aria-hidden="true"
        >
          <div className="about-float-card__bar about-float-card__bar--sage">
            <i /><i /><i />
            <span>lampbunny.mini</span>
          </div>
          <strong>Extra Desk Effects</strong>
          <span>2700K glow · 4-DOF ear cues</span>
        </motion.div>

        <motion.div
          className="about-hero__inner"
          style={{ y: heroTitleY, willChange: 'transform' }}
        >
          <ClipReveal immediate>
            <span className="mono-tag mono-tag--sage">
              <Sparkles size={13} /> ROBOTIC DISCIPLINE · STUDIO PRODUCT
            </span>
          </ClipReveal>

          <ClipReveal immediate delay={0.07}>
            <h1 className="about-hero__title">
              Open Hop is a <em>visual browser pad</em> built for tactile thinkers.
            </h1>
          </ClipReveal>

          <ClipReveal immediate delay={0.14}>
            <p className="about-hero__lead">
              Crafted by <strong>Robotic Discipline</strong>. Spread live web tabs across an organic
              mind-map pad, annotate side-by-side with zero friction, and pair with{' '}
              <strong>Lamp Bunny Mini</strong> to bring warm 2700K light and expressive desk effects
              to every creative session.
            </p>
          </ClipReveal>

          <ClipReveal immediate delay={0.21}>
            <div className="about-hero__actions">
              <button type="button" className="btn btn-primary" onClick={onGoPad}>
                Open the Visual Pad <ArrowRight size={16} />
              </button>
              <button
                type="button"
                className={`btn ${bunnyMode ? 'btn-ink--active' : ''}`}
                onClick={onToggleBunnyMode}
              >
                <Radio size={15} />{' '}
                {bunnyMode ? 'Lamp Bunny Mini Effects: ON' : 'Preview Lamp Bunny Mini Effects'}
              </button>
            </div>
          </ClipReveal>
        </motion.div>
      </section>

      {/* ================================================================
          SECTION 2: SCROLL-LINKED 3D PRODUCT ROTATION
         ================================================================ */}
      <section ref={rotRef} className="about-3d-track" aria-label="3D Product Rotation Showcase">
        <div className="about-3d-sticky">
          <div className="about-3d-header">
            <ClipReveal>
              <span className="mono-tag">SCROLL-LINKED 3D STUDIO OBJECT · 60FPS GPU</span>
              <h2 className="about-section-h2">
                One calm pad. <em>Two ways to inhabit it.</em>
              </h2>
            </ClipReveal>
          </div>

          <div className="about-3d-grid">
            <div className="about-3d-stage">
              <motion.div
                className="product-3d-rig"
                style={{
                  rotateY,
                  rotateX,
                  rotateZ,
                  willChange: 'transform',
                }}
              >
                {/* Seamless Rounded Clay Thickness Slices (zero corner gaps at any angle) */}
                {[-10, -5, 0, 5, 10].map((z) => (
                  <div
                    key={z}
                    className="product-3d-slice"
                    style={{ transform: `translateZ(${z}px)` }}
                    aria-hidden="true"
                  />
                ))}

                {/* FRONT FACE: Tactile Open Hop Dot-Grid Browser Pad */}
                <div className="product-3d-face product-3d-face--front">
                  <div className="p3d-top-chrome">
                    <span className="p3d-pill">OH · Open Hop</span>
                    <span className="p3d-url">roboticdiscipline.studio/pad</span>
                  </div>
                  <div className="p3d-map-grid">
                    <svg viewBox="0 0 260 150" className="p3d-edges">
                      <path d="M 88 76 C 118 76, 122 44, 152 44" stroke="#1254a1" strokeWidth="2.5" fill="none" />
                      <path d="M 88 76 C 118 76, 122 112, 152 112" stroke="#090406" strokeWidth="2" fill="none" />
                    </svg>
                    <motion.div
                      className="p3d-node p3d-node--hub"
                      style={{ z: floatLayerZ, willChange: 'transform' }}
                    >
                      <span className="p3d-node-dot" />
                      <strong>Lamp Hero</strong>
                    </motion.div>
                    <div className="p3d-node p3d-node--top">
                      <strong>Tab Notes</strong>
                    </div>
                    <div className="p3d-node p3d-node--bot">
                      <strong>WCAG AA</strong>
                    </div>
                  </div>
                </div>

                {/* FLOATING LAMP BUNNY MINI COMPANION MODULE (EXTRA EFFECTS) */}
                <motion.div
                  className="product-3d-bunny"
                  style={{ z: floatLayerZ, willChange: 'transform' }}
                >
                  <motion.div
                    className="p3d-bunny-glow"
                    style={{ opacity: glowOpacity }}
                  />
                  <motion.span
                    className="p3d-ear p3d-ear--l"
                    style={{ rotate: bunnyEarTilt }}
                  />
                  <motion.span
                    className="p3d-ear p3d-ear--r"
                    style={{ rotate: bunnyEarTilt }}
                  />
                  <div className="p3d-bunny-body">
                    <span>2700K</span>
                  </div>
                </motion.div>

                {/* BACK FACE: Engraved Robotic Discipline Studio Chassis */}
                <div className="product-3d-face product-3d-face--back">
                  <span className="mono-tag">ROBOTIC DISCIPLINE · EDITION 01</span>
                  <div className="p3d-back-emblem">RD</div>
                  <div className="p3d-back-specs">
                    <span>OPEN HOP · BROWSER MIND-MAP PAD</span>
                    <span>LAMP BUNNY MINI COMPANION READY</span>
                    <span>LOCAL-FIRST · SIGNED COOKIE · AA</span>
                  </div>
                </div>
              </motion.div>
            </div>

            <div className="about-3d-callouts">
              <motion.div
                className="about-3d-callout-card"
                style={{ opacity: frontCalloutOpacity, willChange: 'opacity' }}
              >
                <span className="mono-tag mono-tag--cobalt">FRONT · OPEN HOP PAD</span>
                <h3>Spatial tabs &amp; live design pins</h3>
                <p>
                  Drop URLs or rough notes onto warm dot-grid paper. Curved branches stay connected
                  while you drag cards freely, and every card expands into a side-by-side critique sheet.
                </p>
                <div className="about-spec-row">
                  <span><Compass size={14} /> Freeform pan &amp; zoom</span>
                  <span><MapPin size={14} /> Exact (x%, y%) pins</span>
                </div>
              </motion.div>

              <motion.div
                className="about-3d-callout-card"
                style={{ opacity: backCalloutOpacity, willChange: 'opacity' }}
              >
                <span className="mono-tag mono-tag--sage">REVERSE · LAMP BUNNY MINI BRIDGE</span>
                <h3>Robotic Discipline physical-digital sync</h3>
                <p>
                  Accessible directly from <strong>Lamp Bunny Mini</strong> for extra studio effects:
                  warm 2700K desk lamp feedback, expressive 4-DOF ear reactions, and consent-gated memory.
                </p>
                <div className="about-spec-row">
                  <span><Cpu size={14} /> Companion desk sync</span>
                  <span><ShieldCheck size={14} /> Consent-first local</span>
                </div>
              </motion.div>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================
          SECTION 3: STICKY SECTIONS WITH SMOOTH CONTENT TRANSITIONS
         ================================================================ */}
      <section ref={stickyRef} className="about-sticky-track" aria-label="Our Business & Studio Principles">
        <div className="about-sticky-stage">
          <div className="about-sticky-grid">
            <div className="about-sticky-left">
              <span className="mono-tag">WHY WE BUILT OPEN HOP</span>
              <h2 className="about-section-h2">
                Software that respects <em>how creatives actually think.</em>
              </h2>
              <div className="sticky-chapters-list">
                {STICKY_CHAPTERS.map((ch, idx) => (
                  <StickyChapterText
                    key={ch.num}
                    index={idx}
                    scrollYProgress={smoothSticky}
                    onSelect={jumpToChapter}
                  />
                ))}
              </div>
            </div>

            <div className="about-sticky-right">
              {STICKY_CHAPTERS.map((ch, idx) => (
                <StickyChapterVisual
                  key={ch.num}
                  index={idx}
                  scrollYProgress={smoothSticky}
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================
          SECTION 4: ROBOTIC DISCIPLINE FOOTER CTA
         ================================================================ */}
      <section className="about-footer-cta">
        <ClipReveal>
          <div className="about-cta-card">
            <span className="mono-tag mono-tag--sage">OPEN HOP · BY ROBOTIC DISCIPLINE</span>
            <h2>
              Give your browser tabs a <em>calm desk.</em>
            </h2>
            <p>
              Start sketching directly on the Open Hop visual mind map, or jump into Hop Lab to load
              starter maps and activate Lamp Bunny Mini extra effects.
            </p>
            <div className="about-hero__actions" style={{ justifyContent: 'center' }}>
              <button type="button" className="btn btn-primary" onClick={onGoPad}>
                Hop into the Pad <ArrowRight size={16} />
              </button>
              <button type="button" className="btn" onClick={onGoLab}>
                <Layers size={15} /> Explore Hop Lab
              </button>
            </div>
          </div>
        </ClipReveal>
      </section>
    </div>
  );
}
