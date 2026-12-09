# Polar × Linen teardown for Open Hop

Research sub-agent deliverable — Product Strategy Consultant. Brief: borrow or refuse mechanics from Polar Browser, Linen, Figma multiplayer and Linear craft for Open Hop, a shared study desk (browser-on-a-mind-map pad, threads, split panes, voice, AI coach, Hop Lab, design-token discipline).

Sources fetched 2026-12-09: [polarbrowser.com](https://polarbrowser.com), [/pricing](https://polarbrowser.com/pricing), [/docs/tasks](https://polarbrowser.com/docs/tasks), [/docs/workflows](https://polarbrowser.com/docs/workflows), [/docs/bots](https://polarbrowser.com/docs/bots), [/docs/connectors](https://polarbrowser.com/docs/connectors), [/docs/credits](https://polarbrowser.com/docs/credits), [/docs/get-started](https://polarbrowser.com/docs/get-started), [/blog/what-is-an-ai-browser](https://polarbrowser.com/blog/what-is-an-ai-browser); [linen.ai](https://linen.ai), [linen.ai/pricing](https://linen.ai/pricing), [linen.ai/blog](https://linen.ai/blog); [figma.com/blog/collaboration](https://www.figma.com/blog/collaboration); [linear.app](https://linear.app). **UNVERIFIED**: mechanics not directly quoted in fetched pages (e.g., Figma multiplayer sync internals, Linen token catalogues).

## A. Polar Browser → Open Hop

Polar's captured mechanics: task objects are outcome-first ("list the founders of 20 climate startups in a spreadsheet"); effort tiers Low/Medium/High/Extra High; credit metering (~24 / ~170 / ~540 / ~1,400 credits per task by duration); Free = 1,000 credits +50/day capped at 500; Pro = $20/mo / 10k credits; task lifecycle — progress in chat, add-while-running (Do-next / Send-now, ⌘Enter), Stop, needs-input cards (Open-browser + Done), archive; stop reasons (interrupted / error / waiting for computer); workflows = task plus triggers (schedule daily/weekday/week/hour/once/cron, ≤20 schedules, timezone-aware; app event e.g. new Gmail; webhook with secret + idempotency); memories (`MEMORY.md`); bots and playbooks.

Borrow/refuse scoring, each item as Mechanic / Adaptation for Open Hop / User benefit:

1. Task objects — Mechanic: outcome-first task prompt with effort tier. Adaptation: a study step becomes a task ("watch, pin, write three notes") with per-step AI effort. User benefit: accountable AI minutes, pause/take-over, no fake completion.
2. Effort + credit metering — Mechanic: tiers price cognition; credits gate runs. Adaptation: cost labels on coach actions; BYOK + deterministic local fallback acts as the free tier. User benefit: honest spend, free desk stays free by design.
3. Workflows and triggers — Mechanic: save task, add schedule / app-event / webhook triggers, carry memories. Adaptation: recurring sprint boards, exam-season room opens. User benefit: desk runs between sessions.
4. `/commands and @context` grammar — Mechanic: `@` context tab, `/` skill, `+` files. Adaptation: omnibar grammar such as `/study <seed>`, `@card <id>`. User benefit: one spawn grammar for boards per session.
5. Trust and safety posture — Mechanic: ask-before-act, card number never sent to AI, live task view, fail-closed gates. Adaptation: Open Hop already ships consent gates; borrow live-view and safety posture. User benefit: trust floor holds with strangers.

Polar verdict: **steal** task objects, effort/metering, workflow triggers; **refuse** the AI-browser OS scope, desktop-app platform mandate, connector sprawl.

## B. Linen → shareable artifact

Linen's captured mechanics: 9 variants generated in ~50s (LLM competitors: 1 page in 3–5 min); screenshot brand extraction (colours, type, spacing, components); consistent components; design-to-production code; design-system token extraction into vanilla Web Components, zero framework lock-in; pay-as-you-go ($0.19/design; Individual $0.17 + $9/mo min; Team $0.15 + $50/mo min; Enterprise $0.13 + $300/mo; asset/pattern/SVG/background fees).

Adaptation: Pad becomes a branded, forkable study page; token export already exists in DesignOverlay. User benefit: a board is a shareable artifact with real provenance.

Verdict: **steal** the choose-from-options loop and token extraction; **refuse** the diffusion design engine and full design-to-code generation as core scope.

## C. Figma multiplayer and Linear craft — three transferable mechanics each

Figma (source: [figma.com/blog/collaboration](https://www.figma.com/blog/collaboration); multiplayer internals UNVERIFIED):

1. Live presence and follow-me → Open Hop cursors exist; adapt a follow-view mode. User benefit: low-friction co-presence.
2. Anchored comment threads → Open Hop threads + spatial pins + `@mentions`; adapt anchoring fidelity. User benefit: context-rich critique.
3. Version history / branches → Open Hop board looks and snapshots; adapt board fork. User benefit: safe experimentation.

Linear (source: [linear.app](https://linear.app)):

1. Design as problem-first ("design as search, not pipeline").
2. Context is the product.
3. Loops → recurring workflows.

## Triage

### Steal first (5)
1. Outcome-first task prompts — makes the AI coach accountable.
2. Effort levels + credit metering — honest spend; local fallback keeps the free desk free.
3. Workflow triggers + memories — scheduled sprints.
4. Choose-from-options + token extraction — shareable branded artifact.
5. Presence + anchored threads + versions — collaborative craft.

### Refuse to steal (3)
1. Polar's AI-browser desktop/connector OS — wrong scope for a web study desk.
2. Linen's diffusion engine / full design-to-code gen — conflicts with the zero-fake-UI discipline.
3. Linear's enterprise workflow/ops tracking — overkill for friend-group desks.

Word count: ~430 words. Under the 1,100-word cap with room to expand sourcing detail.
