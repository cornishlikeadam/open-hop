# Consulting Report — Polar × Linen Mechanics for Open Hop

**Prepared:** 2026-12-09
**Sources:** `docs/research/polar-linen-teardown.md`, `docs/research/polar-linen-verified.md`, `docs/research/competitors-verified.md`, `docs/research/direct-competitors.md`, `docs/research/legal-ethical-gamification.md`, `docs/research/open-hop-product-policy.md`, `docs/research/roadmap-and-tech.md`, plus the working reference app at `/Users/kjcornish/.t3/scratch/polar-linen/index.html` (own clean-room implementation).

---

## 0. The headline

Open Hop's wedge is already right: **a source, the work done on it, and the people who can continue it** — a shared spatial desk rather than a chat window or a design app. The consulting conclusion from the Polar × Linen pass is that the strongest borrowable mechanics sit on the same seam Open Hop already owns:

- **Polar** made *task execution accountable* (tasks with steps, effort tiers, stop/take-over, credit metering, workflows, bots) — the "list the founders of 20 climate startups in a spreadsheet" outcome-first shape.
- **Linen** made *visual choice concrete and production-ish* (nine design options in ~50s, screenshot-derived brand extraction, token export) — the "which look?" loop made fast and honest.
- **Figma / Linear / Miro / Milanote / Notion / Obsidian / Heptabase / NotebookLM / Perplexity** supplied the surrounding patterns: anchored comments, versions/forks, persistent context, decision voting, async handoff, export, owners.

**Steal the mechanic. Write your own expression.** Legal review is in `docs/research/legal-ethical-gamification.md`; this report adds no claim of licensing or patent status.

---

## 1. Executive Summary

1. **The winning product idea** is not "an AI study buddy." It is "a source + accountable work + a reusable artifact." Polar supplied the accountable-task execution pattern; Linen supplied the shareable/branded artifact pattern; Open Hop supplies the spatial shared desk that neither vendor had (or at least does not lead with).

2. **What shipped this pass** (see `docs/research/delivery-checkpoint.md`): task runs with truthful statuses, session recap from finished work, honest AI check, pad cap reconciliation, Open Hop-only language, and the **60-second first win** (one tap → live search → pin → recap).

3. **Highest-value remaining sequence.** First make the first win real and fast (shipped in this pass), then make agents accountable (task lifecycle), then make good work reusable (forkable study page / Desk Sprint).

4. **Confidence and limits.** All feature claims above are *engineering-level recommendations* from public docs/reviews, not authenticated vendor behavior or measured Open Hop retention. The roadmap's phase gates exist precisely because of that.

---

## 2. Per-Category Findings

Each category below names the competitor source(s), the feature description, the adaptation strategy, and the user benefit. Sources are ordered by strength of signal.

### 2.1 Task objects, steps, stop/take-over, execution status

- **Competitor source(s):** Polar Browser — tasks (`polarbrowser.com/docs/tasks`), bots and workflows (`/docs/bots`, `/docs/workflows`), command panel context (`/docs/command-panel`).
- **Feature description:** Outcome-first task objects with explicit step progress, four effort tiers, Stop, queued-vs-immediate steering (`Do-next` / `Send-now`, ⌘Enter), and input-request cards (Open-browser + Done). Stop reasons: interrupted / error / waiting for computer. Bots keep waiting/working/finished lists.
- **Adaptation strategy:** Attach the assistant conversation to the selected Pad card; persist context card IDs and source revisions; put each actionable request into a task record with steps, outputs and real runtime status; a steering message applies at a safe step boundary; Stop cancels execution. Open Hop already ships consent gates and split-pane approvals — extend, don't replace.
- **User benefit:** The user inspects what the assistant used, corrects direction without starting over, recovers partial work, and never sees fake completion.

### 2.2 Contextual assistance and source scoping

- **Competitor source(s):** Polar (command panel / `@context`, task context cards); NotebookLM / Gemini Notebook (source checkboxes, citation navigation, saved responses); Perplexity Projects (persistent instructions, session → Project conversion); Heptabase (cards as AI context).
- **Feature description:** The assistant runs against explicitly selected material, citations navigate to the quoted passage, saved answers keep tables and clickable citations, context persists across sessions.
- **Adaptation strategy:** Visible source-scope control before an AI run; pin = explicit context handoff; citation opens the source pane at passage/timestamp; Desk brief (goal, allowed sources, output format) becomes editable and revisitable; “Make this a Pad” from a productive thread.
- **User benefit:** Less repeated context, faster checking of claims, and no assistant amnesia across sessions.

### 2.3 Repeatable work and editable memory

