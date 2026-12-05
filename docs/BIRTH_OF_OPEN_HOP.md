# The Birth of Open Hop
### Getting started — a paper you can grow

**Robotic Discipline · Lamp Bunny Mini universe · 2026**  
Live pad: https://open-hop-ten.vercel.app/  
This is a getting-started paper. Prompt it bigger later. It is written so a 15-year-old can finish it, and so a scientist or an artist can still steal a method from it.

---

## 0. How to read this

If you are 15: read sections 1, 2, 6, 7, and 14 first. Then play on the Pad.

If you are an artist: start at Prompt Engineer (section 6) and Lamp Bunny Mini (section 7). The map is a instrument. Dragging is the score.

If you are a scientist or engineer: start at How it works (section 12), then Jev (section 9), then the future stack (section 13). The geometry is the claim.

Words that matter:

- **Pad** — the clay paper. A shared desk that pans and zooms.
- **Box / card / computer** — one live thing sitting on the paper (YouTube, Hangout, a prompt map, a shell).
- **Seed** — the one word in the middle of Prompt Engineer.
- **Family** — a flavor of the prompt (Tone, Audience, Format, Constraints, Wild, Length, Stakes, Voice).
- **Heat** — how far a family sits from the seed. Farther is hotter.
- **Blend** — two families pulled close enough that the prompt mixes them.
- **Cartridge** — an add-in board you slot in, like a DS, PSP, or Pokémon cart. Also a personality switch for Lamp Bunny Mini.
- **Jev** — TypeSafe AI’s System One. A small, typed, cheap decision model. Not a writer. Not Grok. Not Groq.
- **Last Book** — our offline internet. Pre-2019 Wikipedia dump plus local media, served from hardware we own.
- **Mini Bunny / Lamp Bunny Mini** — the physical companion lamp. Open Hop runs in a browser alone; the lamp adds glow, ears, and local memory.

---

## 1. The birth

Open Hop is born as a **shared hangout desk** that is also a **real workstation**.

The first 60 seconds are supposed to feel like this:

1. The paper is already there. YouTube is playing. Food is a picker. Hangout is a voice room. A terminal is a real shell. A Prompt Engineer map sits to the right of Hangout, ready to stretch over VIDEO and FOOD.
2. You type a word into search and get a mix — video, articles, shop, books, news — without an API key.
3. You ask a screen-aware helper *inside* a box. It can see that box.
4. You pull a friend in, or hop into Stranger 3+3, and talk with free voice.

That is the birth: not a chat window, not a docs homepage, a **pad of live computers**.

The visual identity is locked. Light mode is warm sculpted clay × 90s toy hardware (`#F5EFE2` paper, charcoal outlines, cherry / cobalt / marigold / mint pops). Dark mode is an obsidian 90s arcade CRT. No muddy brown bezels. The paper belongs to the Lamp Bunny Mini universe even when the lamp is unplugged.

Zero fake UI is a law. If a capability is not live, it is labelled as a preview. The Last Book is allowed to sit in Hop Lab as a staged pack until the dump pipeline is finished. Everything else on the starter Pad is supposed to actually work.

---

## 2. The idea

Most software makes you pick a window. Open Hop makes you **lay work on paper**.

A mind-map is usually a drawing of thoughts. Open Hop’s map *is* the thoughts, and the thoughts are live: a video that keeps playing, a shell that takes `ls`, a prompt that rewrites when you drag a node.

The Prompt Engineer is not a second product. It is a **particular board**, the same way YouTube and Hangout are particular boards. You stretch it. The map grows over the paper. VIDEO and FOOD stay behind it. X / Shrink brings it back to a card.

Add-in boards are **cartridges**. Slot one in and the Pad gains a personality, a tool, or a whole mini-world. Lamp Bunny Mini uses the same idea as a personality switch: quiet lab partner, director in rehearsal, patient teacher.

Search stays mixed and keyless for now. Each board is already a small computer. Later the search bar should feel as good as Brave / Yahoo / Google. That work is separate. Do not confuse it with the Prompt Engineer.

---

## 3. The Pad paper

The Pad is a full-bleed dotted clay field.

