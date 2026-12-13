# Open Hop — build tasks

Single tracked list for completing the build. Updated 2026-12-13.
Rules: decisions are made and recorded here, not parked as questions;
reversible work proceeds and is shown after (AGENTS.md two-way doors);
one-way doors stop at the bottom of this file.

## Done (verified)

- [x] treg CLI 1.1.1 + MCP setup for team `kendrenc-s-team`
      (`treg` check: owner, balance $0.98847 after $0.01153 total spend)
- [x] Project skills installed: `.agents/skills/treg`, `.agents/skills/doomscroll`
      (and `.claude/skills/` mirrors) — committed 2026-12-13
- [x] Treg research tasks 1–4 run (landscape, keywords, TikTok, doomscroll 24h);
      artifact: `docs/research/treg-landscape-2026-12-13.md`
- [x] `npm test` — 115/115 pass (2026-12-13)
- [x] `npm run build` — passes (2026-12-13). Pre-existing warnings only:
      main chunk 1.39 MB, lazy TldrawCanvas chunk 1.93 MB, `api.js`
      static+dynamic import notice.

## Next slices (ordered)

1. **Release gate — visual/interaction pass.** Settled-viewport pass at
   375 / 1280 / 1440 / 1920 px for split panes, frame fallback, voice status,
   Study Room; plus on-device pinch/long-press feel, iOS Safari, WebContainer
   boot under prod COOP/COEP headers, 100-board synthetic load.
   (docs/checkpoint-current.md, docs/diagnostic-2026-12-12.md "Verified")
   Progress 2026-12-13: Pad home measured headlessly via CDP device emulation
   (`Emulation.setDeviceMetricsOverride`, settled widths) at 375/1280/1440/1920
   plus 320 — `innerWidth` exact and zero horizontal overflow at every width.
   One defect found and fixed: welcome-card buttons clipped at 375
   (`components.css` nowrap row) — labels now wrap inside the pills.
   Study Room deep link renders the private-room gate (no member token in this
   session), so the member view still needs a token/session. Remaining:
   split-pane interaction, frame fallback, voice status, Study Room member
   view, on-device pinch/long-press, iOS Safari, prod COEP WebContainer boot,
   100-board load. (In-app browser tool still unattached in this session;
   headless Chrome CDP used instead.)
2. **Code-split the main chunk.** Progress 2026-12-13: StudyRoomWorkspace,
   HopLabView, AboutView, and ExploreView are now `React.lazy` (like Canvas);
   main chunk 1,393 KB → 1,257 KB, with lazy chunks StudyRoom 69 KB,
   About 28 KB, Explore 21 KB, HopLab 18 KB. The `api.js` dynamic+static
   import warning is fixed: `room-directory.js` no longer dynamic-imports the
   API client — ExploreView injects `{fetchStudyRoom, askStudyRoomAi}` as its
   transport. Runtime-smoke-verified in headless Chrome (About and Study tabs
   load and render). Remaining: main chunk still >500 KB and TldrawCanvas
   1.93 MB (already lazy) — next slice is gating the always-mounted modal
   usages (`ProfileModal`, `ThreadSplitModal`, `MultiPaneBoard`) so they can
   lazy-load too, then re-evaluate raising the 20-board cap
   (culling/memo landed 2026-12-12).
3. **Panels editable/clickable from the Pad without a modal** (HANDOFF #4).
   Extract `PaneAiBar` from `ThreadSplitModal` so AI chat lives inside
   expanded cards; hangout card shows real voice roster/join.
4. **Camera-model rewrite** (`{x,y,zoom}`, true infinity) for the classic Pad.
   Biggest slice. Classic Pad stays untouched until the side-by-side parity
   check against the Canvas tab passes (parity rule, diagnostic Phase 2/3).
5. **Collab/env honesty.** Env-gated "solo preview" banner + health fields when
   Supabase env is absent; one realtime channel per pad; kill short polls when
   Supabase is live. (Diagnostic Phase 3, Collaboration A)
6. **Product slices** (delivery-checkpoint §6): template gallery with real
   starting states; palette + `/` and `@` for boxes/people; credits meter
   counting finished work; Group Pulse score (opt-in).
7. **REA deep study recap + minimum-pieces plan.** Blocked on user answers:
   which app/feature, ownership/terms for reverse engineering.

## One-way doors (explicit go-ahead required)

- Production deploy / push to shared `main`
- TLSync hosting choice + production `VITE_TLDRAW_SYNC_URL` (Canvas sync in
  prod is local-only until then, and says so in its bar)
- REA investigation targets

## Closed decisions (2026-12-13)

- Landscape sources are pinned as `docs/research/treg-landscape-2026-12-13.md`,
  **not** written into `data/study-rooms.json`: that file holds live member and
  token-hash data, and pre-pinned sources in a shipped room would fake the
  user's first-win (delivery-checkpoint honesty fix). Pin into a named room
  only on request.
- Project skill folders committed rather than left untracked.