- **Competitor source(s):** Polar workflows and bots; Perplexity Projects; Open Hop's own consent-first bunny memory.
- **Feature description:** Reusable instructions and triggers (schedules, app events, webhooks), editable goals, inspectable runs and memories.
- **Adaptation strategy:** Manually triggered templates first (Desk Sprint), then schedules with timezone-aware triggers, quiet-hours and double opt-in; memory as an editable document, not an opaque claim.
- **User benefit:** A study group resumes with its agreed context; scheduled work never runs silently.

### 2.4 Cost clarity

- **Competitor source(s):** Polar credits and pricing (`/docs/credits`, `/pricing` — Pro $20/10k credits as of Nov 2026, Pro+ $60/36k, Max $200/160k; Free 1,000 credits +50/day capped at 500).
- **Feature description:** Balance + reset-date visibility, task-level usage, recurring consumption, insufficient-credit interruption, auto-reload with monthly ceiling.
- **Adaptation strategy:** Estimate spend before execution, actual usage after, user-set run cap; separate Open Hop credits, third-party BYOK charges and local deterministic behavior; meter at the execution service with idempotent ledger entries.
- **User benefit:** People know which service charges them and why a task stopped; the board stays usable when a paid budget is exhausted.

### 2.5 Visual exploration and brand consistency

- **Competitor source(s):** Linen — nine design options in ~50s, screenshot brand extraction (colours/type/spacing/components), consistent components, design-to-production code, token extraction into vanilla Web Components; Figma branching/review/version history; Open Hop DesignOverlay tokens.
- **Feature description:** Generate a handful of named style variants from a brief; derive a palette from a screenshot the user uploaded; compare variants before committing; expose applied tokens as editable.
- **Adaptation strategy:** Small set of named variations for a published study page, all driven by the existing Open Hop token system; screenshot-derived palettes as proposals requiring accessible-contrast checks and “from your screenshot” labeling; keep the live Pad's warm canvas, red accent, draggable cards and visible wires.
- **User benefit:** The same research becomes an understandable artifact with less formatting effort; the working desk stays familiar.

### 2.6 Live collaboration, presence and decision-making

- **Competitor source(s):** Figma multiplayer (live presence/follow-me, anchored comments, versions/branches); FigJam (cursor chat, stamps/emotes, voting hidden-until-reveal, sections, timer); Miro (Talktrack, private mode, voting, reactions, facilitation tools); Open Hop cursors/threads/mentions + split approvals.
- **Feature description:** Location-based ephemeral cursor chat and emotes; hidden-until-reveal voting; private-mode content; recorded walkthrough anchored to cards; facilitator timer/voting.
- **Adaptation strategy:** Quiet ephemeral presence with optional activity timer; hidden contribution → reveal → vote → pin the decision; short card-anchored catch-up walkthrough; voting outcome becomes a pinned decision with an owner.
- **User benefit:** Quieter collaborators contribute before seeing others' answers; absent friends catch up without another meeting; participation stays low-effort without hiding durable decisions.

### 2.7 Async handoff and output/export

- **Competitor source(s):** Miro Talktrack; Milanote (clipper, nested boards, export PDF/PNG/Word/Markdown/text/ZIP); Notion (multiple views over one database, public pages duplicate as templates); Obsidian (JSON Canvas, labelled edges); Heptabase (highlight cards, sections, tidy tools).
- **Feature description:** Capture into context, collect nested boards, export a readable deliverable, reuse boards as templates.
- **Adaptation strategy:** Clip into the chosen Pad/section; export an evidence brief + source manifest; publish a snapshot and let readers “Hop in” to fork; labelled wires (“supports”, “contradicts”, “next”); interoperable export where possible.
- **User benefit:** Users can take their shared work out again and others can build on it.

### 2.8 Execution ownership and return

- **Competitor source(s):** Linear (issues with owners/statuses/cycles, recurring cycles, filtered views); Perplexity Projects; Open Hop rooms/messages/runs.
- **Feature description:** Work units have an owner, state, evidence and completion criterion; recurring cycles; filtered “My work” over the same objects.
- **Adaptation strategy:** Task cards on the Pad get owner/state/evidence/completion criterion; a recurring Desk Sprint reopens unfinished work; offer a filtered “My work” view over Pad objects.
- **User benefit:** Discussion turns into commitments without a second task database; unfinished work has a next step instead of a dead end.

### 2.9 Safe iteration and review

- **Competitor source(s):** Figma branches/review/merge-back/version history; Open Hop splits with preview-before-change approvals, consent gates, human takeover.
- **Feature description:** Branch a board, compare, review/merge back, keep version history.
- **Adaptation strategy:** Named snapshots/forks before major rearrangements; anchored discussion preserved; merge-back as explicit action.
- **User benefit:** Experimentation becomes reversible; trust and control stay human.

---

## 3. Phase Plan

### Phase 1 — the minute one is real, agents are accountable (0–6 weeks)