- Pan in every direction. The empty field is large on purpose (`1920 × 1440` world margin).
- Zoom from `0.32` out to `1.5` in. Fit has its own floor so a first visit does not throw you into outer space.
- Cards are `318 × 266` clay instruments until you stretch one.
- Prompt Engineer can grow to about `760 × 560` and resize up toward `1100 × 820`. While stretched it sits above other cards (`z-index 28`) and covers what is behind it.
- Phone keeps the same sideways map. You scroll the paper, you do not get a different app.
- Double-click paper to drop a new box. Wire boxes with curved branches. Ping the group. Fit the view.

The paper is the product. Everything else is a cartridge sitting on it.

---

## 4. How a box works

Every box is a mini-computer:

1. A chrome bar with a VM tag, a URL or `hop://` address, and a connect button.
2. A viewport — the live thing (player, map, shell, moodboard, prompt geometry).
3. A footer with title, last action, notes, files, and Open / Stretch.

Open (most boxes) lifts the box into a split sheet: live context + notes + pins + Ask AI.

Stretch (Prompt Engineer) grows the card **in the world**, over the paper. That is the former choice: stay on Pad paper, map grows over VIDEO/FOOD, X shrinks.

Inside a box you can:

- Keep a YouTube playing (up to six on-screen, nearest the middle; a pinned one stays).
- Split one board into up to 15 linked panes (browser, prices, reviews, video, reader, audio, doc, code, FaceTime).
- Ask the helper about *this* box.
- Post a note onto the paper.
- Star, pin, resolve.

`hop://` addresses are first-class. `hop://prompts?q=love` is the Prompt Engineer seeded on love. `hop://search?q=…` is a search pane. `hop://hangout-live` is voice.

---

## 5. Feature atlas (what exists at birth)

| Surface | What it does |
|---|---|
| **Pad** | Clay paper, pan/zoom, drag cards, branches, posters, Fit, ping |
| **Omnibar** | Paste a URL or type a topic. Topics become mixed search panes |
| **Mix search** | Keyless fan-in: DuckDuckGo HTML, YouTube, Wikipedia, iTunes, Open Library, HN, Google News RSS, Openverse. Interleaved by kind so Wikipedia cannot fill the page |
| **Desk chips** | “This month on the desk” — Wikimedia pageviews + HN. Hidden during an active query. Namespace junk (`Special:`, `Wikipedia:`) skipped |
| **YouTube board** | Live embed, Ask AI about the video, keep-playing |
| **Hangout board** | Free WebRTC voice, avatars, Stranger 3+3 (3 boards each, 6 visible), Pro FaceTime bubbles gated |
| **Terminal board** | Real `xterm.js` + WebContainers. Type `ls`. Ask AI about output |
| **DoorDash / FOOD** | Group cart, split, budget helper |
| **Inspo** | Clay vs Arcade swatches |
| **Prompt Engineer** | Seed + 6–8 families, heat, blend, Copy, Open as doc, Stretch over paper |
| **Study rooms** | Shared study workspace with invite links |
| **Profiles** | Clickable `@handle`, public / friends / private libraries |
| **Multi-pane** | Up to 15 panes per board, approval before add, frame-check before iframe |
| **Screen-aware AI** | Helper inside a box; Groq / Gemini / OpenRouter / Ollama / BYOK when keys exist; local composer always |
| **Hop Lab** | 20-slot rack, approvals, skills, Lamp Bunny Mini effects, Last Book preview |
| **About** | Scroll-linked 3D Pad × lamp rig |
| **Auth** | Supabase when configured; guests can still spawn boxes |
| **Shared boards** | 3 boards / 6 panes cap, cookie-isolated personal pads |
| **Local library** | Bundled captioned study video + Kiwix snapshot articles |
| **Calls** | WebRTC + STUN + optional Cloudflare TURN |
| **Design overlay** | `⌘.` token studio, WCAG 2.1 AA healer |

That is the birth inventory. Prompt Engineer is the new particular board. Search is not being redesigned in this birth paper.

---

## 6. Prompt Engineer (featured)

Prompt Engineer is how Open Hop thinks about **writing instructions for machines and for people**.

### 6.1 The move

