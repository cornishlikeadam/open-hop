# Open Hop: legal & ethical risk register, code-acquisition map, and calm gamification

Prepared 2026-12-09. Companion to `roadmap-and-tech.md`, `polar-linen-verified.md`, `competitors-verified.md`, and `open-hop-product-policy.md`. This is engineering-level risk guidance, not legal advice; for anything that turns into a shipped product or a dispute, have counsel confirm.

---

## 0. Checkpoint — what exists right now (do not lose this)

| Artifact | State |
| --- | --- |
| `open-hop` repo @ `6654d9e` | Clean working tree. Only new untracked folder: `docs/research/`. The in-flight Codex UI rebuild (BrowserPanel.tsx, IBM Plex pass) from the lost context did **not** land; nothing half-applied. |
| `docs/research/roadmap-and-tech.md` | 14 ranked moves, 3 phases, 2 super-features (Desk Sprint, Forkable Study Page), tech notes. Agent-authored, reviewed. |
| `docs/research/direct-competitors.md` | First-pass 7-competitor teardown. |
| `docs/research/competitors-verified.md` | Replacement evidence layer with live URLs, corrections (NotebookLM → Gemini Notebook, Perplexity Spaces → Projects), Reddit review evidence. |
| `docs/research/polar-linen-teardown.md` + `polar-linen-verified.md` | Polar (tasks, bots, workflows, command panel) and Linen (9 variants, screenshot brand extraction, token export) verified against official docs, with borrow/refuse calls. |
| `docs/research/open-hop-product-policy.md` | Thesis, personality contract, agent behavior policy (9 rules), architecture (`server/product-policy.mjs`, durable runs + `run_events`), phased roadmap with acceptance evidence. |
| `/Users/kjcornish/.t3/scratch/polar-linen/index.html` | 2,950-line single-file Polar × Linen reference app (own clean implementation, no vendor code). Verified headless: shell, 9-variant grid, tokens, focus, code view, task run, brand extraction from screenshot, exported Web Component renders standalone. |

Standing constraints that survive every context switch: zero fake UI; label samples; WCAG 2.1 AA; reduced motion honoured; one red accent; no brown/amber dark mode; phone Pad keeps side-scroll; all visible paper draggable; Prompt Engineer families stay sibling boards; search engine bar unchanged; judge is **Jev by TypeSafe**. Source: `DESIGN.md`, `docs/PRODUCT_VISION.md`.

---

## 1. The rule that makes "stealing features" legal

Copyright protects **expression** — code, artwork, icons, copy, layout *as rendered*, marketing words. It does **not** protect ideas, mechanics, workflows, or functionality (17 U.S.C. §102(b)). So the formula is:

> **Steal the mechanic. Write your own expression.**

- Polar's "task with steps, Stop, take-over" — mechanic, free to adopt.
- Linen's "9 brand-consistent variants in 50s" — mechanic, free to adopt.
- Polar's dashboard layout, wording ("Medium" effort chip), icon set, marketing copy — expression, do not copy.
- Some UI innovations are patented, but task lists, canvases, shared cursors, and generation loops are mature, widely-implemented art; patent risk here is low. If a mechanic came from exactly one vendor with a plausible patent (rare), a design-around is usually trivial.
- Trademark: never reuse names/logos. "Polar", "Linen", "Gemini Notebook" belong to their owners; refer to them only descriptively in internal docs (nominative use). "Jev by TypeSafe" is the named judge in `DESIGN.md` — keep it a name, not a claim of endorsement.

## 2. Feature-by-feature risk register

| Feature (source) | Legal risk | Ethical risk | Mitigation |
| --- | --- | --- | --- |
| Task objects, steps, pause/take-over (Polar) | Low — mechanics | Medium if statuses lie | Already covered by policy rule 3 (truthful states). Don't copy Polar's copy or artwork. |
| Scheduled sessions / deadline triggers (Polar workflows) | Low | Medium — nagging | Double opt-in per schedule; quiet hours; one reminder then stop. |
| Connectors (Drive/Notion/Calendar) | Low-Medium — each provider's API ToS | Low | Use official OAuth scopes; request least privilege; store nothing beyond tokens needed. |
| Screenshot brand extraction (Linen) | Low on user's own images; **medium if we advertise "get Brand X's look"** | Low | Extract from the *user's uploaded* screenshot only. Label output "from your screenshot," never "Brand X palette." Trade-dress claims come from implying a brand relationship, not from math. |
| Token extraction + Web Component export (Linen) | Low | Low | Own implementation already exists in the repo (`DesignOverlay.jsx`) and the reference app. |
| Review mining (G2, Capterra, Reddit, Trustpilot) | **Medium** — site ToS often restrict scraping/redistribution | Low if paraphrased | Keep as internal research notes. Paraphrase, cite the URL, quote ≤1 short line if at all. Never republish review text in product or marketing without permission. |
| Kiwix / ZIM sources | **Medium if attribution dropped** | Low | Many books are CC BY-SA: show per-book license, keep author attribution, link source. SA terms are satisfied inside the app display. |
| YouTube study rooms | Low for embedding/player use; **medium for captions** — YouTube ToS restricts scraping captions | Low | Use the official player and YouTube Data API for metadata. Don't fetch raw caption tracks outside the API. |
| DoorDash / lunch-cart demo | Low — nominative use | Low | Fine as a demo; don't imply partnership. |
| Live activity / friends-only data | Low | Medium — ambient surveillance feel | Already scoped friends-only; add a master "pause live activity" (exists) and per-friend granularity later. |
| Stranger Mode | Low | **Medium** — minors' safety | Keep text-first matching, no auto-video for accounts marked under-18; keep Skip/Add controls. If under-13s are plausible, COPPA applies (parental consent, minimal data). |
| Gamification mechanics (§4) | Low | **Medium — dark patterns** | Follow the calm-gamification rules below. |

