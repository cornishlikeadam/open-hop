# Open Hop: product review, test pass and code map

Reviewed revision `5a27510` (source tree clean). Pass date: 2026-11-26. Open [`codemap.html`](codemap.html) from disk for the interactive map. Screenshots are in [`screens/`](screens/).

Evidence labels used below:

- **Verified**: reproduced in a browser or with a request, steps listed.
- **Source**: read in the code, not exercised.
- **Untested**: an assumption, or a path that was blocked.

## 1. Intent, in three lines

1. Open Hop serves students, creative peers and small groups who want to work together around shared material. The code also serves a builder crowd: agent "computers", terminals, approvals.
2. They come to put sources on a shared spatial desk, connect them, and work through them together. The Study Room is the guided version: bring in a source, pin it to the map, ask about it, save a note, invite a friend.
3. It should feel like a capable tool with a playful touch. The wired cards and the warm cream canvas carry the character; the controls should get out of the way.

The working read held up, with one revision. `docs/PRODUCT_VISION.md` describes "an informal serial-entrepreneur hangout desk", and Hop Lab is built for that crowd. The Study Room is the only guided workflow and the only one a first-time visitor can finish. It should be the front door, and the agent tooling should sit one level down.

## 2. Taste baseline

What stays: the Open Hop name and the Robotic Discipline signature; red on black; the cream light canvas (`#F5EFE2`-family, `src/styles/tokens.css`); the spatial Pad with draggable cards, visible wires and small edge labels (watch, build, inspo).

What every change is judged by: does it make working at that desk easier?

- **One primary action per screen.** On the Pad that is Try a Study Room; Explore the Pad is secondary.
- **The map is always in view while you work.** A tool panel never pushes it off screen.
- **Labels tell the truth.** LIVE means a live service answered, SAMPLE means seeded data.
- **Decoration has to earn its place.** Glass blur (20 surfaces), dark-mode purple-to-blue gradients, emoji as icons, tracked-caps "eyebrows" and fake browser chrome do not help anyone work. The Hallmark audit in `.hallmark/before.txt` lists them with file and line.

## 3. What the design docs got right and missed

| `docs/PRODUCT_VISION.md` says | Verdict |
| --- | --- |
| Warm clay dot-grid canvas `#F5EFE2`, charcoal outlines, cherry/cobalt pops | **Right.** It is the identity, and it works. |
| "Zero fake UI: no mocked LLM responses" | **Right rule, broken in the code.** The Study Room AI badge says LIVE when no LLM key is configured (§5, F5). Most sample data is labelled; this label is not. |
| Free tier: Ping & Pulse, spatial voice, Stranger 3+3; Pro: video bubbles | **Partly right.** Ping, voice and Stranger now work between two tabs (verified). Pulse works. FaceTime Pro is a header button for a feature that does not exist yet. |
| Dark mode "iridescent 90s arcade gradients (cobalt, mint, cherry, electric violet)" | **Missed.** These became the purple-to-blue gradients Hallmark flags (`app.css:3702`, `:3731`), and the dark-mode primary button is 3.58:1 contrast. |
| Phased plan: auth, AI in every tab, terminals, multiplayer | **Missed the Study Room entirely.** The newest and most important workflow has no section, no visual rules, and no CSS (§5, F2). |
| "Hop Lab" as the home for preview modules | **Naming drift.** The nav says "Lab" and the component is `HopLabView`. "Studio" (⌘.) is a third unrelated thing (§8). |
| Supabase for profiles, realtime and room data | **Half wired.** The browser uses Supabase for realtime and profiles. The server never reads the room tables from `supabase/migrations/20261126_study_rooms_rls.sql`; rooms live in per-instance JSON files (§5, F1). |

## 4. The three prior observations, re-run

