# Open Hop design system

Open Hop is a shared study desk: bring a source, pin it to a map, and work through it with a friend. The interface should feel like a capable tool with a playful touch. The wired cards and the warm canvas carry the character; the controls stay out of the way.

Every colour, font size, spacing value and corner radius in the app comes from the tokens below, defined once in `src/styles/tokens.css`. A value that is not a token is a bug. Components read tokens, never raw values, so the light and dark themes are the same rules with different token values.

## 1. Identity

- **Name and signature:** "Open Hop" with "by Robotic Discipline" under it. Never shortened in the header.
- **Colours:** red and black on a warm cream canvas in light mode; red on obsidian in dark mode. Dark mode has no brown or amber (from `docs/PRODUCT_VISION.md`).
- **Shape:** the Pad's draggable cards, visible wires and small edge labels (watch, build, inspo) are the product's look. Keep them.

## 2. Colour

One filled accent (red). Cobalt is for focus rings and info outlines only, never a second filled accent. Green and amber/violet are status colours, used as soft fills with ink text.

| Token | Role | Light | Dark |
| --- | --- | --- | --- |
| `--color-bg` | page canvas | `#F5EFE2` | `#111116` |
| `--color-surface` | cards, panels, inputs | `#FFFDF9` | `#1B1D26` |
| `--color-surface-2` | inset areas, selected rows | `#EBE3D2` | `#242736` |
| `--color-ink` | primary text, black buttons | `#141210` | `#F3F4F8` |
| `--color-ink-2` | secondary text | `#3F3932` | `#CDD2E2` |
| `--color-muted` | captions, meta (≥ 4.5:1 on bg and surface) | `#696055` | `#9097B2` |
| `--color-line` | hairlines | `rgba(20,18,16,.14)` | `rgba(148,163,204,.18)` |
| `--color-line-med` | control borders | `rgba(20,18,16,.28)` | `rgba(148,163,204,.32)` |
| `--color-line-strong` | strong outlines | `#141210` | `rgba(205,210,226,.6)` |
| `--color-accent` | brand red: fills, large text, rings | `#E03C31` | `#F43F5E` |
| `--color-accent-strong` | red buttons with light text (≥ 4.5:1) | `#C82E23` | `#E11D48` |
| `--color-accent-hover` | red button hover | `#A72219` | `#BE123C` |
| `--color-on-accent` | text on red or ink fills | `#FFFDF9` | `#FBFAF7` |
| `--color-focus` | focus ring, info outline | `#2563EB` | `#38BDF8` |
| `--color-on-focus` | text on a focus-coloured fill | `#FFFDF9` | `#0B0D14` |
| `--color-cobalt-soft` | info soft fill | `#E6EFFD` | `rgba(56,189,248,.16)` |
| `--color-sage` / `-soft` / `-ink` | success | `#1C7C54` / `#E2F5EB` / `#114C33` | `#34D399` / `rgba(52,211,153,.16)` / `#6EE7B7` |
| `--color-amber` / `-soft` / `-ink` | sample, warning | `#A84D06` / `#FEF3C7` / `#5C2800` | `#A855F7` / `rgba(168,85,247,.18)` / `#E9D5FF` |
| `--color-error` | form errors | `#B3261E` | `#FF8A80` |
| `--color-media-black` | letterbox behind video | `#141210` | `#141210` |
| `--color-shadow` / `--color-highlight` | shadow and bevel tints (used through `--shadow-*` and colour-mix) | `#000000` / `#FFFFFF` | same |
| `--color-terminal` | terminal text on `--color-media-black` | `#6EE7B7` | same |
| `--color-lamp-glow` | Lamp Bunny Mini 2700K glow (the hardware effect only) | `#FFCE66` | same |
| `--color-overlay` | dialog backdrop | `rgba(20,18,16,.42)` | `rgba(0,0,0,.6)` |

Contrast floor: body text 4.5:1, large text (≥ 24px, or ≥ 18.66px bold) and control edges 3:1, in both themes.

## 3. Type