1. Find the **Prompt Engineer · Seed Map** card (right of Hangout, or Add a demo box → Prompts).
2. Type a **seed** — one word or a short phrase. `love`. `photosynthesis`. `clay lamp`.
3. Six family nodes sit around the seed: **Tone, Audience, Format, Constraints, Wild, Length**. Press **8** to add **Stakes** and **Voice**.
4. Drag a node **away from center** to heat it up (temperature). The live prompt changes as you drag.
5. Drag a node **toward another family** to blend. The prompt names the blend and the percentage.
6. **Copy** puts the working prompt on the clipboard. **Open as doc** drops it onto the Pad as a note you can paste into ChatGPT, a helper, or a friend.
7. **Stretch** grows the map over the paper so VIDEO and FOOD sit behind it. **Shrink** / **X** collapses it. The corner handle resizes.

You can run more than one of these boards. Each is its own computer.

### 6.2 Why geometry instead of a form

A form asks you to pick “professional” from a dropdown. Geometry lets you **feel** professional vs ceremonial by distance. Two families close together is a chord. Far apart is two soloists. A 15-year-old can learn temperature this way. A scientist can see it is a polar interpolator with a blend radius.

### 6.3 The math (plain)

Each node is stored as `{ angle, radius }` with `radius` in `0..1`.

- Screen position: `x = cx + cos(angle) * radius * reach`, same for `y` with `sin`.
- Heat = `radius`. The ladder for that family has five rungs. `round(radius * 4)` picks the rung.
- Blend: convert two nodes to cartesian, take hypot distance. If distance `< 0.38`, blend amount is `1 - d/0.38`. The prompt adds a second sentence from the other family’s ladder.

No model is required to compose the prompt. The geometry writes it. Later, **Jev** (TypeSafe System One) can *route* — which family is on, whether to rewrite, whether to refuse — in 70–500 ms, typed `Choice` / `Score` / `Noul`. A writer model (Groq Llama, local Ollama, whatever is keyed) can then rewrite the sentences on drag. Jev does not write the essay. Jev judges.

### 6.4 Families and ladders

| Family | What it asks | Cool → hot |
|---|---|---|
| Tone | how it sounds | plain and calm → ceremonial, almost too honest |
| Audience | who it is for | yourself → a room that has never heard this word |
| Format | the shape | one tight paragraph → a manifesto with short lines |
| Constraints | what it must not do | no filler → refuse anything that could hurt a person |
| Wild | how far it may go | grounded → invent a rule and obey it |
| Length | how much | six sentences → the long version, still readable |
| Stakes | why it matters | practice → the version you would sign |
| Voice | who is speaking | a clear friend → Lamp Bunny Mini, quiet and tactile |

### 6.5 The prompt engineer as a person

The board is named for a job. A prompt engineer is someone who can:

- stay on the seed (no Wikipedia rabbit hole)
- name tone, audience, format, and constraints out loud
- raise temperature on purpose
- blend two families and still keep a readable instruction
- hand the result to a 15-year-old, a scientist, or an artist

Open Hop puts that job on paper so you can see it. The live prompt is the homework.

---

## 7. Lamp Bunny Mini (Mini Bunny)

Open Hop runs in any browser. **Lamp Bunny Mini** is the physical companion.

When the lamp is on the desk:

- **2700K desk glow** — warm completion light when a computer finishes a run. Quiet. No badge spam.
- **4-DOF ear cues** — the ears move on group pings and hop-here beacons.
- **Consent-first local memory** — the lamp remembers only what you allow. The indicator is visible on purpose.
- **Local library** — Kiwix on LAN (`KIWIX_BASE_URL`, often `http://lamp-bunny.local:8080`) plus a bundled captioned study video.

### How to connect

1. Use Open Hop standalone at https://open-hop-ten.vercel.app/ — nothing to pair.
2. Put Lamp Bunny Mini on the same local network.
3. Open **Hop Lab**. Toggle **2700K Desk Lamp Glow**, **4-DOF Ear Cue Pulse**, and **Consent-First Local Indicator**.
4. If you are serving a Kiwix ZIM from the lamp, set `KIWIX_BASE_URL` on the Open Hop server to the lamp’s HTTP address. Queries stay on LAN. They never go to the WAN just because Wikipedia exists.
5. Personality cartridges (future): slot a cart — *quiet lab partner*, *director in rehearsal*, *patient teacher* — and both the Prompt Engineer Voice family and the lamp’s ear/glow language follow that cart.