| Observation | Result | Evidence |
| --- | --- | --- |
| Study Room nav tab showed "Room Membership Required · Study room not found", while Try a Study Room let a guest in | **Verified, root cause found, and it is not about which button.** Both buttons call the same `handleOpenTryStudyRoom` (`src/App.jsx:278`). On Vercel, rooms live in one function instance's memory and `/tmp` file (`server/study-rooms.mjs:11`, `api/index.mjs`). The next request often lands on another instance, which returns 404. The client shows any failure, 404 included, as "Members only (403) · Room Membership Required" (`StudyRoomWorkspace.jsx:926`). | Live, fresh storage, nav tab: `POST /api/rooms 201`, `GET 200`, then `GET 404`; 20 of 20 later reads returned 404. Live, fresh storage, Try a Study Room: `POST 201`, `GET 404`, error screen; later polls returned 200 but the error screen stayed. |
| Pinning worked, but search filled the screen and the map was out of view | **Verified, and worse.** The pin saves and syncs, but the map container is **0 px tall** at every width (1280, 1440, 1920, 375). The Study Room's 88 unstyled class names (`study-*`, `panel-*`, `status-badge`, `recovery-banner`, even `sr-only`) mean no split layout exists: panels stack 3,580 px down the page. The new card is drawn under the outline. Nothing marks where it landed. | `screens/study-pinned-1440.png`, `screens/study-pinned-375.png`. The headless check found the pinned card covered by "Synchronized Mind-Map Outline" (desktop) and "Study Room Participants and Controls" (phone). |
| Voice, Stranger, FaceTime Pro, profiles and demo shortcuts compete; a toolbar overlaps the shortcut row | **Verified, with the collision range measured.** Demo shortcuts (DoorDash, Inspo, Study) sit on the Pad toolbar (Post, Pulse, Voice, Stranger) at **1366–1680 px**. The header pushes My Profile and the theme toggle off-screen at **900 px** and **1180–1280 px**. Toolbar labels run together at **320–414 px** ("Fit OutlinePing Post PulseVoic…"). | Headless sweep over 13 widths, `screens/pad-1440.png`, `screens/pad-375.png`. |

## 5. Findings

Each finding lists entry point, environment, steps, expected, observed, user impact and source.

**F1. Study rooms vanish between requests on Vercel.** Verified.
Entry: Try a Study Room or the Study Room tab. Environment: https://open-hop-ten.vercel.app, fresh private session, storage cleared.
Steps: open the room, then reload or wait for the next poll.
Expected: the room you just made keeps loading.
Observed: 404 `ROOM_NOT_FOUND` from another instance; the screen says "Members only (403)".
Impact: the first-visit demo fails at random, and saved-session re-entry and invites are unreliable for the same reason.
Source: `server/study-rooms.mjs:11` (`DEFAULT_ROOMS_FILE` in `os.tmpdir()` on Vercel), `:173` (`StudyRoomManager` with a `Map` in memory), `api/index.mjs:7` (per-instance singleton), `server/store.mjs:22` (the Pad has the same pattern).

**F2. The Study Room has no stylesheet.** Verified.
Entry: any room. Environment: local dev and live, 375 to 1920 px.
Observed: 88 of 100 class names in `StudyRoomWorkspace.jsx` and 12 of 15 in `PanelShell.jsx` have no CSS rule. The map is 0 px tall, panels stack full width, and `sr-only` text is visible.
Impact: the core workflow looks broken, and the map, the product's point, cannot be seen.
Source: `src/components/StudyRoomWorkspace.jsx:1157` (`study-split-grid`), `src/styles/app.css` (no `.study-` rules). The previous build run ended at its usage limit before writing CSS; `app.css` is not in that diff.

**F3. Every load error reads as "Room Membership Required".** Verified.
Source: `StudyRoomWorkspace.jsx:351` sets `status: err.status || 403`, and the heading at `:926` only distinguishes 410.
Impact: a missing room, a network drop or a server error all tell the visitor they lack permission. Later successful polls do not clear the error screen.

