# Open Hop — deep diagnostic & restoration (2026-12-12)

Lead diagnostic by 1 lead agent + 5 domain agents (Canvas Foundation, Spatial
Interaction, Mobile & Touch, Design & Personality, Collaboration & Study),
each with A/B workstreams. Evidence = repo at `b405543` (== `origin/main`,
deployed to Vercel ~4 min before audit; live asset `index-C5b2EuAv.js`,
1,384,530 B) + live headers + `npm test` 104/104 at audit start.

## Phase 1 — root cause: why prior spatial prompts under-delivered

Deployment was **not** the failure: HEAD == origin/main and production was rebuilt
the same day. The gap is architectural, in five load-bearing places:

1. **The "infinite canvas" is a finite native-scroll document.** Pan = browser
   scroll of one scaled layer (`PadCanvas.jsx` scroller + `translate(PAN_MARGIN*zoom)
   scale(zoom)`); margin fixed at 1920×1440 (`pad-field.js:2-3`); cards clamp only
   to the NW wall, world grows only SE. No camera model (vs tldraw `{x,y,zoom}`),
   no edge-recentering. True infinity needs the camera rewrite (wave 2).
2. **Touch was single-pointer only.** `dragRef`/`panRef` singletons with no
   `pointerId`, no pinch handler anywhere, `touch-action:none` killing native
   pinch, wheel zoom gated on ctrl/meta. A second finger overwrote the first
   gesture's refs (jump + wrong commit). "Mobile-native fluidity" was physically
   impossible in this code. Also: no `pointercancel` on the stage (stuck drags),
   and any touch on a card body instantly became a drag, hijacking pan.
3. **Everything real lived in modals.** Card bodies are static posters except
   YouTube (muted, `pointer-events:none`, non-interactive) and Prompt Engineer.
   Terminal/AI/files/cart live in `ThreadSplitModal`; panes in `MultiPaneBoard`.
   Demo utilities (lunch cart, inspo, study checklist, prompt families) are
   local `useState` theatre — reset on reload, never synced.
4. **No viewport culling, full-tree re-renders.** All ≤20 cards always mounted;
   `onScroll` called `setViewOrigin` unthrottled (whole 1,972-line component per
   scroll tick); drag `setLocalPos` per move. Single 1.38 MB JS chunk, no lazy
   routes. 20-board cap is in `server/store.mjs:25` — raising it safely needs
   culling + memo first.
5. **Save path could snap back silently.** `handleMoveThreadPos/handleUpdateThread`
   did `setBoard(res.board)` unconditionally (slow response overwrites newer
   optimistic state) with empty `catch {}` (silent divergence, lost on reload).
   Server: whole-board JSON sync-write per PATCH. Collab split-brain on top:
   without Supabase env, realtime = same-browser `BroadcastChannel` only and
   Vercel `/tmp` persistence is per-instance — invites/calls silently do nothing
   cross-device (no health/banner signal). Four incompatible collab models
   (personal pad / shared board / stranger snapshot / study room separate store).

Reference gaps vs tldraw/Excalidraw/Miro: no camera, no pinch, no lasso/group,
no per-shape updates (whole-board payloads), no version fields. What transfers:
camera model + viewport mounting (tldraw), per-element version/reconciliation
(Excalidraw). DOM cards (iframes/xterm) rule out canvas rendering.

## Phase 2 — landed in this pass (working tree, 107/107 tests, build green)

Canvas (`src/lib/pad-field.js`, `PadCanvas.jsx`):
- Two-finger pinch-zoom + two-finger pan via capture-phase pointer cache;
  `pinchZoom` pure helper (tested). Pinch commits an in-flight drag/resize once;
  finger remaining after pinch-out re-anchors as pan (no jump/fling/tap).
- Viewport culling: off-screen cards unmount to inert placeholders
  (`visibleWorldRect`/`rectVisible`, 700-unit halo; dragging/selected/grouped/
  linking/live-terminal/search-match exempt). Family boards culled too.
- Shift+click multi-select + Shift-drag lasso (`rectsIntersect`, tested) +
  group drag (one commit per board on release); Esc/chip clears.
- Search fly-to: first match centers at readable zoom (bar untouched per
  DESIGN.md); refires only when first-match board changes.
- `onScroll` coalesced to one commit per frame (rAF) — was per-tick full render.
- Long-press arbitration on touch: 380ms press = drag (haptic tick), >10px swipe
  starting on a card = pan, quick tap still opens/pins. Mouse drag unchanged.
- `pointercancel` handler: commits what moved, never taps/flings, clears stuck state.
- Reduced-motion guard on fling (DESIGN.md §7).

Inline/spatial:
- Terminal card tap now mounts the real `RealTerminal` in place (one live shell
  at a time; drag-guarded; fills card viewport). AI-inside-box extraction and
  hangout-body voice roster remain wave 2 (see agent specs).
- QuickPost now honors the view-center x/y/parentId PadCanvas computed
  (App previously discarded them and re-slotted to a grid).

Data integrity:
- Per-thread dispatch sequence in App: stale PATCH responses dropped instead of
  overwriting newer optimistic state; failure retries once after 2s, then
  surfaces a notice. Server stamps `thread.v` + `updatedAt` per patch.

