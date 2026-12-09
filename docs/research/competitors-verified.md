# Open Hop competitor and review evidence

Research checked 2026-12-09. This is a replacement evidence layer; `direct-competitors.md` is preserved as the earlier draft. Official documentation supports product mechanics. Public reviews support reported experiences, not universal outcomes. Adaptations and retention effects below are recommendations, not demonstrated results for Open Hop. Feature gaps are candidates to compare with the local code audit, not a claim that every competitor mechanic is entirely absent.

## Executive finding

Open Hop's opportunity is to make sources, discussion, and completed work stay together on a shared spatial desk. Competitors repeatedly make one transition unusually easy: source to cited answer, highlight to reusable card, messy board to a decision, or private work to a useful deliverable. Adopt those transitions on the existing Pad. Do not turn the product into ten parallel applications.

Seven direct competitors compete for parts of that job; three indirect leaders provide reusable product patterns. Polar and Linen are covered separately in `polar-linen-verified.md`.

## Direct competitors

### 1. NotebookLM / Gemini Notebook — grounded research

Current official Google help pages use **Gemini Notebook**, including links under `support.google.com/gemininotebook`. This supports the present name; this research does not establish the rename date.

Valuable mechanics:

1. Selecting a citation navigates to the quoted passage; hovering reveals its text.
2. Source checkboxes let the user choose the material used for a response.
3. Saving a response preserves tables and clickable citations in a note.
4. Chat history remains private to the participant even within a shared notebook.