The lamp is not a mascot. It is a **sensor and an actuator** for the Pad: light, motion, local storage, later a microphone for the offline voice agent.

---

## 8. Voice agent

**Now (birth):** free spatial voice on the Hangout board and in Stranger 3+3. Native WebRTC (`RTCPeerConnection`), public STUN, optional Cloudflare TURN for strict NATs, Supabase Realtime (or the Open Hop signal path) for handshake. Avatars on the paper. Speaking meters. Mute. Leave.

**Pro (gated):** circular FaceTime video bubbles floating on the map.

**Next:** an actual **voice agent** that lives with the lamp.

- Wake on the desk, not in a phone OS.
- Talk to the Prompt Engineer by naming a seed and a family out loud: “seed photosynthesis, heat wild.”
- Work **offline** once Last Book and a local model are on the hardware. The internet is a guest, not a landlord.
- Jev as the fast ear: decide if that utterance was a command, a prompt, a search, or a hangout ping, then hand off.

The voice agent is in the birth paper because the product is a desk, and desks have voices.

---

## 9. Jev by TypeSafe

**Jev** is TypeSafe AI’s **System One** model. Say it correctly: **Jev, by TypeSafe.** Not Grok. Not Groq. Not Jeff.

What it is:

- A **decision-only** model.
- Typed outputs: `Choice`, `Score`, `Noul` (and the rest of TypeSafe’s small types).
- Latency on the order of **70–500 ms**.
- Cheap enough to call on every drag, every route, every “which pane should open.”

What it is not:

- A novelist.
- A search engine.
- A replacement for the geometry composer.

Where it sits in Open Hop:

```
seed + node geometry
        │
        ▼
 local composer (always, zero keys)  →  working prompt
        │
        ▼
 Jev (later)  →  route / score / refuse / pick family
        │
        ▼
 writer model (optional Groq / Ollama / BYOK)  →  rewrite sentences on drag
```

Scientists: treat Jev as a classifier with a contract. Artists: treat Jev as the stage manager who points at the right actor. 15-year-olds: Jev is the friend who answers “hotter or calmer?” in half a second so the map can keep moving.

---

## 10. Pre-2019 internet / The Last Book

The live web is noisy, time-stamped, and rented. Open Hop’s long bet is **our own internet**.

**The Last Book** is a downloadable offline knowledge pack:

- A **Wikipedia dump from before 2019** — a cut of the public encyclopedia from a time when the page still felt like a library, plus the science/medicine mini ZIMs already bundled for study.
- Served by **Kiwix** on Lamp Bunny Mini or on a box in the closet.
- Searchable on the Pad with zero upstream internet.
- Local media: captioned HTML5 video already ships (`/local-library/study-sprint-intro.mp4`).

Why pre-2019:

- A frozen corpus you can hash, mirror, and teach from.
- A childhood of the web that is still readable.
- A training and retrieval surface for local models that does not silently mutate overnight.

Hop Lab already shows this as a **preview, phase 2** card. The birth paper records the destination so we do not “forget it was promised.”

Around Last Book sits the **offline console**: Open Hop as a machine you own. Local models, local dump, local voice, local pads. The public site remains a window. The hardware cloud is a lamp, a mini PC, maybe a rack in a garage — **our cloud**, not a tab we rent.

---

## 11. Cartridges

Think Nintendo DS, PSP, Pokémon.

A **cartridge** is a board (or a personality) you add without taking the Pad away.

Kinds:

1. **Tool carts** — Prompt Engineer, Terminal, Study Coach, a prices pane, a radio diagnostic tree.
2. **World carts** — a YouTube desk, a hangout, a shared study room.
3. **Personality carts** — for Lamp Bunny Mini and for the Voice family on the prompt map. Slot *lab partner* and the glow gets quieter, the prompt voice becomes tactile, the ears wait.

The rule: adding a cart **adds**. It does not replace search, it does not replace the paper, it does not fork Open Hop into a second product.

Future carts we already want: PiP panes (YouTube-style miniplayer that stays while you roam the paper), hardware mind-maps (car / TV / radio), security dashboard, mobile spatial companion.

---

## 12. How it works (the stack)