DM Sans for everything. DM Mono only for code, URLs and machine ids. Brygada 1918 only inside the wordmark. Sizes are rem so they grow with the visitor's text setting.

| Token | Size | Use |
| --- | --- | --- |
| `--fs-xs` | 0.75rem (12px) | the smallest text anywhere: tags, captions, meta |
| `--fs-sm` | 0.8125rem (13px) | buttons, tabs, menu items |
| `--fs-base` | 0.875rem (14px) | dense UI text, inputs |
| `--fs-md` | 1rem (16px) | body copy |
| `--fs-lg` | 1.2rem (19.2px) | card and panel titles |
| `--fs-xl` | 1.4375rem (23px) | section headings (h2) |
| `--fs-2xl` | 1.725rem (27.6px) | screen titles (h1 in app screens) |
| `--fs-3xl` | 2.4875rem (39.8px) | page heroes |
| `--fs-display` | clamp(2.15rem, 5vw, 3.9rem) | About hero only |

Each heading step is at least 1.2× the one below it. Headings are DM Sans 700, `letter-spacing: -0.01em`, roman (no italic words), `text-wrap: balance`. Labels are sentence case, never tracked capitals.

## 4. Space, radius, size

**Spacing** (padding, margin, gap): `--space-1` 2px · `--space-2` 4px · `--space-3` 6px · `--space-4` 8px · `--space-5` 12px · `--space-6` 16px · `--space-7` 24px · `--space-8` 32px · `--space-9` 48px · `--space-10` 64px. Page content starts below the fixed header at `--space-header` (5.5rem).

**Radius:** `--radius-xs` 6px (tags, icon buttons) · `--radius-sm` 10px (inputs, menu items, tabs) · `--radius-md` 14px (inset cards) · `--radius-card` 18px (cards, panels, dialogs) · `--radius-lg` 24px (hero and call-to-action cards) · `--radius-pill` 999px (pill buttons and chips) · `--radius-round` 50% (avatars, dots).

**Control heights:** `--control-sm` 32px · `--control-md` 40px · `--control-lg` 44px. On touch screens (`pointer: coarse`) every control is at least `--tap` (44px).

## 5. Components

Every component of one kind looks alike. Variants change colour, not shape.

- **Buttons** (`.btn`): pill, DM Sans 600 at `--fs-sm`, height `--control-md` (`.btn-sm` `--control-sm`, `.btn-lg` `--control-lg`). Kinds: primary (red fill), ink (black fill, for selected states), default (surface with `--color-line-med` border), quiet (no border). One primary button per screen.
- **States, for every button and chip:** hover darkens the border or fill one step; pressed moves down 1px; disabled is 50% opacity with `not-allowed`; busy keeps the width, shows a verb ("Saving…") and sets `aria-busy`; focus shows a 2px `--color-focus` ring offset 2px, instantly.
- **Inputs** (`.field-input`, `.field-select`, `.field-textarea`): `--control-md` tall (compact `--control-sm`), `--radius-sm`, `--fs-base`, border `--color-muted` (3:1). Invalid: `--color-error` border, the message directly under the field, linked with `aria-describedby`, `aria-invalid="true"` once the visitor has interacted.
- **Cards:** `--radius-card`, surface fill, `--color-line-med` border. Inset cards `--radius-md`. Hero and call-to-action cards `--radius-lg`. Never a card inside a card.
- **Tabs:** `--radius-sm`, `--fs-sm` 600; the selected tab is ink-filled. Arrow keys move between tabs.
- **Dialogs:** native `<dialog>` opened with `showModal()`: focus moves in, the page behind is inert, Escape closes, focus returns to the trigger. `--radius-card`, max width 560px (profile) or the workstation size.
- **Menus:** surface card with `--shadow-3`, rows at `--control-md`, Escape and outside click close them.
- **Status badges:** `--radius-xs`, `--fs-xs` 600, soft fill with ink text: Live (sage), Sample (amber), External (cobalt), Unavailable (surface-2).

## 6. States every screen has

Loading (a calm "Connecting…" card, never a fake empty screen), empty (one sentence and the next action), error (what happened and a Retry), plus per-action busy, success and failure messages. Failures never clear what the visitor typed.

