# Roadmap & tech: absorbing Polar + Linen

Grounded in the vision doc, `DESIGN.md`, `HANDOFF.md` and `src`/`server`. Already shipped: presence/cursors/mentions, 15-way panes, mesh voice, BYOK + deterministic fallback, token export. `store.mjs` caps computers at **40**, not 20 — a cost bug (§5).

Polar sells scheduled sessions and branded rooms; Linen sells task objects you can watch agents execute. Open Hop owns what neither has: a spatial surface with real panes. Absorb their nouns as **verbs on the Pad**, never as parallel apps.

## 1. Ranked backlog

Value 1–5 · Cost S/M/L · A=acquisition, R=retention, $=revenue.

| Move | V | Cost | Impact | Depends on | Phase |
|---|---|---|---|---|---|
| 60-second first win (pin → wire → invite) | 5 | S | A●●● R●●● $● | onboarding copy | 1 |
| Task objects: visible steps, pause/take-over, run history | 5 | L | R●●● $●● A● | runtime events, board schema | 1 |
| Command palette + `/` `@` grammar | 4 | S | R●●● A● | omnibar, mention parser | 1 |
| Usage meter + pay-as-you-go credits | 4 | M | $●●● R● | metering at proxy | 1 |
| Template gallery, forkable | 4 | S | A●● R●● $● | HopLab templates | 1 |
| Comment threads + mention inbox | 3 | S | R●● | existing notes | 1 |
| "Share this Pad as a branded study page" | 5 | M | A●●● R● $● | snapshots, OG, SEO | 2 |
| Brand/theme extraction + public token export | 3 | M | A●● $● R● | DesignOverlay audit | 2 |
| Scheduled sessions + deadline triggers | 4 | M | R●●● $●● | notifications, calendar | 2 |
| Digest notifications | 3 | M | R●●● | activity log, Web Push | 2 |
| Connectors: Calendar → Drive/PDF → Notion/Obsidian | 4 | L | R●●● $●● | per-provider OAuth | 3 |
| **Desk Sprint** | 5 | M | R●●● A●● $●● | tasks + scheduling + room | 3 |
| **Forkable Study Page** | 5 | M | A●●● R●● $●● | artifact + brand + gallery | 3 |

## 2. Phases

**Phase 1 (0–6w) — minute one is real, agents are accountable.**
Goal: a visitor pins a source, wires it, and watches a labeled agent run finish in 60s, every AI/VM minute metered.
Exit: ≥70% of new accounts complete pin+wire in <60s; 100% of runs expose steps and pause/take-over; the meter reconciles to invoices within 2%; no unlabeled sample surfaces; 33→50 tests green.

**Phase 2 (6–12w) — boards leave the building.**
Goal: a board publishes as a page strangers read; a session can be scheduled and resumed.
Exit: 15% of weekly-active Pads publish; ≥20% of signups arrive from a page; 30% of new boards start from a template; 60% of scheduled sessions start.

**Phase 3 (12–24w) — own the whole study loop.**
Goal: a group plans, meets, executes and hands off without leaving Open Hop.
Exit: 2 of 4 connectors live with >3 sources each; Sprint completion >50%; paid conversion ≥3% of MAU; margin per active hour positive.

## 3. Top five ROI moves

1. **60-second first win** → D1 activation. Cheapest multiple on every downstream number.
2. **Task objects + run history** → agent runs per active user per week. The only credible paid wedge.
3. **Forkable study page** → K-factor. The only organic loop the product can own.
4. **Usage meter + credits** → paid conversion, margin per user. Ship before growth, or buy users you cannot serve.
5. **Palette + `/` `@`** → boards per session. Tiny cost, disproportionate craft.

## 4. Super-features

**A. Desk Sprint** — Polar's scheduled session + Linen's task objects + Hop's room and runtime, as one 45-minute object.
Loop: a template emits 3–6 tasks with visible steps → schedule → room opens, tasks claimed by people *or* assigned to a computer, steps stream into run history, the board fills with pinned evidence → the digest lists done/blocked and pre-fills the next Sprint.
Compounds: execution data (what finished, by whom) improves templates and agent defaults. No competitor records work, presence and sources in one artifact.

**B. Forkable Study Page** — a public, brand-extracted board that becomes an editable fork.
Loop: board → page (tokens, OG image, custom domain) → reader clicks "Hop in" → fork with sources and wires intact → their additions improve the page → best forks promoted to the gallery.
Compounds: every page is ad, template and data source at once; the gallery improves with distribution instead of decaying.

## 5. Technical notes

- **Presence at 20.** Cursors at frame rate is 20×30Hz = 600 msg/s. Throttle to 8–10Hz, delta-only, `self:false`, split state and motion channels. Free Realtime (200 connections) ≈ **10 rooms**; plan self-host or paid tier before Phase 2.
- **CRDT vs LWW.** Position, size, z-order and title are LWW by design — last drag must win. Use per-field LWW with a server sequence, not a board CRDT (it fights the optimistic refresh loop in `App.jsx`). Yjs goes in note bodies only, one doc per card.
- **Share links.** 128-bit capability token, server-side RLS, scope + expiry + revocation, `X-Robots-Tag: noindex`, and **404 for both bad and forbidden** so tokens can't be enumerated. Rate-limit redemption.
- **AI/VM caps.** Per-room token budget, per-user daily credits, 25-step agent ceiling, concurrency semaphore, cached prompts, `max_tokens` ceilings, metering in the proxy. Drop `MAX_COMPUTERS_PER_PAD` to ~20 or price 40.
- **Voice.** Mesh dies at ~6; 20 needs an SFU (LiveKit/mediasoup). Launch ≤6 with push-to-talk, document the SFU trigger. TURN egress, not signaling, is the bill.
- **SSRF.** Apply `validateSafePublicUrl` to redirects (≤3 hops), connectors, PDF and OG scraping: resolve DNS, block private/link-local/169.254.169.254, pin the IP, 80/443 only, cap size and type.
- **Rate limits.** Token buckets per IP and session on spawn, search, split-suggest, AI, publish. Anonymous pad minting is the abuse vector — anon gets the local fallback only.
- **PWA offline.** Cache shell and last board read-only; queue notes/positions in IndexedDB with Lamport clocks, replay on reconnect. Never queue deletes, splits, publishes or payments.
- **Artifacts schema.** `artifacts(id, pad_id, owner, slug, theme_json, snapshot_seq, visibility, token_hash, published_at)`, immutable `artifact_revisions`, `artifact_views(referrer, ts)`. Snapshot, not live reference: liveness leaks edits and drags realtime cost into page views.

## 6. Risks that kill the roadmap

1. **Breadth collapse.** Fourteen moves plus SFU plus connectors ships 40% of each. **Stop:** a phase closes under 60% of exit criteria, or >30% of shipped features lack a test or labeled state.
2. **Growth loop never fires.** **Stop:** after 500 published pages, <2% of views click "Hop in", or K < 0.2 → kill artifacts, pivot to retention.
3. **Unit economics invert.** **Stop:** blended cost >$0.60 per active hour, or no paid conversion by week 12 → computers Pro-only, rooms capped at 6.
