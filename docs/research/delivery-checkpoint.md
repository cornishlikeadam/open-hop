# Delivery checkpoint — 2026-12-09

Everything below is in the working tree of `open-hop` on top of `6654d9e`. Nothing was pushed.

## 1. What shipped

### Task Runs — ranked by finished work
- `server/store.mjs` — `runComputerTask` now writes a durable run record (`runs[]`, newest first, capped at 50) with a truthful per-step status: `pending → running → done | waiting | blocked | skipped`. `recordRun`, `listRuns`, `stopRun`.
- `server/index.mjs` — `GET /api/runs?limit=`, `POST /api/runs/:id/stop`.
- `src/lib/api.js` — `fetchRuns`, `stopRun`.
- `src/components/TaskRunsPanel.jsx` — modal list, digest (`N finished · N needing a person · N recent`), per-step icons, Stop on live runs, empty/loading/error states. Header button in `src/App.jsx` (`Runs`).
- `src/styles/app.css` — `.runs-*` on existing tokens; mobile stacking ≤560px; `.oh-spin` disabled under `prefers-reduced-motion`.

### Session Recap — an artifact, not a score
- `src/lib/desk-recap.js` — `buildSessionRecap`, `recapMarkdown`, `rankRuns`. Pure, no DOM.
- `src/components/SessionRecapDialog.jsx` — counts, checklist, sources with attribution, one next step, Copy and Download as Markdown.
- Opened from the study room bar (`Recap`, next to Invite). `src/styles/app.css` — `.recap-*`.

### 60-second first win — one tap, one kept artifact
- `src/lib/first-win.js` — pure `deriveSearchQuery` (reads the subject out of the room title), `pickFirstWin`, `isStarterNode`.
- `src/components/StudyRoomWorkspace.jsx` — a compact card above the map: "Your first win: one pinned source". The button runs the **live** search for the quoted topic, keeps the same results in the Search panel, pins the top result through the existing `handlePinSource`, and opens the recap. Search failure shows the error and pins nothing.
- The card disappears when the room already holds a person-pinned source, so the offer can never outlive the work.
- `src/styles/study-room.css` — `.first-win`, one primary button (single accent), stacks at ≤560px.
- **Honesty fix in the same slice:** the video the room ships with is now `isStarter` and no longer counts as "Pinned a source". Before this, a brand-new room showed `Pinned a source: Done` in the recap without the viewer doing anything. Legacy rooms are matched by shape (`isStarterNode` fallback), so saved rooms are not double-counted either.

### Explore — data browser over the pad (new this pass)
- `src/components/ExploreView.jsx` + `src/lib/explore-math.js` + `src/lib/explore-math.test.mjs` + `src/App.jsx` wiring.
- Full-screen `.explore-shell` (background `--color-media-black`, ink/amber text) with global tab bar hidden via `hop-shell--explore`.
- Three function groups: **Measure** (room box math), **Compute** (Mifflin–St Jeor BMR/TDEE), **Fit** (furniture clearance) — each a live calculator, custom SVG diagram, plain results, derivation drawer.
- Palette: Bitcoin orange `--pop-orange` + Zcash-like amber `--pop-amber` (tokens added), ink-soft/line-soft tokens.

### Ranking rule, enforced twice
- Recaps count **sources pinned, notes saved, checklist steps done, messages sent**. Room population is reported but never ranked or counted as work.
- `rankRuns` orders `done` before `running`, `waiting`, `stopped`, `blocked`, `failed`, then newest-first inside a status.

## 2. Highest-risk honesty bugs fixed

| Was | Now |
| --- | --- |
| A fabricated `reviewer` trace line: "Verified concise, teen-friendly formatting" | Real `checkReply()` that measures the reply it is about to show (words, bullets, links) and says **"No second model reviewed this."** |
| `uname` claimed `OpenHop-OS 1.0 … Browser-Engine VM` | `open-hop-sandbox 1 (command interpreter, not a virtual machine)`; docstring says it recognises a fixed command set |
| Unknown shell command returned exit `0` and claimed it was "logged in workspace" | Exit `127`, "Nothing ran", and the list of supported commands |
| Unrecognised task silently wrote `notes.md` so the desk looked busy | Empty plan → run `blocked` with a plain explanation and the ways forward (known command / URL / file / key) |
| `exec` failing still marked the step `done` | Non-zero exit marks the step `blocked` with the real output |
| Pad cap was 40 in the server while the client and docs said 20 | `MAX_COMPUTERS_PER_PAD = 20`; split now returns a `notice` when the pad fills mid-split instead of silently adding fewer panes |
| `Stop` left `waiting` steps looking live | `waiting` and `pending` both become `skipped`, with "Stopped before it ran" |

