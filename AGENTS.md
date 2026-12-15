# Open Hop

Before building or changing UI, read DESIGN.md.

Walk through two-way doors and show me after. Stop at one-way doors.

Two-way door: anything you can undo. Code, branches, PRs, test data, dev infra.
One-way door: anything you can't. Prod data, deploys to users, force-pushing a shared branch, deleting what you didn't make, a message sent to another person.

If my answer would be a rubber stamp, don't ask. If running something could answer the question, run it instead. Save questions for taste and product calls only I can make. Ask one at a time, with your recommendation, using your built-in question tool.

## Copybook
- Before editing, read the code involved and say in one line what the cause or the requirement is. No edits on a guess.
- Change only what was asked. List other problems you notice at the end; do not fix them.
- If the same bug survives two fixes, make no third fix on a guess. Investigate without editing until you have evidence, then start your reply with `Copybook:` and say what you tried, what the evidence shows, and what I need to decide.
- In a long report, put what you need from me first, numbered.
- If I correct the same mistake a second time, propose one line for this file so it does not happen again.
- If Copybook is installed (skill or MCP), find the tip named here by its title and say `Copybook: using <tip>`:
  - A plan is written and no code has been changed yet, or a change across several files is finished and a commit, PR or merge comes next: "Blast radius, red team and 3 more prompts"
  - A site is about to go live for the first time: "Pre-launch site check: 20 page items"
  - Work is being handed over or paused, or will not finish in this session: "HANDOFF.md for the next agent"

---

## UI refinement mode (added 2026-12-15)

This repo is in a **refine-only** phase: make what exists solid on a phone (390×844) and a desktop (1440×900). Add nothing. Open Hop is a shared study desk on a pannable map with draggable, stretchable boxes (video, hangout/voice, Stranger 3+3, terminal, group lunch, inspo board, prompt seed map), AI inside each box, no account needed, teen-friendly.

