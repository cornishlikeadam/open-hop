# Handoff — Open Hop split panes (2026-12-03)

> **Newer work:** [docs/research/delivery-checkpoint.md](research/delivery-checkpoint.md) covers the 2026-12-09 pass — Task Runs, Session Recap, the honesty fixes (no fake reviewer, no fake VM, no invented writes), the 20-computer cap, and the removal of other-base names from product copy. Tests: `npm test` 70/70, `npm run build` passes.

## Status: feature implemented in this session

The split-pane board is now complete on both sides. Server work was already done and green; this session added the client, wired it in, styled it, and tested it.

## Goal

One board splits into **up to 15 panes**. Each pane is its own box, linked to the root board, with a helper role (`browser`, `prices`, `reviews`, `video`, `reader`, `audio`, `doc`, `code`, `facetime`). A request suggests panes; the owner approves before anything is added; a pane shows a live page only when the target permits framing; merging removes one pane. Layout is a curved monitor bank with a TV power-on reveal, plus an "all panes" wall and a phone deck.

## What is done

### Server (already present at handoff)
- `server/panes.mjs` — roles, `suggestSplit()` (rule-based, works with no AI key), `paneGroup()`, `panePadPosition()`, `checkFrame()`, `MAX_PANES_PER_GROUP = 15`.
- `server/index.mjs:1210–1285` — `GET /api/frame-check`, `POST /api/split/suggest`, `POST /api/threads/:id/split`, `DELETE /api/threads/:id` (merge).
- `server/store.mjs` — split-aware create/delete; `removePane()` refuses to remove a root board.

### Client (added this session)
- `src/lib/pane-layout.js` — pure layout: `layoutPanes(count, stageW, stageH, focusIndex, mode)` → `{x,y,w,h,z,rotateY,opacity,tier}`; `frontCount()`, `phoneDeckHeight()`, `MAX_PANES = 15`.
- `src/components/MultiPaneBoard.jsx` — new modal: curved stage via CSS transforms, front/all modes, click-to-focus, per-pane merge, frame-checked iframes with a safe link-card fallback, and an **explicit approval step** (suggest → select → Add panes). TV power-on is CSS keyframes with `--panes-delay` stagger; disabled under `prefers-reduced-motion`.
- `src/components/ThreadSplitModal.jsx` — "Split view" button in the box topbar calls `onOpenMultiPane(thread.id)`.
- `src/App.jsx` — `multiPaneRootId` state, mounts `MultiPaneBoard`, passes `setBoard` and notices.
- `src/styles/app.css` — `.panes-*` styles using existing design tokens; responsive ≤680 px and reduced-motion rules.
- `tests/pane-layout.test.mjs` — 6 new pure-layout tests.

## Verification

```sh
cd open-hop
node --test tests/panes.test.mjs tests/pane-layout.test.mjs   # 12/12 pass
npm run build                                                # passes
npm test                                                     # 33/33 pass
```

I also fixed a stale assertion in `tests/api.test.mjs` that hard-coded the old 20-computer cap; it now reads `MAX_COMPUTERS_PER_PAD` from `server/store.mjs`, so the cap check still tests the real configured limit. A duplicate `disabled` attribute in `ThreadSplitModal.jsx` was merged into one condition, clearing the only JSX build warning.

## Constraints kept

- 15-pane cap enforced on server and client; suggestions never exceed it.
- Every URL goes through `validateSafePublicUrl` server-side; private IP/localhost blocked.
- POST/DELETE need the session cookie + CSRF token from `/api/session`.
- No forced iframes: `embeddable === false` renders a link card with the reason.
- No motion for users who ask for reduced motion.
- Never install Hopper, Ghidra or IDA — say what is missing and where to get it; the user installs it.
- Original REA request is still unstarted: ask which app and feature, and whether it is the user's own / open source / terms permit reverse engineering, before any RE work. Back findings with file + function/address, keep guesses separate, explain plainly at the end, and show a minimum-pieces plan before writing a reconstruction.

## Git state

Working tree is clean. Four commits on `main`:

- `617d1e6` feat: split a board into up to 15 linked panes
- `3068ea5` feat: add the split-pane board UI
- `d81e032` feat: refine pad field, board looks and design overlay
- `ec4a15c` docs: record split-pane handoff and verification

## Still worth doing

1. **Browser pass at 375 / 1280 / 1440 / 1920 px — not done.** The browser tool reports `[browser.disconnected] No desktop browser is connected to this session. Open this session in the desktop app and wait for it to connect.` Repeating the call does not help; the session has to be opened in the desktop app first.
2. Live-site update / sandbox-vs-live comparison — not started; needs scope confirmation first.

Uncommitted files include: `server/index.mjs`, `server/store.mjs`, `skills-lock.json`, `src/App.jsx`, `src/components/DesignOverlay.jsx`, `src/components/PadCanvas.jsx`, `src/components/ThreadSplitModal.jsx`, `src/lib/api.js`, `src/styles/app.css` (modified); `server/panes.mjs`, `src/lib/board-looks.js`, `src/lib/pad-field.js`, `src/lib/pane-layout.js`, `src/components/MultiPaneBoard.jsx`, `tests/pad-field.test.mjs`, `tests/panes.test.mjs`, `tests/pane-layout.test.mjs`, `.claude/skills/good-css/` (new).
