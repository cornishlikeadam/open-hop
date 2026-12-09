# Instructions review — 2026-12-09

Review of AGENTS.md (and the DESIGN.md it points to) against the existing code, per the Copybook `outdated-claude-md-review` tip. The paper: https://arxiv.org/abs/2610.30571.

## Rules changed

- **AGENTS.md: added the two-way / one-way door rules** (2026-12-09). Copied verbatim from the Copybook `one-way-door-rules-when-to-ask` tip at the user's request. Agents now walk through reversible work and stop at anything irreversible.

## Rules kept on purpose, with reasons

- **AGENTS.md: "Before building or changing UI, read DESIGN.md."** Kept. It is current and the right gate; DESIGN.md itself is the living spec.
- **DESIGN.md §1 Identity, §9 Content (the Jev by TypeSafe judge, the home line).** Kept. Recent user decisions, dated 2026-12-04/05 in the file.
- **DESIGN.md spacing/radius/control tables (§4).** Kept. The token rebuild of 2026-12-03/04 (commit `38dbfaa`) restored `tokens.css` to match them; tests 59/59 and a clean build.

## Divergences found (recommendations, nothing changed yet)

See the table in the session report. Decision items pending the user's picks; each change will be made one at a time with a diff shown.
