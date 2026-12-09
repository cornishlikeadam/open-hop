# Polar and Linen: verified mechanics for Open Hop

Checked 9 December 2026 against public official pages. This supplements the earlier draft without replacing it. These are documented product claims, not authenticated hands-on tests or recovered proprietary implementations. Recommendations are our inferences.

## Corrections to the earlier notes

- The opening and Desk Sprint attribution in `roadmap-and-tech.md` are reversed: **Polar** documents browser tasks, bots and repeatable workflows. **Linen** describes design options, screenshot-derived visual systems and code export. Neither cited source establishes a scheduled social study-room product.
- Polar's present documentation says some accounts no longer expose Workflows and should use bots for recurring work. A universal workflow-first onboarding recommendation would miss that qualification. [Workflow documentation](https://polarbrowser.com/docs/workflows)
- Linen's homepage confirms a pay-as-you-go proposition but does not substantiate the draft's exact per-design prices, subscription minimums or asset fees. Its `/pricing` page was inaccessible in this pass. Treat those numbers as unverified historical notes and exclude them from financial planning. [Linen homepage](https://linen.ai/)
- Neither vendor page proves that copying its mechanics will increase Open Hop retention. The roadmap must validate that hypothesis with Open Hop cohorts.

## Category: Contextual assistance and task control

**Competitor source: Polar — Command panel and task lifecycle.** The panel works beside the current page, accepts selected text, supports additional tab context, and retains a separate conversation per tab. [Command panel](https://polarbrowser.com/docs/command-panel)

**Feature description:** Tasks expose progress, four effort levels, Stop, queued follow-ups versus immediate steering, and explicit input requests. Interrupted work can continue; errors have retry behavior. [Run tasks](https://polarbrowser.com/docs/tasks)

**Adaptation strategy:** Attach an assistant conversation to the selected Pad card. Persist explicit context card IDs and source revisions. Put each actionable request into a task record with steps, outputs and a real runtime status. A steering message should take effect at a safe step boundary; Stop must cancel execution rather than merely hide animation. Preserve the existing Pad search bar and use a separate task action on the card.

**User benefit:** The user can inspect what the assistant used, correct direction without starting over, and recover useful partial work. This is a proposed benefit, not measured vendor evidence.

**UX lesson:** Keep context visible beside the work, and give interrupted, failed and input-blocked tasks distinct next actions. Do not reproduce Polar's branding or page artwork.

## Category: Repeatable work and editable memory

**Competitor source: Polar — workflows and bots.** Workflows save repeatable instructions and support schedules, app events and authenticated webhooks; runs and memories remain inspectable. Its documentation distinguishes bot-led ongoing work from repeated workflow steps. [Workflows](https://polarbrowser.com/docs/workflows)

**Feature description:** A bot has an ongoing goal, job files and skills, with separate lists for waiting, working, upcoming and finished tasks. Users can edit its goal and stop scheduled work. [Bots](https://polarbrowser.com/docs/bots)

**Adaptation strategy:** Introduce an editable Desk brief: goal, allowed sources, output format, and durable user corrections. A later Desk Sprint can instantiate a short task list, associate it with a room, and record a recap. Start with manually triggered templates; add schedules after task reliability and metering work. Store recurrence timezone, next occurrence and retry identity on the server.

**User benefit:** A study group resumes with its agreed context and can inspect or remove remembered instructions. Scheduling is an extension of a reliable session, not an excuse to run hidden work.

**UX lesson:** Show the next run and pause control where the recurring job lives. Memory should be an editable document, not an opaque claim that the assistant has learned the user.

## Category: Cost clarity

**Competitor source: Polar — credits and pricing.** Billing shows balances and reset dates; task details expose usage. Recurring work consumes credits and insufficient credit can interrupt tasks. Auto-reload has a monthly spending ceiling. [Credits documentation](https://polarbrowser.com/docs/credits)

**Pricing snapshot:** The public monthly page lists Pro $20/10,000 credits, Pro+ $60/36,000 and Max $200/160,000; it labels prices as of November 2026. These are vendor units, not transferable estimates of Open Hop cost. [Polar pricing](https://polarbrowser.com/pricing)

**Adaptation strategy:** Show estimated spend before execution, actual model/runtime usage afterward, and a user-set run cap. Distinguish Open Hop credits, third-party BYOK charges, and local deterministic behavior. Meter at the execution service with idempotent ledger entries and reserve/refund logic.

**User benefit:** People know which service charges them and why a task stopped. Keep the board usable when a paid agent budget is exhausted.

## Category: Visual exploration and brand consistency

**Competitor source: Linen — option generation, screenshot analysis and components.** Its homepage advertises nine design options in about 50 seconds; screenshot analysis covers color, typography, spacing and components, with consistent interactions and data visuals. It also advertises responsive code plus token extraction wrapped in vanilla Web Components. These are marketing claims; their speed, fidelity and production quality were not independently tested. [Linen](https://linen.ai/)

**Adaptation strategy:** Offer a small set of named variations for a published study page, all driven by the existing Open Hop token system. Let the user compare options with the same real board content. Use screenshot-derived palettes as proposals requiring an accessible contrast check; do not claim a screenshot reveals interaction behavior or the original component architecture. Keep the live Pad's established warm canvas, red accent, draggable cards and visible wires.

**User benefit:** The same research becomes an understandable artifact with less formatting effort, while the working desk remains familiar.

**UX lesson:** Explore alternatives before committing, then expose the design decisions as editable tokens. A token export is not evidence that a complete production application has been generated.

## Prioritized synthesis

1. **First:** card-scoped task records, truthful statuses, retry/stop behavior, source provenance and spend visibility. These attach directly to the existing desk and can be validated through completed real tasks.
2. **Next:** editable Desk briefs and manually run templates; then a versioned, permission-reviewed public study-page export with a few accessible style choices.
3. **Later:** recurring Desk Sprints with timezone-aware schedules, run history and budget caps, followed by connectors justified by observed source-import demand.

The combined opportunity is an **evidence-backed Desk Sprint**: a shared board selects context, humans and agents complete visible tasks, and the result becomes a cited recap that can be reused as a template. Polar informs execution; Linen informs artifact exploration; Open Hop contributes the spatial shared desk. This is an original adaptation proposal, not a feature either competitor was shown to ship.

## Residual unknowns

- No authenticated vendor task, workflow, bot or export was executed in this pass.
- No vendor internals, model weights, proprietary source code or private policies were recovered.
- Linen's exact pricing, export fidelity, accessibility and screenshot-extraction accuracy remain unverified.
- Public marketing testimonials are selected by vendors; they do not establish independent review consensus.
- Open Hop's actual gaps must be confirmed against its current source before implementation; this document makes no new claim that a feature is absent merely because it is not mentioned in marketing.