## 3. Language that pointed at another base, removed

Product copy and code identifiers now speak Open Hop only:

- `OpenMOSS Planner → Muse Executor → Grokbot Reviewer` → **Planner → Worker → Check** (`ThreadSplitModal`, `PadCanvas`, `App` AI box copy, `/api/ai/engines` `architecture`).
- `Our OpenMOSS + Muse + Grok AI crew` → "The desk assistant".
- `Muse · …` / `OpenMOSS · …` / `Grokbot · …` worker `sourcePattern` values → `Open Hop · …`.
- `mini-page--linen` → `mini-page--paper`.
- "Polar-style split sheet" → "Side-by-side split sheet"; the "Clean-room lesson from Linen" comment is gone.

Provenance stays where it belongs: `docs/research/legal-ethical-gamification.md` and a one-line note in `server/ai-orchestrator.mjs`. Nothing in the UI credits a base we took a mechanic from.

## 4. Verification run today

```sh
cd open-hop
npm install              # node_modules was missing
npm test                 # 76/76 pass  (70 before + 6 new first-win tests)
npm run build            # vite build passes
```

New tests:
- `tests/first-win.test.mjs` — the query is read from the real room title; the offer stops once a source is kept; search-off is stated, never faked; the starter source is not counted and legacy rooms are matched too.
- `tests/desk-recap.test.mjs` — finished-work counts, presence never ranked, local-source honesty, empty session, `rankRuns` order.
- `tests/computer-runs.test.mjs` — a known command runs and reports real output; an unknown request is blocked and writes nothing; free-form plans with no provider stay empty; a URL still plans `navigate`; exit 127 from the sandbox; shell commands wait for a person by default; Stop marks unrun steps skipped; runs list newest-first and capped.

Headless checks (Chrome via CDP, 1440×900 and 390×844):
- Runs dialog: `760px` desktop / `358px` at 390 with no page or dialog overflow, header stacks at ≤560px, focus lands on the `<h2>`.
- Recap: counts and checklist now agree (`Pinned a source: Done` once a source exists), `358px` at 390, no overflow, header stacks, next-step block on `--color-cobalt-soft`.
- Pad top bar at 390 still has no horizontal overflow with the new `Runs` button.
- First win, end to end on a real room created through `POST /api/rooms` (live Wikipedia/OpenAlex search, not a stub):
  - 1440×900: card `733×77`, primary button `161×32`, map still `315px` tall; click → card gone, recap open, `1 Sources pinned`, source `Cellular respiration` with its URL; same-tab reload keeps the pin and hides the card.
  - 390×844: card `366×130` (stacks, button full width `348`), map `338px`, recap `358×535`, no page overflow, focus inside the dialog.
- `polar-linen/index.html` light-theme `.urlbar` re-probed: `rgb(244, 242, 238)` = `--bg-2:#f4f2ee`. The earlier reading was a timing artifact; nothing to fix.

## 5. Known limits (stated, not hidden)

- `runSandboxedShell` is a **command interpreter** over workspace files, not an OS. `COMPUTER_SUPERVISOR_URL` is still the only path to a real container.
- `exec` waits for human approval by default (`requireApprovalForShell: true`). A run can therefore sit in `waiting` until someone approves — the Runs panel says so rather than pretending it finished.
- A 15-pane split needs 14 free boxes; the pad holds 20 in total. On a full pad the API now returns `notice` and the UI shows it.
- Anything needing a real model still needs a provider key; with no key, free-form tasks are honestly `blocked`.
- The first win currently lives in the **Study Room** (a pinned source). The Pad's own 60-second win is still the next slice, so do not claim it there.

## 6. Next slices, unchanged priority

1. Template gallery with real starting states (not screenshots).
2. Palette + `/` and `@` for boxes and people.
3. Credits meter that counts finished work, not sessions.
4. Group Pulse as the score (opt-in aggregate of real work).