**F4. Joining by invite creates duplicate members.** Verified locally.
One join produced `partner-2` and `partner-3`, 4 ms apart.
Source: `server/study-rooms.mjs:411` (`joinByInvite` always adds a member) plus the React StrictMode double effect in `src/main.jsx`.
Impact: the participant list over-counts real people. Production builds do not double effects, but retries and double clicks will.

**F5. The AI badge says LIVE with no LLM configured.** Verified locally.
Local `/api/ai/engines` reports `active: null`, yet after one answer the panel reads "AI Study Coach (LIVE)".
Source: `server/study-rooms.mjs:961`. Any provider name without "fallback" or "offline" counts as live, and the local engine is named OpenMOSS.
Impact: breaks the zero-fake-UI rule and the request to label each integration by its real behaviour.

**F6. "Copied" shows even when copying failed.** Source, and partly verified.
`handleCopyInvite` (`StudyRoomWorkspace.jsx:519`) swallows clipboard errors and still announces success. The invite link never appears on screen, so a visitor with clipboard blocked has nothing to share. Verified: with clipboard access denied in the test browser, the link was only recoverable by intercepting the write.

**F7. Pad controls collide or disappear.** Verified (see §4). Source: `src/App.jsx:1501` (quick-spawn strip) and `PadCanvas.jsx` `.pad-controls`. Both are fixed at the bottom and are not aware of each other.

**F8. The Pad's keyboard outline drawer is unstyled.** Source. `pad-outline-drawer`, `pad-outline-list` and `pad-outline-item*` have no CSS. The Outline button works, but the drawer renders as a plain list over the canvas.

**F9. Too many first-screen choices.** Verified.
The Pad header has 6 nav targets, 6 action pills (Try a Study Room, Voice, Stranger 3+3, FaceTime Pro, My Profile, Dark), an omnibar, 9 demo chips and an 8-button toolbar. Try a Study Room is tab stop 7 of 67. Two of the header pills point at features that need a second person (Stranger) or do not exist (FaceTime Pro).

**F10. A fresh guest's "My Profile" is someone else's.** Verified.
The Profiles tab and My Profile open the sample `@kendren` profile, with Add Friend. It is labelled SAMPLE, but My Profile is highlighted while showing another person.

**F11. Hallmark audit (baseline).** Verified with `sloplint --render`: 442 FAIL, 29 REFLEX, 88 WARN across 17 files. The detail is in `.hallmark/before.txt`. Highest-impact items: contrast below 4.5:1 in four places, 9 px text, animations on `left` and `width`, 345 hard-coded colours.

## 6. Six-screen test matrix

Status: ✅ pass · ⚠️ partial or defect · ❌ fail · ⛔ blocked · ○ not run. Evidence: V verified, S source, U untested.

