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