**Goal:** A visitor pins a source, wires it, and watches a labeled agent run finish in 60s, every AI/VM minute metered.

**Shipped already in this delivery pass:**
- 60-second first win (`src/lib/first-win.js`): live search → pin → recap.
- Task runs with truthful per-step status and honest stops.
- Honest AI check (`checkReply`), interpreter semantics fixed (exit 127), unplannable tasks stay `blocked`, pad cap reconciled to 20.

**Remaining exit criteria:** ≥70% of new accounts complete pin+wire in <60s; 100% of runs expose steps and pause/take-over; meter reconciles; no unlabeled sample surfaces.

### Phase 2 — boards leave the building (6–12 weeks)

**Goal:** A board publishes as a page strangers read; a session can be scheduled and resumed.

**Deliverables:** Forkable Study Page (board → page → “Hop in” → fork), brand/theme extraction + public token export, scheduled sessions + deadline triggers, digest notifications.

### Phase 3 — own the whole study loop (12–24 weeks)

**Goal:** A group plans, meets, executes and hands off without leaving Open Hop.

**Deliverables:** Desk Sprint (template → tasks → schedule → room → run history → digest → next sprint); first connector justified by measured demand; larger voice rooms after load evidence.

---

## 4. ROI Ranking

Ranked by value × confidence × cost from `docs/research/roadmap-and-tech.md` (V / Cost / Impact / Depends on / Phase):

1. **60-second first win** — V5 / S / acquisition + retention + revenue — cheapest multiple on every downstream number. **Shipped this pass.**
2. **Task objects: visible steps, pause/take-over, run history** — V5 / L / retention + revenue — the only credible paid wedge. Partially shipped (runs + truthful status); lifecycle completion remains.
3. **Forkable Study Page** — V5 / M / acquisition + retention + revenue — the only organic loop Open Hop can own. Not started.
4. **Usage meter + pay-as-you-go credits** — V4 / M / revenue + retention — ship before growth, or buy users you cannot serve. Not started.
5. **Palette + `/` `@` grammar** — V4 / S / retention + acquisition — tiny cost, disproportionate craft.

ROI caveat: all are directional judgments, not forecasts; phase gates protect against breadth collapse.

---

## 5. Super-feature

**A. Desk Sprint** — Polar's scheduled session + Linen's task objects + Open Hop's room and runtime, as one object.

Loop: template emits 3–6 tasks with visible steps → schedule → room opens, tasks claimed by people *or* assigned to a computer → steps stream into run history → board fills with pinned evidence → digest lists done/blocked and pre-fills the next Sprint.

**B. Forkable Study Page** — board → page (tokens, OG image, custom domain) → reader clicks “Hop in” → fork with sources and wires intact → additions improve the page → best forks promoted to the gallery.

Both compound: execution data improves templates/agent defaults; every page is ad, template and data source at once.

---

## 6. Technical Considerations

- **CRDT vs LWW:** position/size/z-order/title are LWW by design — last drag wins; per-field LWW with server sequence, not a board CRDT. Yjs goes in note bodies only, one doc per card.
- **Artifacts schema:** `artifacts(id, pad_id, owner, slug, theme_json, snapshot_seq, visibility, token_hash, published_at)`, immutable revisions, `artifact_views(referrer, ts)`.
- **Share links:** 128-bit capability token, server-side RLS, scope + expiry + revocation, `X-Robots-Tag: noindex`, 404 (not 403) for bad/forbidden, rate-limit redemption.
- **SSRF / rate limits / PWA offline** as listed in `roadmap-and-tech.md` §5.
- **Legal gates before fork/share ships:** attribution row, “from your screenshot” labeling, per-source license display (Kiwix CC BY-SA), review-quote usage, OAuth scope policy.

---

## 7. The 3-Step Implementation Plan

1. **Establish an honest baseline.** Inventory actual engines, verify the first-session loop, instrument completion/return/cost, and fix false capability/review states. (Started: first win + honest states shipped this pass; completion/return instrumentation remains.)
2. **Deliver accountable work.** Introduce durable runs, scoped source manifests, citation navigation, budget tracking and server-enforced control. (Partially shipped: durable runs + statuses + caps + consent gates. Remaining: scoped manifests, citation navigation, metering ledger.)
3. **Make good work reusable.** Ship selected publication snapshots and forks; measure whether recipients return and contribute; add scheduled Sprints and the first connector only when loops show demand.

---

## 8. Bottom line

The consulting recommendation is unchanged and now operationally concrete: **adopt the mechanics, refuse the platforms.** Polar gives Open Hop accountability; Linen gives it craft; the rest of the market gives Open Hop patterns for context, cost, collaboration and handoff. Ship the first win honestly, meter the minutes, then let the artifact travel.