| Screen | Area | Status | Evidence and notes |
| --- | --- | --- | --- |
| **Pad** | Add valid link / blank (+Demo) | ⚠️ V | Post adds a card (verified locally and live). Adding a link through the omnibar and the blank +Demo path were not run this pass. |
| | Invalid or unsupported link | ○ U | Not run this pass. `handleOmniSubmit` (`src/App.jsx:891`) treats any text that does not look like a URL as an AI box, so no error path exists (S). |
| | Open, move, connect cards | ○ S | Handlers exist (`onOpenThread`, drag in `PadCanvas`, Link in the card bar); not exercised this pass. |
| | Search or filter (Find) | ○ U | Not exercised. |
| | Pan, zoom, fit, keyboard outline | ⚠️ V | Zoom buttons were used and the Outline button opens. The outline drawer is unstyled (F8). Arrow-key pan exists in the code (S). |
| | Reload | ○ S | `BoardStore` writes to `data/` locally. On Vercel it has the same per-instance risk as F1. A reload was not checked on the Pad. |
| | Demo vs real presence | ⚠️ V | Seeded cursors `@maya`, `@devon` and `@aria` appear on the canvas with no SAMPLE label there (the Hangout card and Profiles do label them). |
| | Touch | ○ U | No touch device; the controls collide on phones (F7). |
| | Ping, Post, Voice, Stranger | ✅ V | Two tabs: ping pans the receiver, Stranger matches 3+3, voice connects both ways (fake mic). |
| | Widths | ❌ V | Collisions at 1366–1680, clipping at 900 and 1180–1280, squeezed labels at 320–414. |
| **Study Room** | Guest entry, local | ✅ V | Try a Study Room and the nav tab both create a room. |
| | Guest entry, live | ❌ V | F1 plus F3. |
| | Refresh and saved-session re-entry | ✅ V local, ❌ V live | Locally a refresh returns as the same member. Live depends on the instance. |
| | Valid invite | ✅ V | Second isolated session joined and saw pinned sources. |
| | Expired invite | ✅ V | 410 with "ask for a fresh link". |
| | Non-member | ✅ V | 403 in the UI and the API without a token. |
| | Search and pin | ⚠️ V | Saves and syncs; map invisible, no landing highlight (F2). |
| | Duplicate pins | ○ U | Not run. `addNode` has no duplicate check (S). |
| | Save AI answer as linked note | ⚠️ V | The "Save Answer as Linked Note" button is present; saving was not exercised. |
| | AI coach, sample mode | ⚠️ V | Grounded answer returned; mislabelled LIVE (F5). |
| | AI coach, configured mode | ⛔ | Needs an LLM key. |
| | Caption seeking and pinning | ○ U | YouTube iframe made automated snapshots time out. |
| | Embed fallback | ○ S | "Embed blocked? Use local captioned video" exists (`public/local-library`). |
| | Search failure | ✅ V | A nonsense query falls back to a labelled "Sample Study Pack (Fallback)". |
| | Mobile | ❌ V | Map hidden, pinned card covered by the room bar. |
| **Collaboration** | Presence | ⚠️ V | Participants list updates but over-counts (F4). |
| | Live note sync | ✅ V | A's note appeared for B without reload. |
| | Chat | ✅ V | B to A delivered. |
| | Reconnect after reload | ✅ V local | Same member, all nodes. |
| | Mic denial and recovery | ✅ V | Pad: denied mic shows recovery with Retry and Use Text Post. Room: a "Test Permission Denied Recovery" button exists; not exercised. |
| | Video call (Jitsi) | ⛔ | Needs real camera and network to meet.jit.si; not run. |
| | Cross-device via Supabase | ⛔ | Needs two devices; only same-browser tabs were tested. |
| | Games | ○ U | Not run. |
| | FaceTime Pro | ⚠️ S | Header pill for an unbuilt feature. |
| **Profiles** | Fresh guest view | ⚠️ V | Shows sample `@kendren` as "My Profile" (F10). |
| | Public vs friends-only | ✅ V (tests) | `tests/profiles.test.mjs` passes: projection by audience. |
| | Self vs visitor, saved edits, focus | ○ U | Not exercised in the UI this pass. |
| **Lab (Hop Lab)** | Reachable, renders | ✅ V | `screens/lab-1440.png`. |
| | Working tools vs previews | ⚠️ V | Rendered: compute rack, approvals inbox, saved skills with Run buttons. The controls were not exercised. Status chips ("9 harnesses", "Planner: local tool engine") are styled like buttons; whether they act was not checked. |
| | Purpose vs Hop Lab | ⚠️ V | "Lab" and "Hop Lab" are the same screen; no separate Hop Lab exists. |
| **About** | Reachable, renders | ✅ V | `screens/about-1440.png`. Eyebrows, italic heading words and emoji (Hallmark F11). |
| **Across the app** | Keyboard order, visible focus | ⚠️ V | One global `:focus-visible` rule exists. Try a Study Room is tab stop 7 of 67; the Pad toolbar is past 40. |
| | Contrast | ❌ V | 3.30:1 and 3.58:1 failures (`.btn-primary`). |
| | Both themes | ⚠️ V (lint) | Dark mode has the purple-blue gradients and white-on-light risks. Not walked by hand. |
| | Reduced motion, browser zoom, tablet | ○ U | Not run. |
| | Back/forward, direct URLs | ✅ S + V | `popstate` handler (`App.jsx`); `/?room=&invite=` direct URLs work. |
| | Console and network | ✅ V | No console errors in the codemap pass. Live 404s as in F1. |
| | Repo checks | ✅ V | `npm run build` and `npm test` (5 of 5) passed at `5a27510` earlier in this session. No lint or typecheck scripts exist. |

