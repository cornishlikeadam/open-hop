# Open Hop — by Robotic Discipline

A tactile, visual **browser-on-a-mind-map pad** crafted by **Robotic Discipline** — usable standalone in any browser and accessible via **Lamp Bunny Mini** for extra physical-desk effects (2700K desk glow, 4-DOF expressive ear cues, and consent-first memory).

## Tabs & Capabilities

1. **Pad (`PadCanvas`)**
   - Full-bleed dot-grid studio pad with smooth pan, zoom, and 1-click Fit.
   - Mini visual browser cards you can drag freely, connect with curved SVG Bezier branches, or double-click to drop right onto the paper.
   - Side-by-side split sheet (`ThreadSplitModal`) pairing live context + exact `(x%, y%)` spatial pins + threaded notes, `@mentions`, and emoji reactions.
   - Floating **AI Design & Token Studio (`⌘.` / `Ctrl+.`)** supporting OpenAI, Anthropic, Gemini, and OpenRouter alongside an automatic **WCAG 2.1 AA contrast auditor & healer**.
2. **Task Runs & Session Recap (new)**
   - **Task Runs (`TaskRunsPanel`)** lists every computer action with its real, per-step status (running, waiting for approval, done, blocked, stopped). Ranked by finished work — a run that produced something always sits above one that only started. **Stop** takes over and marks steps that never ran as skipped instead of faking success.
   - **Session Recap (`SessionRecapDialog`)** turns a study session into a shareable artifact: sources pinned, notes saved, checklist steps done, messages sent, sources with links, and one next step. Copy or download as Markdown. Presence (who is in the room) is shown but never ranked.
   - Both are built from `src/lib/desk-recap.js` (pure, unit-tested) and follow the calm-gamification rules in `docs/research/legal-ethical-gamification.md`.
   - **60-second first win (`first-win`)** sits above the study map and does one real thing: search live sources for the room's topic, pin the top result into the map, and open the recap with the source and its link. It disappears once the room holds your own source, and it says so plainly when search is unreachable instead of pinning anything invented. The video a room ships with is marked `isStarter` and never counts as your work.
3. **Hop Lab (`HopLabView`)**
   - **Lamp Bunny Mini Companion Effects:** toggle live `2700K Desk Lamp Glow`, `4-DOF Ear Cue Pulse`, and `Consent-First Local Indicator`.
   - **One-Click Starter Mind-Map Templates:** switch between *Lamp Bunny Mini × Open Hop*, *Robotic Discipline Research Web*, and *Pop-Clay UI Critique Sprint*.
   - **WCAG 2.1 AA Token Lab:** inspect contrast pairs and copy `:root` CSS tokens in one click.
4. **About (`AboutView` · React + Framer Motion)**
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
