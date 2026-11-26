# Open Hop — by Robotic Discipline

A tactile, visual **browser-on-a-mind-map pad** crafted by **Robotic Discipline** — usable standalone in any browser and accessible via **Lamp Bunny Mini** for extra physical-desk effects (2700K desk glow, 4-DOF expressive ear cues, and consent-first memory).

## Tabs & Capabilities

1. **Pad (`PadCanvas`)**
   - Full-bleed dot-grid studio pad with smooth pan, zoom, and 1-click Fit.
   - Mini visual browser cards you can drag freely, connect with curved SVG Bezier branches, or double-click to drop right onto the paper.
   - Side-by-side Polar-style split sheet (`ThreadSplitModal`) pairing live context + exact `(x%, y%)` spatial pins + threaded notes, `@mentions`, and emoji reactions.
   - Floating **AI Design & Token Studio (`⌘.` / `Ctrl+.`)** supporting OpenAI, Anthropic, Gemini, and OpenRouter alongside an automatic **WCAG 2.1 AA contrast auditor & healer**.
2. **Hop Lab (`HopLabView`)**
   - **Lamp Bunny Mini Companion Effects:** toggle live `2700K Desk Lamp Glow`, `4-DOF Ear Cue Pulse`, and `Consent-First Local Indicator`.
   - **One-Click Starter Mind-Map Templates:** switch between *Lamp Bunny Mini × Open Hop*, *Robotic Discipline Research Web*, and *Pop-Clay UI Critique Sprint*.
   - **WCAG 2.1 AA Token Lab:** inspect contrast pairs and copy `:root` CSS tokens in one click.
3. **About (`AboutView` · React + Framer Motion)**
   - Scroll-linked GPU progress hairline (`useScroll` + `useSpring`).
   - Multi-layer **parallax depth** hero with floating satellite cards.
   - **Clip-path + opacity text reveals** (`inset(...)` masks).
   - **3D product rotation on scroll** (`perspective` + `preserve-3d` Open Hop Pad × Lamp Bunny Mini companion rig rotating smoothly in `rotateY` / `rotateX` / `translateZ`).
   - **Sticky storytelling sections** with smooth crossfade content transitions, responsive layout, and `MotionConfig reducedMotion="user"`.

## Local Development

```bash
npm install
npm run dev
```

- Web UI: `http://127.0.0.1:5179/`
- Local API: `http://127.0.0.1:8789/`

### Optional Live AI Provider Keys

Copy `.env.example` to `.env.local` and set any one of:
- `ANTHROPIC_API_KEY`
- `OPENAI_API_KEY`
- `GEMINI_API_KEY` (or `GOOGLE_API_KEY`)
- `OPENROUTER_API_KEY`

Without a key, Open Hop runs its deterministic local Pop Art × Clay WCAG 2.1 AA engine automatically.

## Verification

```bash
npm test
npm run build
```