## 7. Verified architecture

Twenty modules in three boundaries: Browser (React SPA), Server (`server/index.mjs` behind `api/index.mjs` on Vercel), and Storage and external services. All of it is in `codemap.html`, where every symbol and line number was checked against the checkout.

- **One router, two stores.** `createRequestHandler` (`server/index.mjs:276`) is an if-chain of about 70 routes over `BoardStore` (Pad) and `StudyRoomManager` (rooms). Both keep state in process memory and a JSON file.
- **Supabase is browser-only.** It handles realtime (`joinRoomRealtime`, `joinScopedStudyRealtime`) and profiles. The server's only Supabase reference is a health flag. The room tables in the migration are unused: the dashed red edge on the map.
- **PadCanvas is shared.** It draws both the Pad and the Study Room map (`embeddedMode`), so the map fix lands in one component.
- **Two call systems.** Pad voice is a WebRTC mesh (`voiceRtc.js`); Study Room calls are a Jitsi iframe.
- **Test coverage stops at the Pad.** The three test files cover the router, `BoardStore`, AI and computers. **`StudyRoomManager` has no tests**, which is how F1, F4 and F5 shipped.

Flows in the map, each verified as noted: guest opens a Study Room · pin a source to the map · invite a partner and collaborate · post a note to the Pad · ping teammates.

## 8. Words vs names (top five)

The full ranked list is in the map's "Words vs names" panel.

1. **Pin.** In a room it is `addStudyRoomNode`. On the Pad, `pins` are a different feature (`BoardStore.addPin`, `/api/pins`).
2. **Room.** It means three things: the Study Room (`StudyRoomManager`), the Pad's group desk (`board.room` with beacon and poll), and a realtime channel (`room:<id>`).
3. **Box.** No code says box. The client says `thread`, the server says `computer`, the cards say VM.
4. **Lab / Hop Lab.** One screen, `HopLabView`. "Studio" is the unrelated `DesignOverlay`.
5. **Pad.** The UI is `PadCanvas`; its data is the board (`/api/board`, `BoardStore`).

## 9. Prioritized edit plan

Each fix lists the proposed interaction, likely files and an observable acceptance test. Product code was not changed in this pass.

**P0-1. Make rooms durable across instances.**
Interaction: none visible; rooms just keep working.
Change: back `StudyRoomManager` with the Supabase tables the migration already defines, using the service role on the server only. Keep the JSON file as the local fallback. Move `BoardStore` the same way, or at least the room-facing parts.
Files: `server/study-rooms.mjs`, `api/index.mjs`, `supabase/migrations/20261126_study_rooms_rls.sql`, new `tests/study-rooms.test.mjs`.
Acceptance: on the live site, a fresh guest creates a room, and 50 consecutive `GET /api/rooms/:id` calls with their token all return 200. A reload ten minutes later opens the same room.

