#!/usr/bin/env python3
"""The Birth of Open Hop — getting-started paper (Platypus)."""
from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_JUSTIFY, TA_LEFT, TA_RIGHT
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (
    KeepTogether,
    ListFlowable,
    ListItem,
    PageBreak,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

OUT = Path(__file__).resolve().parent / "The-Birth-of-Open-Hop.pdf"

CREAM = colors.HexColor("#F5EFE2")
SAND = colors.HexColor("#EBE3D2")
SURFACE = colors.HexColor("#FFFDF9")
INK = colors.HexColor("#141210")
INK2 = colors.HexColor("#3F3932")
MUTED = colors.HexColor("#696055")
CHERRY = colors.HexColor("#E03C31")
COBALT = colors.HexColor("#2563EB")
SAGE = colors.HexColor("#1C7C54")
LINE = colors.HexColor("#D9D0BE")

GEORGIA = "/System/Library/Fonts/Supplemental/Georgia.ttf"
GEORGIA_B = "/System/Library/Fonts/Supplemental/Georgia Bold.ttf"
GEORGIA_I = "/System/Library/Fonts/Supplemental/Georgia Italic.ttf"
for name, path in (("Georgia", GEORGIA), ("Georgia-Bold", GEORGIA_B), ("Georgia-Italic", GEORGIA_I)):
    try:
        pdfmetrics.registerFont(TTFont(name, path))
    except Exception:
        pass

SERIF = "Georgia" if "Georgia" in pdfmetrics.getRegisteredFontNames() else "Times-Roman"
SERIF_B = "Georgia-Bold" if "Georgia-Bold" in pdfmetrics.getRegisteredFontNames() else "Times-Bold"
SERIF_I = "Georgia-Italic" if "Georgia-Italic" in pdfmetrics.getRegisteredFontNames() else "Times-Italic"
SANS = "Helvetica"
SANS_B = "Helvetica-Bold"
MONO = "Courier"


def styles():
    s = getSampleStyleSheet()
    s.add(ParagraphStyle("kicker", fontName=SANS_B, fontSize=8, textColor=CHERRY, spaceAfter=6))
    s.add(ParagraphStyle("coverTitle", fontName=SERIF_B, fontSize=28, leading=32, textColor=INK, spaceAfter=8))
    s.add(ParagraphStyle("coverSub", fontName=SERIF_I, fontSize=12, leading=16, textColor=INK2, spaceAfter=10))
    s.add(ParagraphStyle("meta", fontName=SANS, fontSize=8.5, leading=12, textColor=MUTED, spaceAfter=4))
    s.add(
        ParagraphStyle(
            "paperBody",
            fontName=SERIF,
            fontSize=10,
            leading=14.2,
            textColor=INK,
            alignment=TA_JUSTIFY,
            spaceAfter=8,
        )
    )
    s.add(ParagraphStyle("paperH1", fontName=SERIF_B, fontSize=16, leading=20, textColor=INK, spaceBefore=10, spaceAfter=6))
    s.add(ParagraphStyle("paperH2", fontName=SANS_B, fontSize=11, leading=14, textColor=COBALT, spaceBefore=10, spaceAfter=6))
    s.add(ParagraphStyle("call", fontName=SERIF_I, fontSize=11, leading=15, textColor=INK2, spaceBefore=4, spaceAfter=10))
    s.add(ParagraphStyle("th", fontName=SANS_B, fontSize=8, leading=11, textColor=SURFACE))
    s.add(ParagraphStyle("td", fontName=SANS, fontSize=8, leading=11, textColor=INK))
    s.add(ParagraphStyle("tdB", fontName=SANS_B, fontSize=8, leading=11, textColor=INK))
    s.add(ParagraphStyle("cap", fontName=SANS, fontSize=8, leading=11, textColor=MUTED, spaceAfter=8))
    s.add(ParagraphStyle("foot", fontName=SANS, fontSize=8, textColor=MUTED))
    s.add(ParagraphStyle("bulletBody", fontName=SERIF, fontSize=10, leading=13.5, textColor=INK))
    return s


S = styles()


def P(text, style="paperBody"):
    return Paragraph(text, S[style])


def bullets(items):
    return ListFlowable(
        [ListItem(Paragraph(i, S["bulletBody"]), leftIndent=8, bulletColor=CHERRY) for i in items],
        bulletType="bullet",
        start="•",
        leftIndent=14,
        spaceAfter=8,
    )


def grid(rows, col_widths, header=True):
    data = []
    for i, row in enumerate(rows):
        styled = []
        for cell in row:
            if i == 0 and header:
                styled.append(Paragraph(cell, S["th"]))
            elif len(styled) == 0:
                styled.append(Paragraph(cell, S["tdB"]))
            else:
                styled.append(Paragraph(cell, S["td"]))
        data.append(styled)
    t = Table(data, colWidths=col_widths, repeatRows=1 if header else 0)
    cmds = [
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 6),
        ("RIGHTPADDING", (0, 0), (-1, -1), 6),
        ("TOPPADDING", (0, 0), (-1, -1), 5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
        ("GRID", (0, 0), (-1, -1), 0.4, LINE),
        ("BACKGROUND", (0, 1), (-1, -1), SURFACE),
    ]
    if header:
        cmds.append(("BACKGROUND", (0, 0), (-1, 0), INK))
    t.setStyle(TableStyle(cmds))
    return t


def banner(title, kicker):
    return KeepTogether(
        [
            P(kicker, "kicker"),
            P(title, "paperH1"),
        ]
    )


def draw_page(c, doc):
    c.saveState()
    c.setFillColor(CREAM)
    c.rect(0, 0, letter[0], letter[1], fill=1, stroke=0)
    c.setFillColor(CHERRY)
    c.rect(0, letter[1] - 8, letter[0], 8, fill=1, stroke=0)
    c.setFillColor(SAND)
    c.rect(0, 0, letter[0], 32, fill=1, stroke=0)
    c.setFillColor(MUTED)
    c.setFont(SANS, 8)
    if doc.page > 1:
        c.drawString(0.7 * inch, 14, "The Birth of Open Hop  ·  getting started")
        c.drawRightString(letter[0] - 0.7 * inch, 14, str(doc.page))
    c.restoreState()


def story():
    w = 7.1 * inch
    out = []

    out += [
        Spacer(1, 0.9 * inch),
        P("ROBOTIC DISCIPLINE  ·  GETTING STARTED PAPER", "kicker"),
        P("The Birth of Open Hop", "coverTitle"),
        P("A technical paper a 15-year-old can finish, and a scientist or an artist can still steal a method from.", "coverSub"),
        P("Live pad: https://open-hop-ten.vercel.app/  ·  Lamp Bunny Mini universe  ·  2026", "meta"),
        P("Prompt Engineer is a particular board on the Pad. Jev is TypeSafe’s System One — not Grok, not Groq. Pre-2019 Wikipedia, the voice agent, and the offline console are part of the birth even when they still sit on the lamp’s workbench.", "call"),
        P(
            "This is a getting-started paper. Prompt it bigger later. The Pad already exists. The map already stretches over VIDEO and FOOD. The rest of this document is so you can see the whole animal at once.",
            "paperBody",
        ),
        banner("0. How to read this", "TWO AGES, ONE PAPER"),
        P(
            "If you are 15: read the birth, the idea, Prompt Engineer, Lamp Bunny Mini, and Getting started. Then open the site and drag a node. If you are an artist: start at Prompt Engineer. The map is an instrument; dragging is the score. If you are a scientist or engineer: start at How it works, then Jev, then the future stack. The geometry is the claim.",
            "paperBody",
        ),
        P(
            "<b>Pad</b> — the clay paper. <b>Box</b> — one live computer on it. <b>Seed</b> — the word in the middle of Prompt Engineer. <b>Family</b> — Tone, Audience, Format, Constraints, Wild, Length, Stakes, Voice. <b>Heat</b> — how far a family sits from the seed. <b>Blend</b> — two families close enough to mix. <b>Cartridge</b> — an add-in board, like a DS / PSP / Pokémon cart, and a personality switch for Lamp Bunny Mini. <b>Jev</b> — TypeSafe AI’s System One, a typed cheap decision model. <b>Last Book</b> — our offline internet. <b>Mini Bunny / Lamp Bunny Mini</b> — the physical lamp.",
            "paperBody",
        ),
        banner("1. The birth", "WHY THE DESK EXISTS"),
        P(
            "Open Hop is born as a shared hangout desk that is also a real workstation. The first 60 seconds are supposed to feel like this: the paper is already there. YouTube is playing. Food is a picker. Hangout is a voice room. A terminal is a real shell. A Prompt Engineer map sits to the right of Hangout, ready to stretch over VIDEO and FOOD. You type a word into search and get a mix — video, articles, shop, books, news — without an API key. You ask a screen-aware helper inside a box. You pull a friend in, or hop into Stranger 3+3, and talk with free voice.",
            "paperBody",
        ),
        KeepTogether([
            P(
                "That is the birth: not a chat window, not a docs homepage, a pad of live computers. The visual identity is locked. Light mode is warm sculpted clay x 90s toy hardware (#F5EFE2 paper, charcoal outlines, cherry / cobalt / marigold / mint pops). Dark mode is an obsidian 90s arcade CRT. No muddy brown bezels. The paper belongs to the Lamp Bunny Mini universe even when the lamp is unplugged.",
                "paperBody",
            ),
            P(
                "Zero fake UI is a law. If a capability is not live, it is labelled as a preview. The Last Book is allowed to sit in Hop Lab as a staged pack until the dump pipeline is finished. Everything else on the starter Pad is supposed to actually work.",
                "paperBody",
            ),
        ]),
        banner("2. The idea", "PAPER, NOT WINDOWS"),
        P(
            "Most software makes you pick a window. Open Hop makes you lay work on paper. A mind-map is usually a drawing of thoughts. Open Hop’s map is the thoughts, and the thoughts are live: a video that keeps playing, a shell that takes ls, a prompt that rewrites when you drag a node.",
            "paperBody",
        ),
        P(
            "The Prompt Engineer is not a second product. It is a particular board, the same way YouTube and Hangout are particular boards. You stretch it. The map grows over the paper. VIDEO and FOOD stay behind it. Shrink / X brings it back to a card. Add-in boards are cartridges. Slot one in and the Pad gains a personality, a tool, or a whole mini-world. Lamp Bunny Mini uses the same idea as a personality switch: quiet lab partner, director in rehearsal, patient teacher.",
            "paperBody",
        ),
        P(
            "Search stays mixed and keyless for now. Each board is already a small computer. Later the search bar should feel as good as Brave / Yahoo / Google. That work is separate. Do not confuse it with the Prompt Engineer.",
            "paperBody",
        ),
        banner("3. The Pad paper", "THE PRODUCT IS THE FIELD"),
        bullets(
            [
                "Pan in every direction. The empty field is large on purpose (1920 × 1440 world margin).",
                "Zoom from 0.32 out to 1.5 in. Fit has its own floor so a first visit does not throw you into outer space.",
                "Cards are 318 × 266 clay instruments until you stretch one.",
                "Prompt Engineer can grow to about 760 × 560 and resize toward 1100 × 820. While stretched it sits above other cards and covers what is behind it.",
                "Phone keeps the same sideways map. You scroll the paper; you do not get a different app.",
                "Double-click paper to drop a new box. Wire boxes with curved branches. Ping the group. Fit the view.",
            ]
        ),
        P("The paper is the product. Everything else is a cartridge sitting on it.", "call"),
        banner("4. How a box works", "EVERY CARD IS A MINI-COMPUTER"),
        P(
            "Every box has a chrome bar (VM tag, URL or hop:// address, connect), a viewport (the live thing), and a footer (title, last action, notes, Open / Stretch). Open lifts most boxes into a split sheet: live context + notes + pins + Ask AI. Stretch, on Prompt Engineer, grows the card in the world, over the paper. That is the former choice: stay on Pad paper, map grows over VIDEO/FOOD, X shrinks.",
            "paperBody",
        ),
        P(
            "Inside a box you can keep a YouTube playing (up to six on-screen, nearest the middle; a pinned one stays), split one board into up to 15 linked panes, ask the helper about this box, post a note, star, pin, resolve. hop:// addresses are first-class. hop://prompts?q=love is the Prompt Engineer seeded on love. hop://search?q=… is a search pane. hop://hangout-live is voice.",
            "paperBody",
        ),
        banner("5. Feature atlas", "WHAT EXISTS AT BIRTH"),
        grid(
            [
                ["Surface", "What it does"],
                ["Pad", "Clay paper, pan/zoom, drag cards, branches, posters, Fit, ping"],
                ["Omnibar", "Paste a URL or type a topic. Topics become mixed search panes"],
                ["Mix search", "Keyless fan-in: DuckDuckGo HTML, YouTube, Wikipedia, iTunes, Open Library, HN, News RSS, Openverse. Interleaved by kind"],
                ["Desk chips", "This month on the desk — Wikimedia pageviews + HN. Hidden during an active query. Namespace junk skipped"],
                ["YouTube", "Live embed, Ask AI about the video, keep-playing"],
                ["Hangout", "Free WebRTC voice, avatars, Stranger 3+3 (3 boards each), Pro FaceTime gated"],
                ["Terminal", "Real xterm.js + WebContainers. Type ls. Ask AI about output"],
                ["FOOD / DoorDash", "Group cart, split, budget helper"],
                ["Inspo", "Clay vs Arcade swatches"],
                ["Prompt Engineer", "Seed + 6–8 families, heat, blend, Copy, Open as doc, Stretch over paper"],
                ["Study rooms", "Shared workspace with invite links"],
                ["Profiles", "Clickable @handle, public / friends / private libraries"],
                ["Multi-pane", "Up to 15 panes per board, approval before add, frame-check before iframe"],
                ["Screen-aware AI", "Helper inside a box; Groq / Gemini / OpenRouter / Ollama / BYOK when keyed; local composer always"],
                ["Hop Lab", "20-slot rack, approvals, skills, lamp effects, Last Book preview"],
                ["Auth & pads", "Supabase when configured; guests spawn boxes; cookie-isolated personal pads"],
                ["Local library", "Bundled captioned study video + Kiwix snapshot articles"],
                ["Calls", "WebRTC + STUN + optional Cloudflare TURN"],
                ["Design overlay", "Cmd+. token studio, WCAG 2.1 AA healer"],
            ],
            [1.7 * inch, 5.4 * inch],
        ),
        Spacer(1, 8),
        P("That is the birth inventory. Prompt Engineer is the new particular board. Search is not being redesigned in this paper.", "cap"),
        banner("6. Prompt Engineer", "FEATURED — THE JOB ON PAPER"),
        P(
            "Prompt Engineer is how Open Hop thinks about writing instructions for machines and for people. It is named for a job. A prompt engineer can stay on the seed, name tone and audience and format out loud, raise temperature on purpose, blend two families, and hand the result to a 15-year-old, a scientist, or an artist. Open Hop puts that job on paper so you can see it. The live prompt is the homework.",
            "paperBody",
        ),
        P("6.1 The move", "paperH2"),
        bullets(
            [
                "Find Prompt Engineer · Seed Map (right of Hangout, or Add a demo box then Prompts).",
                "Type a seed — one word or a short phrase. love. photosynthesis. clay lamp.",
                "Six family nodes sit around the seed: Tone, Audience, Format, Constraints, Wild, Length. Press 8 to add Stakes and Voice.",
                "Drag a node away from center to heat it up. The live prompt changes as you drag.",
                "Drag a node toward another family to blend. The prompt names the blend and the percentage.",
                "Copy puts the working prompt on the clipboard. Open as doc drops it onto the Pad as a note you can paste into ChatGPT, a helper, or a friend.",
                "Stretch grows the map over the paper so VIDEO and FOOD sit behind it. Shrink / X collapses it. The corner handle resizes.",
            ]
        ),
        P("You can run more than one of these boards. Each is its own computer.", "paperBody"),
        P("6.2 Why geometry instead of a form", "paperH2"),
        P(
            "A form asks you to pick “professional” from a dropdown. Geometry lets you feel professional vs ceremonial by distance. Two families close together is a chord. Far apart is two soloists. A 15-year-old can learn temperature this way. A scientist can see it is a polar interpolator with a blend radius.",
            "paperBody",
        ),
        P("6.3 The math (plain)", "paperH2"),
        P(
            "Each node is stored as { angle, radius } with radius in 0..1. Screen position: x = cx + cos(angle) · radius · reach, same for y with sin. Heat = radius. The ladder for that family has five rungs; round(radius · 4) picks the rung. Blend: convert two nodes to cartesian, take hypot distance. If distance &lt; 0.38, blend amount is 1 − d/0.38. The prompt adds a second sentence from the other family’s ladder.",
            "paperBody",
        ),
        P(
            "No model is required to compose the prompt. The geometry writes it. Later, Jev (TypeSafe System One) can route — which family is on, whether to rewrite, whether to refuse — in 70–500 ms, typed Choice / Score / Noul. A writer model (Groq Llama, local Ollama, whatever is keyed) can then rewrite the sentences on drag. Jev does not write the essay. Jev judges.",
            "paperBody",
        ),
        P("6.4 Families and ladders", "paperH2"),
        grid(
            [
                ["Family", "What it asks", "Cool to hot"],
                ["Tone", "how it sounds", "plain and calm to ceremonial, almost too honest"],
                ["Audience", "who it is for", "yourself to a room that has never heard this word"],
                ["Format", "the shape", "one tight paragraph to a manifesto with short lines"],
                ["Constraints", "what it must not do", "no filler to refuse anything that could hurt a person"],
                ["Wild", "how far it may go", "grounded to invent a rule and obey it"],
                ["Length", "how much", "six sentences to the long version, still readable"],
                ["Stakes", "why it matters", "practice to the version you would sign"],
                ["Voice", "who is speaking", "a clear friend to Lamp Bunny Mini, quiet and tactile"],
            ],
            [1.25 * inch, 1.7 * inch, 4.15 * inch],
        ),
        Spacer(1, 10),
        banner("7. Lamp Bunny Mini  /  Mini Bunny", "HOW TO CONNECT THE LAMP"),
        P(
            "Open Hop runs in any browser. Lamp Bunny Mini is the physical companion. When the lamp is on the desk: 2700K desk glow — warm completion light when a computer finishes a run, quiet, no badge spam. 4-DOF ear cues — the ears move on group pings and hop-here beacons. Consent-first local memory — the lamp remembers only what you allow, and the indicator is visible on purpose. Local library — Kiwix on LAN (KIWIX_BASE_URL, often http://lamp-bunny.local:8080) plus a bundled captioned study video.",
            "paperBody",
        ),
        P("How to connect", "paperH2"),
        bullets(
            [
                "Use Open Hop standalone at https://open-hop-ten.vercel.app/ — nothing to pair.",
                "Put Lamp Bunny Mini on the same local network.",
                "Open Hop Lab. Toggle 2700K Desk Lamp Glow, 4-DOF Ear Cue Pulse, and Consent-First Local Indicator.",
                "If you are serving a Kiwix ZIM from the lamp, set KIWIX_BASE_URL on the Open Hop server to the lamp’s HTTP address. Queries stay on LAN.",
                "Personality cartridges (future): slot a cart — quiet lab partner, director in rehearsal, patient teacher — and both the Prompt Engineer Voice family and the lamp’s ear/glow language follow that cart.",
            ]
        ),
        P(
            "The lamp is not a mascot. It is a sensor and an actuator for the Pad: light, motion, local storage, later a microphone for the offline voice agent.",
            "call",
        ),
        banner("8. Voice agent", "DESKS HAVE VOICES"),
        P(
            "Now (birth): free spatial voice on the Hangout board and in Stranger 3+3. Native WebRTC (RTCPeerConnection), public STUN, optional Cloudflare TURN for strict NATs, signaling for handshake. Avatars on the paper. Speaking meters. Mute. Leave. Pro (gated): circular FaceTime video bubbles floating on the map.",
            "paperBody",
        ),
        P(
            "Next: an actual voice agent that lives with the lamp. Wake on the desk, not in a phone OS. Talk to the Prompt Engineer by naming a seed and a family out loud: “seed photosynthesis, heat wild.” Work offline once Last Book and a local model are on the hardware. The internet is a guest, not a landlord. Jev as the fast ear: decide if that utterance was a command, a prompt, a search, or a hangout ping, then hand off. The voice agent is in the birth paper because the product is a desk, and desks have voices.",
            "paperBody",
        ),
        banner("9. Jev by TypeSafe", "SYSTEM ONE — SAY THE NAME RIGHT"),
        P(
            "Jev is TypeSafe AI’s System One model. Say it correctly: Jev, by TypeSafe. Not Grok. Not Groq. Not Jeff. It is a decision-only model. Typed outputs: Choice, Score, Noul (and the rest of TypeSafe’s small types). Latency on the order of 70–500 ms. Cheap enough to call on every drag, every route, every “which pane should open.” It is not a novelist, not a search engine, not a replacement for the geometry composer.",
            "paperBody",
        ),
        P(
            "Where it sits: seed + node geometry, then local composer (always, zero keys), then working prompt, then Jev (later) routes / scores / refuses / picks family, then a writer model (optional Groq / Ollama / BYOK) rewrites sentences on drag. Scientists: treat Jev as a classifier with a contract. Artists: treat Jev as the stage manager who points at the right actor. 15-year-olds: Jev is the friend who answers “hotter or calmer?” in half a second so the map can keep moving.",
            "paperBody",
        ),
        banner("10. Pre-2019 internet  /  The Last Book", "OUR INTERNET, FROZEN ON PURPOSE"),
        P(
            "The live web is noisy, time-stamped, and rented. Open Hop’s long bet is our own internet. The Last Book is a downloadable offline knowledge pack: a Wikipedia dump from before 2019 — a cut of the public encyclopedia from a time when the page still felt like a library — plus the science/medicine mini ZIMs already bundled for study. Served by Kiwix on Lamp Bunny Mini or on a box in the closet. Searchable on the Pad with zero upstream internet. Local media: captioned HTML5 video already ships (/local-library/study-sprint-intro.mp4).",
            "paperBody",
        ),
        P(
            "Why pre-2019: a frozen corpus you can hash, mirror, and teach from. A childhood of the web that is still readable. A training and retrieval surface for local models that does not silently mutate overnight. Hop Lab already shows this as a preview, phase 2 card. The birth paper records the destination so we do not forget it was promised. Around Last Book sits the offline console: Open Hop as a machine you own. Local models, local dump, local voice, local pads. The public site remains a window. The hardware cloud is a lamp, a mini PC, maybe a rack in a garage — our cloud, not a tab we rent.",
            "paperBody",
        ),
        banner("11. Cartridges", "DS / PSP / POKÉMON, ON PAPER"),
        P(
            "A cartridge is a board (or a personality) you add without taking the Pad away. Tool carts: Prompt Engineer, Terminal, Study Coach, a prices pane, a radio diagnostic tree. World carts: a YouTube desk, a hangout, a shared study room. Personality carts: for Lamp Bunny Mini and for the Voice family on the prompt map. Slot lab partner and the glow gets quieter, the prompt voice becomes tactile, the ears wait.",
            "paperBody",
        ),
        P(
            "The rule: adding a cart adds. It does not replace search, it does not replace the paper, it does not fork Open Hop into a second product. Future carts we already want: PiP panes (YouTube-style miniplayer that stays while you roam the paper), hardware mind-maps (car / TV / radio), security dashboard, mobile spatial companion.",
            "paperBody",
        ),
        banner("12. How it works", "THE STACK"),
        P(
            "Browser: React 19 + Vite 6. PadCanvas, PromptEngineer, MultiPaneBoard, voiceRtc. Server: Node (server/index.mjs), BoardStore, web-search, desk-feed, panes, local-library, ai-orchestrator, computer-runtime, rtc-ice. Around that: Supabase when keys exist; WebContainers + xterm.js in the browser; WebRTC P2P (+ TURN if needed); Kiwix on LAN; later Jev (TypeSafe), Ollama, pre-2019 ZIM, lamp firmware.",
            "paperBody",
        ),
        P(
            "Prompt Engineer path today: src/lib/prompt-map.js (families, ladders, polar math, composePrompt). src/components/PromptEngineer.jsx (seed, SVG map, drag, copy, stretch). PadCanvas (pad-card--prompt-room, world-pixel resize, Stretch/Shrink). App.jsx (demo box Prompts, persist seed as hop://prompts?q=, spawn a doc note). No key required. Tests in tests/prompt-map.test.mjs. Search path is untouched in this birth: searchWeb fans out, interleave by kind, desk chips only when there is no active query.",
            "paperBody",
        ),
        banner("13. Future — make it dope", "DESTINATIONS IN THE BIRTH RECORD"),
        bullets(
            [
                "Jev on every drag — typed route, refuse, score. Geometry still writes the first draft.",
                "Writer on drag — Groq / local Llama rewrites the live prompt while you hold the node.",
                "Pre-2019 Wikipedia dump uploaded to the lamp / mini PC. Last Book becomes the default search when WAN is gone.",
                "Offline voice agent — wake word on the desk, seed-by-speech, Jev as ear.",
                "Offline console / hardware cloud — Open Hop as an appliance. Our internet, our models, our pads.",
                "PiP panes — a YouTube miniplayer that follows you across the paper.",
                "Search that feels like Brave/Yahoo/Google — still mixed, still ours, just better. Separate from Prompt Engineer.",
                "More cartridges — DS-simple personalities, hardware portals, artist kits, lab protocols.",
                "Local agent harness — OpenMOSS planner + Muse conductor + specialist workers, all on the lamp.",
                "Multiple prompt maps at once — blend across boards. A song cart talking to a lab cart.",
            ]
        ),
        banner("14. Getting started", "DO THIS TODAY"),
        bullets(
            [
                "Open https://open-hop-ten.vercel.app/",
                "Pan the paper. Find Prompt Engineer · Seed Map to the right of Hangout. If it is missing, Add a demo box then Prompts.",
                "Type a seed. Drag Tone out. Watch the prompt get hotter.",
                "Drag Tone toward Wild until it says it is blending. Copy. Open as doc.",
                "Hit Stretch. Confirm YouTube (VIDEO) and the lunch picker (FOOD) sit behind the map. Hit Shrink.",
                "Try Voice on Hangout. Try a search for a word you care about — you should get mixed media, not Wikipedia alone.",
                "Open Hop Lab. Read the Last Book preview. Toggle the 2700K glow if you have the lamp.",
            ]
        ),
        P("You now have the birth in your hands.", "call"),
        banner("15. Glossary for two ages", "SAME WORDS, TWO DEPTHS"),
        grid(
            [
                ["Word", "Age 15", "Scientist / artist"],
                [
                    "Temperature",
                    "How spicy the writing is. Farther from the seed, spicier.",
                    "Scalar r in [0,1] selecting a discrete ladder index.",
                ],
                [
                    "Blend",
                    "Two flavors standing close so the prompt tastes like both.",
                    "Inverse-distance weight inside a polar neighborhood of radius 0.38.",
                ],
                [
                    "Cartridge",
                    "A game you slot in.",
                    "A specimen board (specimenId) plus optional lamp personality, loaded without forking the shell.",
                ],
                [
                    "Jev",
                    "The fast friend who only answers small questions.",
                    "TypeSafe System One, typed decision model, sub-second, not generative prose.",
                ],
                [
                    "Last Book",
                    "Wikipedia in a box, from before 2019, plus videos, that works when the wifi dies.",
                    "Kiwix ZIM + local media pack + pre-2019 dump as the retrieval corpus for local models.",
                ],
            ],
            [1.2 * inch, 2.85 * inch, 3.05 * inch],
        ),
        Spacer(1, 16),
        P(
            "Robotic Discipline. Clay paper. Prompt Engineer on the Pad. Jev by TypeSafe when we wire judgment. Lamp Bunny Mini when we want a body. Pre-2019 when we want a library that stays.",
            "call",
        ),
    ]
    return out


def main():
    doc = SimpleDocTemplate(
        str(OUT),
        pagesize=letter,
        leftMargin=0.7 * inch,
        rightMargin=0.7 * inch,
        topMargin=0.55 * inch,
        bottomMargin=0.55 * inch,
        title="The Birth of Open Hop — Getting Started",
        author="Robotic Discipline",
        subject="Open Hop birth paper: Pad, Prompt Engineer, Lamp Bunny Mini, Jev by TypeSafe, pre-2019 Last Book, voice agent",
    )
    doc.build(story(), onFirstPage=draw_page, onLaterPages=draw_page)
    print(f"wrote {OUT}")


if __name__ == "__main__":
    main()