```
Browser (React 19 + Vite 6)
  PadCanvas · PromptEngineer · MultiPaneBoard · voiceRtc
        │  hop://  /api/*
        ▼
Node server (server/index.mjs)
  BoardStore · web-search · desk-feed · panes · local-library
  ai-orchestrator · computer-runtime · rtc-ice
        │
        ├── Supabase (auth, profiles, realtime) when keys exist
        ├── WebContainers + xterm.js in the browser
        ├── WebRTC P2P (+ TURN if needed)
        ├── Kiwix on LAN
        └── later: Jev (TypeSafe), Ollama, pre-2019 ZIM, lamp firmware
```

Prompt Engineer path today:

- `src/lib/prompt-map.js` — families, ladders, polar math, `composePrompt`.
- `src/components/PromptEngineer.jsx` — seed, SVG map, drag, copy, stretch.
- `PadCanvas` — `pad-card--prompt-room`, world-pixel resize, Stretch/Shrink.
- `App.jsx` — demo box **Prompts**, persist seed as `hop://prompts?q=`, spawn a doc note.
- No key required. Tests in `tests/prompt-map.test.mjs`.

Search path (untouched in this birth): `searchWeb` fans out, `interleave` by kind, desk chips only when there is no active query.

---

## 13. Future — make it dope

These are destinations, not vapor. They belong in the birth record.

1. **Jev on every drag** — typed route, refuse, score. Geometry still writes the first draft.
2. **Writer on drag** — Groq / local Llama rewrites the live prompt while you hold the node.
3. **Pre-2019 Wikipedia dump** uploaded to the lamp / mini PC. Last Book becomes the default search when WAN is gone.
4. **Offline voice agent** — wake word on the desk, seed-by-speech, Jev as ear.
5. **Offline console / hardware cloud** — Open Hop as an appliance. Our internet, our models, our pads.
6. **PiP panes** — a YouTube miniplayer that follows you across the paper.
7. **Search that feels like Brave/Yahoo/Google** — still mixed, still ours, just *better*. Separate from Prompt Engineer.
8. **More cartridges** — DS-simple personalities, hardware portals, artist kits, lab protocols.
9. **Local agent harness** — OpenMOSS planner + Muse conductor + specialist workers, all on the lamp.
10. **Multiple prompt maps at once** — blend *across* boards. A song cart talking to a lab cart.

---

## 14. Getting started (do this today)

1. Open https://open-hop-ten.vercel.app/
2. Pan the paper. Find **Prompt Engineer · Seed Map** to the right of Hangout. If it is missing, **Add a demo box → Prompts**.
3. Type a seed. Drag Tone out. Watch the prompt get hotter.
4. Drag Tone toward Wild until it says it is blending. Copy. Open as doc.
5. Hit **Stretch**. Confirm YouTube (VIDEO) and the lunch picker (FOOD) sit behind the map. Hit **Shrink**.
6. Try Voice on Hangout. Try a search for a word you care about — you should get mixed media, not Wikipedia alone.
7. Open Hop Lab. Read the Last Book preview. Toggle the 2700K glow if you have the lamp.

You now have the birth in your hands.

---

## 15. Glossary for two ages

**Temperature (15)** — how spicy the writing is. Farther from the seed, spicier.  
**Temperature (science)** — a scalar `r ∈ [0,1]` selecting a discrete ladder index.

**Blend (15)** — two flavors standing close so the prompt tastes like both.  
**Blend (science)** — inverse-distance weight inside a polar neighborhood of radius 0.38.

**Cartridge (15)** — a game you slot in.  
**Cartridge (engineering)** — a specimen board (`specimenId`) plus optional lamp personality, loaded without forking the shell.

**Jev (15)** — the fast friend who only answers small questions.  
**Jev (engineering)** — TypeSafe System One, typed decision model, sub-second, not generative prose.

**Last Book (15)** — Wikipedia in a box, from before 2019, plus videos, that works when the wifi dies.  
**Last Book (engineering)** — Kiwix ZIM + local media pack + pre-2019 dump as the retrieval corpus for local models.

---

*Robotic Discipline. Clay paper. Prompt Engineer on the Pad. Jev by TypeSafe when we wire judgment. Lamp Bunny Mini when we want a body. Pre-2019 when we want a library that stays.*