**P0-2. Give the Study Room its layout, built around the pin.**
Interaction: on desktop (≥1024 px), the map and outline sit in a left column at least 45% wide and full height. The active tool (Watch, Search, AI, Call, Play) sits on the right, one at a time, with a tool dock to switch. On phones, the map is a collapsible strip above the active tool, and the dock is a bottom bar.
When someone pins a source, the map pans to the new card. The card and its wire pulse once (a static ring when reduced motion is on). The outline row highlights, and a polite live region says "Pinned *X*, linked to *Y*". The search panel keeps its query and scroll position.
Files: `src/styles/app.css` (or a new `src/styles/study-room.css`), `src/components/StudyRoomWorkspace.jsx`, `src/components/PanelShell.jsx`, `src/components/PadCanvas.jsx` (reuse `focusNodeInView` and the new `pingFocus` pan).
Acceptance (the first product test): a new guest opens a Study Room, searches, pins a source, and without scrolling sees the new card on the map with its link visible. This holds at 1280×800 and 390×844, and the search results are still there afterwards.

**P0-3. Tell the truth about errors and integrations.**
Interaction:
- A 404 says "This room is no longer available", with Start a fresh room and Back to the Pad.
- A 403 keeps the invite form.
- A network error shows Retry and retries on its own.
- Any later successful poll clears the error.
- The AI badge reads SAMPLE unless a configured provider answered.
Files: `StudyRoomWorkspace.jsx:298` to `:360` and `:900` to `:1010`, `server/study-rooms.mjs:961`.
Acceptance: with no LLM key, the AI panel says SAMPLE after an answer. Stopping the API server mid-session shows a network message rather than a membership one, and restarting it recovers without a reload.

**P1-1. One front door on the Pad.**
Interaction:
- The Pad's first screen offers **Try a Study Room** (primary, red) and **Explore the Pad** (secondary). Explore the Pad dismisses the intro and focuses the canvas.
- Voice, Stranger 3+3 and FaceTime Pro move into one "Together" menu that appears once a second person is present or on demand. FaceTime Pro stays out until it exists.
- The demo chips become a single "Add a demo box" menu.
- The bottom toolbar keeps zoom, Fit, Outline, Ping and Post, and never shares a row with anything else.
Files: `src/App.jsx` (header at `:1305`, quick-spawn strip at `:1501`), `src/components/PadCanvas.jsx`, `src/styles/app.css`.
Acceptance: at every width from 320 to 1920 px, no two controls overlap and none is clipped (the headless sweep in this pass reports zero). Try a Study Room is the first tab stop after the nav.

**P1-2. Make invite joins idempotent and the copy honest.**
Change: `joinByInvite` returns the existing member when the browser already holds a token for this room, or when the same invite is redeemed by the same client within a short window. When the clipboard fails, show the link in a read-only field with a Copy button.
Files: `server/study-rooms.mjs:411`, `StudyRoomWorkspace.jsx:519`.
Acceptance: a join in development (StrictMode) produces exactly one member. With clipboard permission denied, the invite link is visible and selectable.

**P1-3. Style the Pad outline drawer and fix contrast.**
Files: `src/styles/app.css`, `src/styles/tokens.css`.
Acceptance: Hallmark gate 40 (contrast) reports zero FAILs. Outline opens as a side drawer that does not cover the toolbar, and every row is reachable with Tab and arrow keys.

**P2-1. Consistency pass on Profiles, Lab and About.**
Shared nav, one button system, sentence-case labels instead of tracked caps, no eyebrows, no italic words in headings, the same spacing scale. A fresh guest's My Profile shows "Claim your @handle" instead of the sample founder.
Acceptance: Hallmark FAIL count for these three files drops to the gates the theme waives; My Profile never shows another person's name.

**P2-2. Name things once.**
Rename on the way through: Study Room "pin" stays (user-facing); the Pad's spatial `pins` become `markers` in code. "Lab" in the nav becomes "Hop Lab" to match its heading, or the heading drops "Hop".
Acceptance: the Words vs names panel loses its top two rows in the next codemap pass.

## 10. What was not run, and why