These mechanics are documented together in [Google's chat guide](https://support.google.com/gemininotebook/answer/16179559?hl=en-CU). The [notebook guide](https://support.google.com/gemininotebook/answer/16206563?hl=en-IN) also documents source-based Studio artifacts, including flashcards, quizzes, reports, slide decks, audio and video overviews.

**UX/UI implication:** source scope and provenance are visible controls, not information buried in a chat transcript. **Open Hop adaptation:** show selected card IDs before an AI run, and make an answer citation reopen the source pane at its passage or timestamp. Private scratch chat should become shared evidence only through an explicit pin action. **User benefit:** less repeated context and faster checking of claims.

**Review evidence:** [a public user discussion](https://www.reddit.com/r/notebooklm/comments/1umbngr/whats_your_favorite_notebooklm_update_so_far_and/) praises source discovery from an empty notebook, while replies criticize inconsistent audio lengths. [An earlier audio discussion](https://www.reddit.com/r/notebooklm/comments/1fo1ulp/audio_overview_any_customization_yet/) contains several enthusiastic reactions but requests stronger direction over the generated discussion. Treat this as qualitative evidence for reducing import friction and retaining control, not proof that audio generation should be Open Hop's first investment.

### 2. Perplexity Spaces / Projects — persistent research context

The official Spaces help URL currently redirects to **What are Projects?** No rename date is established here. The [official guide](https://www.perplexity.ai/help-center/en/articles/10352961-what-are-projects) describes persistent workspaces containing searches, Computer tasks, files, instructions, and connected tools. A session can be converted into a Project with context carried forward.

Valuable mechanics:

1. Persistent instructions and files carry context across sessions.
2. Related research and execution tasks occupy one reusable hub.
3. An existing session can become a Project, reducing setup duplication.
4. Named, visually identifiable projects make returning to work easier.

**UX/UI implication:** the ongoing project is the navigational unit, rather than an undifferentiated history list. **Open Hop adaptation:** an editable desk brief with goal, source scope and expected output; offer “Make this a Pad” from a productive thread. **User benefit:** users resume work with its intent intact.

**Review evidence:** [a recurring-workflows discussion](https://www.reddit.com/r/perplexity_ai/comments/1h5kfax) describes Spaces used for client proposals, technical processes and study flashcards; comments also report instruction and retrieval problems. [A separate discussion](https://www.reddit.com/r/perplexity_ai/comments/1llspy6) includes multiple users praising topic organization, saved prompts and pinned work references. [A more recent complaint](https://www.reddit.com/r/perplexity_ai/comments/1tcxbeq/organizing_spaces/) reports difficulty organizing twenty Spaces. Adopt reusable context, then provide find, rename and sort before collection size becomes a burden.

### 3. Heptabase — reading becomes spatial knowledge

Valuable mechanics:

1. PDF text highlights become Highlight Cards in the card library. [PDF guide](https://wiki.heptabase.com/pdf-annotation)
2. Sections organize related cards into meaningful spatial regions.
3. Nested whiteboards provide a path from overview to detail.
4. Tidy Up, Card Space-out and fit-to-content reduce manual arrangement work. [Version-one overview](https://wiki.heptabase.com/version-one)
5. Cards, sections and whiteboards can be explicitly selected as AI context. [AI guide](https://wiki.heptabase.com/work-with-ai)

**UX/UI implication:** evidence extraction and arrangement are one workflow. **Open Hop adaptation:** “Pin selection” makes a note with the original source anchor; a section can collect the evidence and become a scoped AI context set. Add optional tidy tools without removing free dragging. **User benefit:** research stops becoming a pile of disconnected copies.

**Review evidence:** [a nine-month user review and replies](https://www.reddit.com/r/PKMS/comments/1cdqsu6/heptabase_review_9_months_in/) praise spatial organization and the combination of PDF annotations, embedded highlights and reference traceability. This supports testing highlight-to-card capture. It does not establish that every user wants a more complex knowledge database.

### 4. Miro — facilitated decisions and async context

Valuable mechanics:

1. Talktrack records a walkthrough and places it alongside the board's work. [Talktrack guide](https://help.miro.com/hc/en-us/articles/35405180333202-Talktrack)
2. Private mode hides other participants' sticky-note content until reveal.
3. Private-mode controls can keep author identities anonymous after reveal. [Private-mode guide](https://help.miro.com/hc/en-us/articles/9794413310482-Private-mode)
4. Timer, voting and reactions are grouped in facilitation tools. [Toolbar guide](https://help.miro.com/hc/en-us/articles/360017730553-Toolbars)

**UX/UI implication:** activities guide a team toward a result instead of leaving an empty canvas as the only structure. **Open Hop adaptation:** one timed “think privately → reveal → vote → assign” activity attached to a Pad section, plus a short recorded catch-up anchored to the discussed cards. **User benefit:** quieter collaborators contribute before seeing others' answers; absent friends can catch up.

**Review evidence:** visible [G2 reviews](https://www.g2.com/products/miro/reviews) praise real-time board collaboration, low initial friction, templates and bringing planning context together. The same page contains complaints about resource use, large-board organization and AI requiring several passes. Those are stronger adoption signals than an isolated time-saving claim. Do not repeat the earlier draft's specific “five hours saved” claim: it was not verified in this pass.

### 5. FigJam — lightweight participation

Valuable mechanics:

1. Cursor chat communicates temporary text at the participant's location.
2. Stamps remain attached to work, while emotes are temporary reactions.
3. Voting keeps choices hidden until the round ends.
4. Sections organize activities and can link people to a specific board region.
5. A shared timer supplies a common activity boundary.

Official sources: [file exploration](https://help.figma.com/hc/en-us/articles/15300412458647-Explore-FigJam-files), [stamps and emotes](https://help.figma.com/hc/en-us/articles/1500004290981-Stamps-emotes-and-high-fives), [meeting tools](https://help.figma.com/hc/en-us/articles/8538436879767-Run-meetings-in-FigJam).

**Correction:** the earlier draft described stamps as fading and cursor chat as `C`. The current guides distinguish permanent stamps from temporary emotes and use `/` for cursor chat.

**Open Hop adaptation:** temporary reactions and short cursor messages belong to presence; durable feedback belongs to the existing anchored thread. A voting result should produce a pinned decision with an owner. **User benefit:** participation can be quick without making important decisions disappear.

**Review evidence:** [G2 reviews](https://www.g2.com/products/fig-jam/reviews) praise ease of adoption by non-designers, smooth collaboration, comments, templates and mapping flows. Reviews also ask for better discovery of older content and less clutter on large boards. The recommendation is to combine playful participation with search and a clear outline, not add decorative motion everywhere.

### 6. Milanote — collection becomes a deliverable

Valuable mechanics:

1. A browser clipper saves text, images, links and video to a chosen board. [Clipper guide](https://help.milanote.com/en/articles/1015930-milanote-web-clipper-for-chrome)
2. Boards contain further boards, allowing an overview to lead into detailed work. The [home-board guide](https://help.milanote.com/en/articles/9860047-what-is-the-home-board) documents creating a board, moving content into it and opening it.
3. Export supports PDF, PNG, Word, Markdown and plain text.
4. A board's image/file assets can be bundled into ZIP. [Export guide](https://help.milanote.com/en/articles/111395-exporting-your-work)

**UX/UI implication:** users can collect into the correct context and take their work out again. **Open Hop adaptation:** capture directly into the chosen Pad or section, then export a readable evidence brief and source manifest. **User benefit:** the shared desk produces something usable in class or outside the app.

**Review evidence:** [Capterra reviews](https://www.capterra.com/p/165790/Milanote/reviews/) include Travis S.'s praise for nested boards and clipping to a specific board, Katie R.'s praise for drag-and-drop organization, and Michelle S.'s praise for downloadable deliverables. Other reviews mention free-tier limits and mobile friction. Some reviews on this page disclose incentives; the Travis and Katie reviews shown disclose no incentive. No claim is made that these examples form a representative survey.

### 7. Obsidian Canvas — portable, connected notes

Valuable mechanics:

1. Notes, attachments and web pages can be arranged in one spatial surface.
2. Connections and groups express relationships and clusters.
3. Canvases use the open `.canvas` / JSON Canvas format. [Canvas documentation](https://obsidian.md/help/Plugins/Canvas)
4. The open format supports edge labels and typed nodes. [JSON Canvas specification](https://jsoncanvas.org/spec/1.0/)

**UX/UI implication:** spatial content has durable objects and a portable representation. **Open Hop adaptation:** labelled wires such as “supports,” “contradicts” and “next”; export interoperable nodes and edges where possible, plus an Open Hop manifest for unsupported pane metadata. **User benefit:** meaning survives beyond a screenshot and the user can move their work.

**Review evidence:** [one user discussion](https://www.reddit.com/r/ObsidianMD/comments/1jis39z) celebrates quickly capturing connected story ideas and turning nodes into notes; [another](https://www.reddit.com/r/ObsidianMD/comments/1dovjjl) praises spatial information density while also raising performance and integration complaints. These are qualitative signals for connected capture and responsive navigation. This report does not assert the absence of multiplayer across all community plugins or future releases.

## Indirect industry leaders

### Linear — accountable work without administrative clutter

Three transferable mechanics are assigned issues with clear status, repeating cycles, and filtered views of the same underlying work. These are documented in [Linear's conceptual model](https://linear.app/docs/conceptual-model). [Projects](https://linear.app/docs/projects) also keep supporting documents and resource links attached to the work.

**Adaptation:** task cards need an owner, state, evidence and completion criterion; a recurring Desk Sprint can reopen its unfinished work. Offer a filtered “My work” view over the same Pad objects. **Benefit:** discussion can turn into commitments without a second task database. This is a design recommendation, not a request to copy Linear's entire enterprise planning hierarchy.

### Figma Design — safe collaboration and review

Three transferable mechanics are branches for isolated alternatives, review/merge back to the original, and recorded branch/merge activity in version history. [Branching guide](https://help.figma.com/hc/en-us/articles/360063144053-Guide-to-branching). Location-based comments and a comment sidebar connect feedback to the object under discussion. [Comments guide](https://help.figma.com/hc/en-us/articles/360039825314-Guide-to-comments-in-Figma).

**Adaptation:** let a group fork a Pad snapshot before a major rearrangement and compare it before replacing the shared layout. Preserve anchored discussion and revision identity. **Benefit:** experimentation becomes reversible. Start with snapshots and forks; a full multi-branch merge engine is a separate complexity decision.

### Notion — one object, several useful views, easy reuse

Three transferable mechanics are multiple views over one database, records opening into full pages, and public pages that visitors may duplicate as templates. [Views](https://www.notion.com/help/views-filters-and-sorts), [database pages](https://www.notion.com/help/create-a-database), [publishing and duplication](https://www.notion.com/help/public-pages-and-web-publishing).

**Adaptation:** the Pad, outline and task list should point to the same IDs; publish an intentional snapshot with “Use this Pad” to create an independent copy. **Benefit:** organization and sharing do not require recreating content. Publishing, link sharing and template duplication need distinct controls, as Notion's own guide distinguishes them.

## Categorized features to adopt

| Category | Competitor sources | Adaptation strategy | User benefit |
| --- | --- | --- | --- |
| Onboarding and capture | Milanote clipper; Notebook/Gemini source import | First useful source → selected excerpt → connected note, using the user's real material | Immediate evidence of value |
| Research context | Perplexity Projects; Heptabase AI context | Visible desk brief and explicitly selected sources per run | Less repetition, clearer scope |
| Grounded answers | Gemini Notebook citations; Heptabase highlights | Passage/timestamp anchor carried from capture to generated claim | Faster verification |
| Canvas organization | Heptabase sections; Obsidian groups and labels; Notion views | Sections, labelled wires, outline and task views over canonical objects | Readable maps as work grows |
| Live collaboration | FigJam cursor chat, emotes and timer | Quiet, ephemeral presence with optional activity timer | Low effort participation |
| Decision making | FigJam voting; Miro private mode | Hidden contribution then reveal, vote and pin the decision | Broader participation and a clear outcome |
| Async handoff | Miro Talktrack; Figma comments | Short card-anchored walkthrough and resolvable discussion | Catch-up without another meeting |
| Output and distribution | Milanote export; Notion duplication | Evidence brief plus shareable snapshot and fork | Useful hand-in artifact and reuse |
| Execution and return | Linear owners, cycles and views | Task owner/state/evidence plus recurring Desk Sprint | Work resumes with next steps intact |
| Safe iteration | Figma branches and history | Named snapshots, forks and restore | Freedom to try alternatives |

## Review coverage and confidence

This pass inspected current official docs plus visible first-person reviews/discussions on **G2, Capterra and Reddit**. It found relevant qualitative evidence across all seven direct products, with stronger repeated signals for spatial organization, collaboration and capture than for any single exotic AI feature. Search-selected reviews are not a random sample; historical Reddit complaints do not establish current defects. G2 summaries were not substituted for the visible individual reviews. Trustpilot, App Store and Google Play reviews were not independently sampled in this pass, and no sentiment percentages, causal ROI, market-share ranking or statistically established “killer feature” is claimed.

Highest-confidence direction: make the source-to-evidence-to-decision path easy, keep large boards navigable, and make the resulting work exportable. Measure onboarding completion, verified outputs, successful group sessions and return use before expanding the feature inventory.