## 7. Motion

Durations `--dur-fast` 140ms and `--dur-base` 220ms, easing `--ease-out`. Dialogs and menus fade and rise 4px in; tab panels fade in. Animate only `transform` and `opacity`. With `prefers-reduced-motion: reduce`, nothing moves: parallax, smooth scrolling and spinners stop.

## 8. Layout and mobile

Desktop header: wordmark, tabs, actions. At 780px and below the tabs move into a menu drawer opened from a Menu button, and the header is one row. App chrome, menus and dialogs never spill sideways at 320px, at 200% text size, or while open. The phone Pad (stage width ≤ 820px) always keeps horizontal side-scroll; layout cleanup leaves that axis. Fixed elements size against the viewport with `100%` of a fixed container or `dvw`, never against their trigger.

## 9. Content

Each screen says what it is in one line and offers one main action. The home line: **"Open Hop is a shared study desk: bring a source, pin it to a map, and work through it with a friend."** Sample people, prices and content are labelled as examples; nothing pretends to be live when it is not.

The named judge is **Jev by TypeSafe**. Never Grok, Groq, or Jeff.
<!-- 2026-12-04: "No, I didn't say Grok, Jeff. I said Jev By typesafe." -->

## Surfaces

- **Carousel, poster, and marketing surfaces ship with designed images in the same pass as the layout.**
  Why: the images are the piece.
  <!-- 2026-12-05: "Bro, you gotta make the images You know what I'm saying you supposed to design everything" -->

- **Visual upgrades keep Open Hop’s Pad, Hangout, and boards and intensify them.**
  Why: the first carousel landed because it was still this product, louder, then applied to FaceTime and collab.
  <!-- 2026-12-05: "still keep it like how it is, but just imagine it got upgraded by a super genius designer editor… director's cut" -->

## Spacing & layout

- **The phone Pad always keeps horizontal side-scroll.**
  Why: sideway scroll is cooler on the phone Pad. Fix redundancies without replacing that axis.
  <!-- 2026-11-26: "i still wsanted sideway scroll its cooler just fix redundincies" / "i need the layut tto still allow side scroll just on. mobile" -->

## Interaction

- **Every `.pad-card` drags across the visible empty paper, including the pan margin (`PAN_MARGIN_X` 1920, `PAN_MARGIN_Y` 1440). `clampCardPos` never stops a board at the content cluster.**
  Why: the empty field you can see is usable paper.
  <!-- 2026-12-04: "if I'm seeing all of that space, I want to be able to pull those out through that space" -->

- **Every Pad board has a `.pad-card__resize` handle. Width and height persist through `updateThread`, clamped by `clampCardSize` (min 240×188, max 2400×1600).**
  Why: stretching a board bigger or smaller is part of using the paper.
  <!-- 2026-12-04: "make them bigger or make them smaller" / "stretch them bigger or stretch them smaller" -->

- **Prompt Engineer families are sibling `.pad-card--prompt-family` boards on `.pad-world`. Stretch spreads them over the VIDEO/FOOD cluster (`spreadFamilyWorld` + `paperViewOf`). Shrink gathers them around the seed (`gatherFamilyWorld`). The seed stays `CARD_W`×`CARD_H` (318×266) with class `pad-card--prompt-seed`. Never draw family chips, SVG nodes, or a `.prompt-stage` inside the seed card.**
  Why: boards on the paper pull. A diagram inside a card is a picture.
  <!-- 2026-12-04: "there's no boards inside of it, nothing you could pull" / "the map grows over" / "It's literally just a picture" -->

- **The Pad search engine bar stays as it is unless the user names it.** Mixed, keyless search is already the product. Do not restyle, replace, or retarget that bar while working on the Pad or Prompt Engineer.
  Why: search is a different surface from Pad boards.
  <!-- standing: do not change the search engine bar -->

## Copy

- **The judge is Jev by TypeSafe.**
  Why: that is the name.
  <!-- 2026-12-04: "I said Jev By typesafe" -->