- **AI coach with a real provider:** no LLM key in the local environment.
- **Jitsi video, real microphone, cross-device Supabase realtime:** need real devices and media permissions. Same-browser tabs and a synthesized mic tone stood in.
- **Lamp Bunny Mini hardware, Kiwix offline:** no device on the network.
- **Touch, tablet, browser zoom, reduced motion, full keyboard-only walkthrough:** not run this pass. Keyboard was probed (tab order, focus rule).
- **Caption seeking and pinning:** the YouTube iframe made automated snapshots time out.
- **Live-site isolation:** the private browser profile shares storage across tabs, so each "fresh" live session cleared site storage first. The httpOnly session cookie could not be cleared from the page.

## 11. Modules changed since the last lock

None: there was no earlier `docs/codemap/codemap.lock`, so this pass is the baseline.

The lock records 46 files in 21 modules at `5a27510` with a clean source tree. Run `node docs/codemap/build-lock.mjs --diff` on the next pass to list added, removed, moved and changed files and the modules whose digests changed.

## 12. Status after the redesign (2026-11-26)

Shipped in commits `c45aad6`, `ded5bc1`, `0f6a08d`, `0ea7a23` and `9a5c561`; deployed to https://open-hop-ten.vercel.app. Verified on the live site with fresh, isolated browser sessions and three full runs. Screenshots: `screens/*-after.png`.

| Plan item | Status | Live evidence |
| --- | --- | --- |
| P0-1 durable rooms | **Done.** Rooms are private JSON objects in a Supabase Storage bucket (`server/room-persistence.mjs`). Reads bypass the Storage CDN. Only rooms a write request is changing get saved. | 50 of 50 reads returned 200. Refresh reopens the room. The partner sees the pinned source. |
| P0-2 Study Room layout and pin landing | **Done.** Desktop: map and outline on the left, one tool on the right with a dock. Phone: a map strip above the active tool. A new pin pans the map, rings the card and its wire, lights its outline row, and announces the link. | The acceptance test passes at 1280×800, 1440×900 and 390×844 in all three runs. |
| P0-3 honest errors and labels | **Done.** Separate screens for not found, private, expired and unreachable (with automatic retry). AI shows LIVE only when a configured provider answered. | A missing room reads "This room is no longer available"; a non-member sees "This room is private". |
| P1-1 one front door | **Done.** A first-screen card offers Try a Study Room or Explore the Pad. Voice and Stranger moved into a Together menu, demo boxes into one menu, and FaceTime Pro left the header. | No overlapping, clipped or squeezed controls at 13 widths from 320 to 1920 px. |
| P1-2 idempotent joins, honest copy | **Done.** Create and join share in-flight requests and send the saved member token. When the clipboard is blocked, the invite link is shown on screen. | One partner join adds one member, including under React StrictMode. |
| P1-3 outline drawer, contrast | **Done** for the drawer, buttons and field edges. **Open:** seeded `@devon` presence cursors in the local data file. | Hallmark: FAIL 442 → 346 (318 of the rest are gate 48). |
| P2-1 consistency pass | **Done.** Sentence-case labels; no eyebrows or italic heading words; single-hue accent; guests see "Claim your @handle". | |
| P2-2 naming | **Partly done.** The nav says "Hop Lab", matching its screen. The Pad's `pins` vs Study Room "pin" naming is unchanged. | |

Remaining, on the record:

- **Legacy palette.** `src/styles/app.css` still has 318 raw colour literals (Hallmark gate 48) and 18 raw spacing values (gate 24a). Consolidating them is its own pass.
- **Kept on purpose.** Three nested cards in `ProfileModal` stay, because the restyle kept its workflow. The live box's address bar is real UI, so gate 47a is waived for it.
- **Concurrent writes are last-write-wins.** Two writes to one room on different instances within a few hundred milliseconds keep the later one. Reads are fresh and only written rooms are saved, so this needs truly simultaneous edits.
