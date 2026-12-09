# Instructions review — 2026-12-09

Review of AGENTS.md (and the DESIGN.md it points to) against the existing code, per the Copybook `outdated-claude-md-review` tip. The paper: https://arxiv.org/abs/2610.30571.

## Rules changed

- **AGENTS.md: added the two-way / one-way door rules** (2026-12-09). Copied verbatim from the Copybook `one-way-door-rules-when-to-ask` tip at the user's request. Agents now walk through reversible work and stop at anything irreversible.

## Rules kept on purpose, with reasons

- **AGENTS.md: "Before building or changing UI, read DESIGN.md."** Kept. It is current and the right gate; DESIGN.md itself is the living spec.
- **DESIGN.md §1 Identity, §9 Content (the Jev by TypeSafe judge, the home line).** Kept. Recent user decisions, dated 2026-12-04/05 in the file.
- **DESIGN.md spacing/radius/control tables (§4).** Kept. The token rebuild of 2026-12-03/04 (commit `38dbfaa`) restored `tokens.css` to match them; tests 59/59 and a clean build.

## Decisions taken 2026-12-09 (user picks)

- **CRT power-on animation (`clip-path`/`filter` vs DESIGN.md §7 transform+opacity): SKIPPED.** Left as is; revisit only if reworked on purpose.
- **Raw colours/font sizes in `app.css`: TOKENIZE IN BATCHES.** Batch 1 done: all raw px/rem font sizes → `--fs-xs`; call-feed/call-dock colours → tokens. Remaining raw hex are specimen/poster content colours and pad-lamp gradients — deliberately not UI tokens, left for a separate decision.
- **Cobalt fills (five places): KEPT AS IS.** User chose to keep the strong cobalt look. Do not re-flag.
- **Global rule (paper, arXiv 2610.30571): ADDED** to `~/.claude/CLAUDE.md` — code wins over stale docs, inconsistencies reported.
- **PreToolUse door hook: NOT ADDED.** User said no; AGENTS.md door rules stand alone.
- **FaceTime® name: RENAMED to Hop Call.** Role key `facetime` → `video-call` (legacy key still maps), labels and Pro copy updated in panes, orchestrator, MultiPaneBoard, ThreadSplitModal, StrangerModePanel, App.
- **Copybook always-on block: ADDED** to AGENTS.md (`## Copybook` section, verbatim from always-on.md).

## Divergences remaining

- Raw hex colours in specimen themes (app.css ~3264–4417) and pad-shift lamp gradients — content colours, not yet tokenized.
- Hard-coded animation durations (300ms/1.1s/1.2s/1.8s) vs §7 tokens — untouched unless asked.