## 3. Where code and design lawfully come from (and where it must not)

**Good places, in the order to prefer them:**

1. **The repo itself.** Most "new" features extend existing machinery: `runComputerTask` (store.mjs), `checkActionPermission` (computer-runtime.mjs), `askSourceAi` (study-rooms.mjs), `DesignOverlay` tokens. First-party code beats any import.
2. **MIT / Apache-2.0 / BSD / ISC packages** from npm and JSR — already the pattern (`xterm`, `framer-motion`, `@webcontainer/api`, `lucide-react` icons are ISC). Keep `LICENSE` files; note attribution where the license requires it.
3. **GitHub code search filtered by license** and `awesome-*` lists, for reference implementations of canvas math, CRDTs, WebRTC meshes. Copy the *approach*; type the code into our tokens and patterns.
4. **Spec sources for correctness, not code to paste:** MDN, WAI-ARIA Authoring Practices, `web.dev` (already in `.agents/skills/`), React/Supabase docs.
5. **Our own clean-room artifacts** — e.g. `/Users/kjcornish/.t3/scratch/polar-linen/index.html` is a from-scratch implementation of Polar+Linen mechanics. Reuse it freely.

**Avoid:**

- Pasting code out of a **minified vendor bundle** (that is their expression, and it's often the whole product). Learn the behavior, write our own.
- Copying from GPL/AGPL projects into a product that may close source — fine to *use* as dependencies, risky to *paste*. Prefer reimplementation from the spec.
- "Code from the model" as provenance. Model output can echo training code. For anything non-trivial, treat generated code as ours to review, and prefer behavior-level specs.
- Scraping paywalled or ToS-protected content (some review sites, vendor docs behind auth) for republication.

**Reverse-engineering policy (the "re-engineering force"):**

- RE for **understanding behavior** of software we own or are licensed to use is normal and lawful.
- RE of **proprietary** apps to clone: allowed to learn mechanics; keep a **clean-room gap** — RE notes produce a spec (words, diagrams), the implementation is written only from the spec. That is what `polar-linen-verified.md` and the reference app already are.
- Standing repo rule (HANDOFF.md): never install Hopper/Ghidra/IDA ourselves; say what's missing and the user installs it. Ask which app and whether terms permit RE before starting.
- Never RE a thing whose license forbids it for our purpose, and never decompile-and-paste.

## 4. Gamification that stays Apple-calm

Design rule: reward **finished work and real people**, never mere presence; no loss-aversion, no slot-machine variance, no badge farms. Concretely, ranked by fit to the existing product:

1. **Session Recap** (highest value). At a study session's end, the Pad offers a one-tap recap card: sources pinned, notes written, decisions, next step — styled with the Pad's own tokens. This is Linen's "choose from options" applied to *work*, not decoration. No points. Benefit: artifact + return loop, and it feeds the Forkable Study Page.
2. **Warm acknowledgment** instead of confetti: save a pin → the Lamp Bunny 2700K glow pulses once (already implemented); first wire drawn → a single 220ms spring on the wire. Apple's model is *feedback, not fireworks*.
3. **Group Pulse as the score.** The existing live poll becomes the game: "3 of 4 pinned a source," "room read 62% of the article." Numbers that measure the group's real work, opt-in, never per-user leaderboards.
4. **Consent-first memory as personality.** The bunny remembers only what you approved ("Consent-First Local Indicator" exists). Gamify trust: the companion gets *more capable* visibly as you grant it memory — growth you control, not a pet you feed.
5. **Sprint completion over streaks.** Desk Sprint ends with done/blocked counts and the digest. Streaks punish absence; sprints reward presence *of work*. If we ever add streaks, make them decay-proof (Linen-style: "3 of last 5 sessions," never "you broke your 12-day streak").
6. **Invites as gifts.** The invite link's OG image is a mini render of *your* Pad. Friends receive a thing, not a signup wall.

Anti-patterns to refuse: forced daily notifications, countdown timers on shared work, XP for logging in, variable-reward loot, and any mechanic whose removal would feel like relief.

**Keeping the Apple/Mac feel while doing it:** one accent colour; 140ms/220ms motion with `--ease-out`; springs only where physics is real (Framer Motion `stiffness/damping` tuned once, globally); focus rings instant; reduced-motion honoured everywhere; no new typefaces — DM Sans, DM Mono, Brygada 1918 only; every new surface passes the DESIGN.md "states every screen has" rule (loading/empty/error/busy).

## 5. Next actions

1. Merge this register into `open-hop-product-policy.md` review (§ rules 2, 5, 8 already cover most of it).
2. Before the first public fork/share page ships: attribution row (sources, licenses, "from your screenshot" labeling) becomes a launch gate.
3. Gamification: implement Session Recap first (small, additive, feeds the artifact loop); measure "recap created → return within 7 days."
4. Legal review trigger list: connectors OAuth scopes, Kiwix attribution UI, Stranger Mode minors' settings, review-quote usage in any marketing page.
