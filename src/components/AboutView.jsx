import React, { useRef } from 'react';
import {
  useReducedMotion,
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
import PhoneDisclosure from './PhoneDisclosure';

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
    eyebrow: 'OPEN COMPUTER AGENT HARNESS',
    title: 'Up to 20 agentic computers on one calm pad.',
    body: 'These are not ordinary browser tabs. Every card on Open Hop is a live agentic computer running on an open computer agent harness, with a browser engine as its universal interface so each machine can browse, code, design, and run full apps.',
    accent: '#fbf3cc',
    tag: 'MAX 20 LIVE VMS',
    metric: 'Browser engine OS',
  },
  {
    num: '02',
    eyebrow: 'MULTIPLAYER GROUP PADS',
    title: 'Work in pads in groups & see the exact same screens live.',
    body: 'Invite teammates or friends into a shared Group Pad to see the same live agentic computers together. Co-pilot prompts, drop exact (x%, y%) pins, fire sync beacons, and join multiplayer utility & fun like Group Pulse polls.',
    accent: '#e4f2f9',
    tag: 'LIVE SHARED SIGHT',
    metric: 'Multiplayer utility + fun',
  },
  {
    num: '03',
    eyebrow: 'LAMP BUNNY MINI BRIDGE',
    title: 'Accessible via Lamp Bunny Mini for extra desk effects.',
    body: 'Use Open Hop standalone in any browser, or access it via Lamp Bunny Mini to unlock physical desk presence: 2700K warm glow when an agent finishes a run, 4-DOF expressive ear cues on group pings, and consent-first memory.',
    accent: '#dcf4e8',
    tag: 'EXTRA EFFECTS MODE',
    metric: '2700K + 4-DOF ears',
  },
  {
    num: '04',
    eyebrow: 'ROBOTIC DISCIPLINE',
    title: 'Human warmth first. Quiet discipline underneath.',
    body: 'Robotic Discipline builds tactile agentic workspaces and physical companions that keep humans in control — auditing every generated surface to WCAG 2.1 AA and pausing at crisp consent gates before mutating shared state.',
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
            <span className="mini-pill mini-pill--sage">Live page</span>
            <div className="about-pin-badge">1</div>
            <strong>Primary CTA Specimen</strong>
            <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--color-muted)' }}>Anchored at 24%, 83%</span>
          </div>
          <div className="about-split-preview__right">
            <span className="mini-pill mini-pill--cobalt">THREAD</span>
            <p style={{ margin: 0, fontSize: 'var(--fs-xs)' }}>
              <strong>@kendren</strong> pinned crimson CTA, and it passes AA cleanly.
            </p>
            <span className="mini-pill">2 sparkles, 1 clap</span>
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
          <div style={{ display: 'grid', gap: 'var(--space-3)' }}>
            <span className="mono-tag mono-tag--sage">Lamp Bunny Mini linked</span>
            <strong style={{ fontSize: 'var(--fs-md)' }}>2700K Desk Glow + 4-DOF Ear Cues</strong>
            <span style={{ fontSize: 'var(--fs-sm)', color: 'var(--color-ink-2)' }}>
              Subtle physical warmth whenever you save a tab, drop a pin, or approve a consent gate.
            </span>
          </div>
        </div>
      )}

      {index === 3 && (
        <div className="about-rd-plate" aria-hidden="true">
          <div className="about-rd-plate__seal">RD</div>
          <div style={{ display: 'grid', gap: 'var(--space-2)' }}>
            <span className="brand-eyebrow">Robotic Discipline, Studio spec</span>
            <strong style={{ fontSize: 'var(--fs-lg)' }}>Tactile Software &amp; Physical Companions</strong>
            <div style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap', marginTop: 'var(--space-2)' }}>
              <span className="mini-pill">Open Hop</span>
              <span className="mini-pill mini-pill--sage">Lamp Bunny Mini</span>
              <span className="mini-pill mini-pill--cobalt">60 fps GPU</span>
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
  phoneLayout,
  onGoPad,
  onTryStudyRoom,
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
  // With reduced motion the scroll-linked parallax and 3D turn hold still.
  const reduceMotion = useReducedMotion();
  const still = (range) => (reduceMotion ? range.map(() => range[0]) : range);
  const heroGridY = useTransform(heroScroll, [0, 1], still([0, 110]));
  const heroCardLeftY = useTransform(heroScroll, [0, 1], still([0, -85]));
  const heroCardRightY = useTransform(heroScroll, [0, 1], still([0, -135]));
  const heroHaloScale = useTransform(heroScroll, [0, 1], still([1, 1.28]));
  const heroTitleY = useTransform(heroScroll, [0, 1], still([0, 48]));

  // 3. 3D Product Rotation on scroll (Open Hop Pad × Lamp Bunny Mini)
  const { scrollYProgress: rotScroll } = useScroll({
    target: rotRef,
    offset: ['start start', 'end end'],
  });
  const smoothRot = useSpring(rotScroll, { stiffness: 120, damping: 24, mass: 0.6 });
  const rotateY = useTransform(smoothRot, [0, 0.4, 0.48, 0.56, 1], still([-24, 18, 162, 172, 200]));
  const rotateX = useTransform(smoothRot, [0, 0.35, 0.65, 1], still([13, -5, 10, 4]));
  const rotateZ = useTransform(smoothRot, [0, 0.5, 1], still([-2.5, 2, -2]));
  const floatLayerZ = useTransform(smoothRot, [0, 0.34, 0.5, 1], still([22, 40, 18, 22]));
  const bunnyEarTilt = useTransform(smoothRot, [0, 0.5, 1], still([-10, 14, -8]));
  const glowOpacity = useTransform(smoothRot, [0, 0.35, 0.7, 1], [0.5, 0.95, 0.85, 0.6]);
  const frontCalloutOpacity = useTransform(smoothRot, [0, 0.4, 0.62], [1, 1, 0]);
  const backCalloutOpacity = useTransform(smoothRot, [0.38, 0.6, 1], [0, 1, 1]);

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
    window.scrollTo({ top: top + scrollable * ratio, behavior: reduceMotion ? 'auto' : 'smooth' });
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
            <span>vm://open-hop · max 20</span>
          </div>
          <strong>Agentic Computer Harness</strong>
          <span>Browser engine OS · Full apps</span>
        </motion.div>

        <motion.div
          className="about-float-card about-float-card--right"
          style={{ y: heroCardRightY, willChange: 'transform' }}
          aria-hidden="true"
        >
          <div className="about-float-card__bar about-float-card__bar--sage">
            <i /><i /><i />
            <span>group-pad · lampbunny.mini</span>
          </div>
          <strong>Multiplayer + Desk Effects</strong>
          <span>Shared live sight · 2700K glow</span>
        </motion.div>

        <motion.div
          className="about-hero__inner"
          style={{ y: heroTitleY, willChange: 'transform' }}
        >
          <ClipReveal immediate>
          </ClipReveal>

          <ClipReveal immediate delay={0.07}>
            <h1 className="about-hero__title">
              Open Hop is a shared study desk.
            </h1>
          </ClipReveal>

          <ClipReveal immediate delay={0.14}>
            <p className="about-hero__lead">
              Bring a source, pin it to a map, and work through it with a friend. Every card is a small
              computer you can open, watch, search or ask about. Built by <strong>Robotic Discipline</strong>,
              and it pairs with <strong>Lamp Bunny Mini</strong> for warm 2700K desk light.
            </p>
          </ClipReveal>

          <ClipReveal immediate delay={0.21}>
            <div className="about-hero__actions">
              <button type="button" className="btn btn-primary" onClick={() => onTryStudyRoom?.()}>
                Try a Study Room <ArrowRight size={16} />
              </button>
              <button type="button" className="btn" onClick={onGoPad}>
                Explore the Pad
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
      <PhoneDisclosure phoneLayout={phoneLayout} label="Product showcase">
      <section ref={rotRef} className="about-3d-track" aria-label="3D Product Rotation Showcase">
        <div className="about-3d-sticky">
          <div className="about-3d-header">
            <ClipReveal>
              <h2 className="about-section-h2">
                20 agentic computers. One calm multiplayer desk.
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

                {/* FRONT FACE: Tactile Open Hop Agentic Computer Pad */}
                <div className="product-3d-face product-3d-face--front">
                  <div className="p3d-top-chrome">
                    <span className="p3d-pill">OH · 4/20 VMs</span>
                    <span className="p3d-url">group://studio-alpha</span>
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
                      <strong>VM-01 OS</strong>
                    </motion.div>
                    <div className="p3d-node p3d-node--top">
                      <strong>VM-02 Live</strong>
                    </div>
                    <div className="p3d-node p3d-node--bot">
                      <strong>Group Pulse</strong>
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
                  <span className="mono-tag">Robotic Discipline, edition 01</span>
                  <div className="p3d-back-emblem">RD</div>
                  <div className="p3d-back-specs">
                    <span>Open Hop, 20 agentic computers</span>
                    <span>Multiplayer group Pad, browser OS</span>
                    <span>Lamp Bunny Mini extra effects ready</span>
                  </div>
                </div>
              </motion.div>
            </div>

            <div className="about-3d-callouts">
              <motion.div
                className="about-3d-callout-card"
                style={{ opacity: frontCalloutOpacity, willChange: 'opacity' }}
              >
                <h3>Browser engines as full agentic computers</h3>
                <p>
                  Spawn up to <strong>20 live computers</strong> on one pad. Each runs full web apps,
                  code, tools, and visual workflows through a browser engine interface, while your group
                  sees the exact same live screens together.
                </p>
                <div className="about-spec-row">
                  <span><Cpu size={14} /> Max 20 live VMs/pad</span>
                  <span><Compass size={14} /> Live group co-view</span>
                </div>
              </motion.div>

              <motion.div
                className="about-3d-callout-card"
                style={{ opacity: backCalloutOpacity, willChange: 'opacity' }}
              >
                <h3>Multiplayer utility, fun &amp; physical desk sync</h3>
                <p>
                  Fire group beacons, vote in live <strong>Group Pulse</strong> polls, or access Open Hop
                  via <strong>Lamp Bunny Mini</strong> for extra physical effects: 2700K glow on agent
                  completions and 4-DOF ear cues on group pings.
                </p>
                <div className="about-spec-row">
                  <span><MapPin size={14} /> Group beacons &amp; pins</span>
                  <span><ShieldCheck size={14} /> Consent-first harness</span>
                </div>
              </motion.div>
            </div>
          </div>
        </div>
      </section>

      </PhoneDisclosure>
      {/* ================================================================
          SECTION 3: STICKY SECTIONS WITH SMOOTH CONTENT TRANSITIONS
         ================================================================ */}
      <PhoneDisclosure phoneLayout={phoneLayout} label="Studio principles">
      <section ref={stickyRef} className="about-sticky-track" aria-label="Our Business & Studio Principles">
        <div className="about-sticky-stage">
          <div className="about-sticky-grid">
            <div className="about-sticky-left">
              <h2 className="about-section-h2">
                Agentic computers built for groups, utility &amp; play.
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

      </PhoneDisclosure>
      {/* ================================================================
          SECTION 4: ROBOTIC DISCIPLINE FOOTER CTA
         ================================================================ */}
      <PhoneDisclosure phoneLayout={phoneLayout} label="Get started">
      <section className="about-footer-cta">
        <ClipReveal>
          <div className="about-cta-card">
            <h2>
              Boot up to 20 agentic computers with your group.
            </h2>
            <p>
              Jump straight onto the live Open Hop pad to spawn computers, ping teammates, and vote in
              Group Pulse — or explore Hop Lab for starter swarms and Lamp Bunny Mini extra effects.
            </p>
            <div className="about-hero__actions" style={{ justifyContent: 'center' }}>
              <button type="button" className="btn btn-primary" onClick={() => onTryStudyRoom?.()}>
                Try a Study Room <ArrowRight size={16} />
              </button>
              <button type="button" className="btn" onClick={onGoLab}>
                <Layers size={15} /> Explore Hop Lab
              </button>
            </div>
          </div>
        </ClipReveal>
      </section>
      </PhoneDisclosure>
    </div>
  );
}