Mobile/CSS:
- Safe-area insets on pad controls/omnibar dock/FAB (≤820px); 16px coarse-pointer
  inputs (kills iOS focus zoom); 44px hit expansion for resize handle;
  unlink button class fixed (`pad-edge-pill__del` had no styles → `__x`);
  34 undefined Explore CSS vars mapped to real tokens.
- Personality (existing tokens only): tactile hover lift + shadow, sticker-chip
  rotations, tape strip on poster boards.
- `vercel.json`: COOP `same-origin` + COEP `credentialless` on all routes —
  without these WebContainer (real terminal engine) can never boot in prod.

## Phase 3 — five agents × two sub-agents (assignments + first tasks)

Studied this pass (evidence above); wave-2 execution owners:

1. **Canvas Foundation** — A: camera-model rewrite (`{x,y,zoom}`, delete
   PAN_MARGIN/scrollSize coupling, edge-recentering = true infinity). B: extract
   memoized `PadCard`, direct-DOM drag writes, cull edges/pills, code-split
   chunks (1.38 MB → lazy views), then raise the 20-board cap.
2. **Spatial Interaction** — A: extract `PaneAiBar` from ThreadSplitModal so AI
   chat lives inside expanded cards; expand-in-place on double-tap; hangout card
   shows real voice roster/join. B: search match cycling + count; ghost-card
   creation on double-tap/two-finger tap (no modal form); resize snap presets;
   `ResizeObserver` refit in RealTerminal.
3. **Mobile & Touch** — A: device test matrix (320/390px, iOS Safari, 120Hz fling
   decay fix, velocity windowing). B: controls-pill scroll affordance + icon-only
   narrowing ≤420px with aria-labels; popover-API fallback for old Safari.
4. **Design & Personality** — A: tokenize poster/paper hex, delete dark twins
   (night poster currently violates "no brown/amber in dark"). B: **decision
   needed** — DESIGN.md table vs flattened tokens.css (cobalt focus, sage/amber,
   radius/type ladders); motion compliance (MultiPane layout-property transitions,
   Framer durations >220ms).
5. **Collaboration & Study** — A: env-gated "solo preview" banner + health fields;
   one realtime channel per pad; presence actually wired (cursors in Study too);
   kill 3.5s/4s polls when Supabase live. B: stranger layout mirroring (send x/y,
   per-side relative geometry, live move updates); persist demo state via
   `thread.specimenState`; unify AI callers (delete duplicated `callRealLlm`).

## Addendum — tldraw integration (same day, after restoration)

Additive per parity rule: classic Pad untouched; new lazy **Canvas** tab
(`src/components/TldrawCanvas.jsx`, 1.93 MB chunk loaded on tab open only).

- `src/tldraw/BoardShapeUtil.jsx` / `RoomShapeUtil.jsx`: spec-exact fields and
  validators (`src/tldraw/types.js`), rendered in Open Hop tokens (status dot
  mirrors Pad: running sage / co-pilot accent / human-wheel amber / stopped
  muted; video = poster + chip; terminal = dark poster). Room status colors
  map to focus/sage/error/amber/muted tokens.
- Migration (`src/lib/tldraw-migrate.js`, tested): threads → board shapes
  (specimen→boardType, x/y/w/h/title preserved, `meta.threadId` link back to
  the server board), links → unbound arrows. First load migrates; later loads
  restore the localStorage snapshot (`openhop_tldraw_<roomId>`, debounced
  `store.listen`). No pad data is mutated by Canvas.
- Collaboration: `@tldraw/sync` `useSync` (`loading/error/synced-remote` →
  `store.store`), one room per pad (`<VITE_TLDRAW_SYNC_URL>/<roomId>`).
  Env-gated: unset in prod today, so Canvas runs local-only and says so in
  its bar. Needs a self-hosted TLSync server to enable.
- Parity deltas (honest): YouTube/terminal are posters inside shapes (live
  playback/interactive xterm stay on the Pad — tldraw gesture ownership makes
  embedded widgets fight drag). Arrows migrated bound (deterministic shape
  ids per thread, edge anchors + binding records) since 2026-12-12 follow-up.
  Retirement of the old Pad awaits the side-by-side parity check.

Follow-up same day (write-back + sync server):
- Canvas→Pad write-back: local board edits (move/resize/rename on shapes with
  `meta.threadId`) debounce-PATCH the server thread (`shapePatch`, tested);
  remote sync edits are not echoed. Deletes in Canvas do not delete threads.
- `server/tldraw-sync.mjs`: `TLSocketRoom` per roomId over `ws` upgrade on the
  standalone server (`/tldraw/<roomId>`), schema includes board+room shapes.
  Protocol handshake smoke-tested against `createAppServer` (connect reply,
  protocol v8). Rooms are in-memory; Vercel serverless cannot host websockets,
  so prod sync needs this server deployed somewhere long-lived (VPS/Fly/CF
  Durable Objects port) + `VITE_TLDRAW_SYNC_URL` set there. Until then prod
  Canvas is local-persistence + write-back only, and says so.

## Verified

- `npm test` 107/107 pass (3 new pad-field suites: culling halo, lasso intersect,
  pinch clamp). `npm run build` passes (pre-existing >500 kB chunk warning only).
- Not yet verified: on-device pinch/long-press feel, iOS Safari, WebContainer boot
  under new COEP headers in prod, 100-board synthetic load. No deploy performed
  in this pass (production deploy is a one-way door — awaiting go-ahead).