### Always on (these tags apply to every UI task here, even if the owner does not type them)
- **[LOCK-LOGIC]** Every feature, state, query, handler and API call keeps working exactly as before. You may change markup structure, class names, CSS, layout wrappers and aria attributes. You may move a control into another container only if the same handler still runs. Do not edit: server/**; api/**; supabase/**; src/lib/**; src/tldraw/**; tests/**; package.json; vercel.json. If a UI fix truly needs a logic change, stop and write `NEEDS LOGIC: <what, why>` in your report instead of doing it.
- **[TOKEN-LOCK]** Use the tokens and components that already exist (src/styles/tokens.css, the .btn / .field-* / .pad-card classes, DESIGN.md sections 2 to 5). No new colours, font sizes, radii, shadows or spacing numbers. No `!important`. No inline `style` except values computed at runtime (drag position, measured size). If a token is missing, report it; do not invent one.
- **[NO-AI-SLOP]** Remove or merge overlapping, duplicate or decorative UI. The rules are in "Anti-slop rules" below. When in doubt, delete the decoration and keep the control.
- **[KEEP-DESKTOP]** Phone work lives inside the existing phone breakpoint (780 px (tabs become the Menu drawer) and 820 px (phone Pad stage)). The 1440×900 screenshot of every screen you touch must look the same afterwards unless the owner asked for a desktop change.

### Switch on per task
- **[MOBILE-LIGHT]** The phone gets the lightest version of the same features: no sideways page scroll (at 390 and at 320); one primary action per screen; secondary actions go into a sheet, menu or "More"; every control at least 44×44 px; primary actions in the thumb zone (bottom 40% of the screen) or in the top bar; sticky top bar no taller than 12% of the screen (about 100 px); at most one floating element over the content; no scroll box inside a scroll page unless it is the map; long pages get a jump list or collapsible sections; use `dvh` not `vh` and `env(safe-area-inset-*)` for anything stuck to a screen edge; nothing that only works on hover. Hide, never delete: detail moves behind "Show more", it does not disappear.

### Action words (the owner types these; do exactly this)
| Word | What you do |
| --- | --- |
| **[AUDIT <layer or all>]** | Read-only. Run the check (below) at both sizes, open the layer's screens, list findings as `ID · severity · screen · what is wrong · file`. Change nothing. End with the three worst items. |
| **[PLAN <layer>]** | Turn the open findings into at most 5 small diffs. For each: files, the visible change, the risk, what could regress on desktop. Stop and wait for `go` (or for [SHIP] in the same message). |
| **[SHIP <layer>]** | Build the approved plan (or the current plan if none is pending), then run the gate. **Only if every gate step passes**, commit to a branch named `ui/<layer>-<n>` with the evidence in the commit body. Never push to main. Never deploy. Never ship while a gate step fails: report the failing step instead. |
| **[REDO <layer>: reason]** | `git revert` the last ship of that layer (never reset or force-push), re-read the findings plus the owner's reason, try a different approach. A second [REDO] on the same finding: stop, investigate without editing, and report evidence and options. |
| **[LOCK <layer>]** | Add the layer's files to `.ui-locks` and save its current screenshots as the baseline. From now on nobody edits those files. If a fix elsewhere needs one, stop and ask. |
| **[UNLOCK <layer>]** | Remove the lock. Only the owner can ask for this. |
| **[SLOP-CHECK]** | Read-only. Review the current diff and the screens against the anti-slop rules. List violations as `file:line · rule · fix`. |
| **[STATUS]** | One table: each layer, state (open / in progress / locked), last gate result, number of open findings. |

Directive tags and action words combine: `[MOBILE-LIGHT] [AUDIT nav]`, `[SHIP pad]`, `[REDO controls: the sheet covers the Send button]`.

### The gate ([SHIP] runs all of this and shows the output)
1. `npm run build && npm test` passes (build and any tests).
2. `node tools/ui-check.mjs --url <local or preview URL> --name <screen> --allow-x .pad-scroller` for every screen you touched. It must print `RESULT: PASS`. It checks: no sideways overflow, no overlapping fixed elements, tap targets, covered controls, scroll boxes, type scale, console errors, sticky bar height, page length. Add `--compare-desktop <baseline.json>` to catch desktop drift.
3. `tools/lock-guard.sh <base>` passes (<base> = the branch this ui/<layer>-<n> branch was created from; no logic file, no locked file, diff ≤ 300 lines).
4. Look at the two screenshots the check saved (`*-mobile.png`, `*-desktop.png`). Say in one line what changed and what you checked. Attach both paths.
5. List every control you touched and say which handler it still calls ([LOCK-LOGIC] evidence).

The check only reads: it blocks writes to `/api`. Never press Save, Import, Send, Clone or Delete on production. Run checks against `npm run dev` (server/dev.mjs) or a Vercel preview.

### Branches
Setup lives on branch `ui/setup`. Each pass branches from the previous pass's branch (or `ui/setup`) and is named `ui/<layer>-<n>`; layer names are `nav`, `controls`, `content`, `state`. Run `tools/lock-guard.sh <that base branch>`. Agents never merge, never push to main, never deploy: the owner merges. Check output goes to `.ui-shots/` (git-ignored).

### How to work
- Read the code involved first and say in one line what the cause is. No edits on a guess.
- Smallest diff that fixes the finding. One layer per branch. Do not reformat files.
- Look at the screen after every change, at both sizes, before moving on.
- Fix only what the finding says. List other problems you notice at the end; do not fix them.
- Before you build something new, look for the component that already exists. Do not add a feature, a page, a setting or a dependency.

### Layers and who owns them
| # | Layer | Main files | Role |
| --- | --- | --- | --- |
| L1 | Shell / nav: top bar, Menu drawer, tabs | App.jsx, NavDrawer.jsx, components.css, redesign.css | 2 |
| L2 | Onboarding: welcome card, first win | App.jsx (`pad-welcome`), redesign.css | 2 |
| L3 | Pad map: scroller, wires, zoom/fit | PadCanvas.jsx, app.css | 3 |
| L4 | Box cards: video, hangout, Stranger, terminal, lunch, inspo, prompt seed | PadCanvas.jsx, PaneTypes.jsx, PromptEngineer.jsx, RealTerminal.jsx | 3 |
| L5 | Study Room (desk; Watch/Search/AI/Call/Play tabs) | StudyRoomWorkspace.jsx, study-room.css | 3 |
| L6 | Bottom controls: omnibar dock, zoom/fit toolbar, Add a demo box | App.jsx, PadCanvas.jsx, app.css | 4 |
| L7 | Calls, voice, Stranger 3+3, group pulse popovers | CallDock.jsx, StrangerModePanel.jsx, PaneVideoChat.jsx | 4 |
| L8 | Studio (design overlay), dialogs and sheets | DesignOverlay.jsx, NativeDialog.jsx, ThreadSplitModal.jsx, ProfileModal.jsx | 4 |
| L9 | Pages: Profiles, Hop Lab, About, Explore | ProfileModal.jsx, HopLabView.jsx, AboutView.jsx, ExploreView.jsx | 3 |
| L10 | Canvas (tldraw) tab and every loading/empty/error state | TldrawCanvas.jsx, App.jsx (Suspense fallbacks) | 5 |

Roles: **1 Lead Coordinator** (scope and token guard; owns tokens; enforces [LOCK-LOGIC] and [NO-AI-SLOP]; runs [STATUS]) · **2 Navigation & Shell** · **3 Pad & Boxes (map, boxes, Study Room)** · **4 Controls, Calls & Sheets (omnibar, toolbar, Calls, Studio, Stranger, hangout)** · **5 State & Performance**. The owner pastes one role prompt per pass. One agent edits one layer at a time.

### Anti-slop rules (what [NO-AI-SLOP] means)
1. No card inside a card. Page sections are plain bands; cards are for repeated items, dialogs and real tools.
2. No decorative gradients, glass/blur, glow, orbs or drop-shadow stacks. A shadow is allowed only to show that something floats (menu, sheet, dragged box).
3. One accent colour. Colour means something (status, primary action). Never decoration.
4. Type: only the sizes in the scale; two weights; no tracked capitals except an existing 12 px label style; headings are smaller inside panels than on a page.
5. Spacing only from the scale. Same gap between same kinds of things.
6. One primary button per screen. Tools get icons (with a name on long-press/hover); commands get a text label.
7. No badge, chip or pill that does not change with state. "NEW", "AI", "Pro", "Live" appear only if they are true right now.
8. No widget appears in more than one place on a screen. Pick one home for it.
9. No text in the app that explains the app. One line of plain help at most, where the task happens.
10. Text must fit its box: wrap, or truncate with an ellipsis and a full-text title; never break inside a word ("All unit s" is a bug).
11. No element covers another element's content. Floating things get their own reserved space or move into a menu.
12. Motion only with transform and opacity, only to show a state change, off for `prefers-reduced-motion`.
13. Loading, empty and error each get a plain sentence and a next step. No bare spinners. No raw library error screens.
14. **The existing design wins.** Where this list disagrees with Open Hop's own design rules, follow the design rules.

### Standing decisions in this repo (never override without the owner)
- The phone Pad keeps its horizontal side-scroll (DESIGN.md, Spacing & layout). Clean up redundancy, never replace that axis. `--allow-x .pad-scroller` exists for this.
- The Pad search/omnibar bar keeps its look and behaviour unless the owner names it. You may change what sits next to it, never the bar itself.
- Boxes drag across the whole visible paper and every box keeps its stretch handle; the prompt-seed family stays sibling boards (DESIGN.md, Interaction).
- The mobile Menu drawer pattern stays. The Study Room phone bottom tab bar (Map/Watch/Search/AI/Call/Play) is good: keep it.
- Copy: the judge is Jev by TypeSafe. The header wordmark is 'Open Hop' with 'by Robotic Discipline'; the phone header currently drops the second line. Ask the owner before changing either way.
- Do not touch Supabase keys or env. (A masked `sb_secret_…` value was seen in a browser request; the owner must check it in Vercel. Not a UI task.)
- Decision D1 (2026-12-15): welcome card on phones = a short banner directly under the top bar (not floating), at most 96 px, one headline line, ONE primary button 'Try a Study Room', 'Explore the Pad' as a text link, 44x44 dismiss; it scrolls away and never overlaps the dock; on desktop it must no longer cover the 'Start Here' box (OH-09). (Playbook default, applied by the agent; owner to confirm.)
- Decision D2 (2026-12-15): phone header = short brand only ('Open Hop'), as the code does today; top bar = brand + task runs + explore + Menu. Note: DESIGN.md section 1 says the wordmark is never shortened in the header; the code and this decision disagree with it. (Playbook default = existing code; owner to confirm.)
- Decision D3 (2026-12-15): phones keep ONE floating button (Calls); Studio moves into the Menu drawer under a 'Tools' heading and opens the same panel with the same handler. Desktop unchanged. (Playbook default, applied by the agent; owner to confirm.)
