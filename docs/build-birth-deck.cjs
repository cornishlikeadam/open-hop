// The Birth of Open Hop — 7-page getting-started deck
// Visual language from entertainment_creative_pitch_deck (toy hardware / clay arcade)
const pptxgen = require("pptxgenjs");
const path = require("path");

const pres = new pptxgen();
pres.defineLayout({ name: "CUSTOM_20x11", width: 20, height: 11.25 });
pres.layout = "CUSTOM_20x11";
pres.author = "Robotic Discipline";
pres.title = "The Birth of Open Hop";
pres.subject = "Getting started: Pad, Prompt Engineer, Lamp Bunny Mini, Jev by TypeSafe, pre-2019, voice";

const C = {
  cream: "F5EFE2",
  sand: "EBE3D2",
  dark: "141210",
  red: "E03C31",
  yellow: "EAB308",
  blue: "2563EB",
  green: "1C7C54",
  white: "FFFDF9",
  muted: "696055",
  ink2: "3F3932",
};

const FONT = "Arial";

function addBrick(slide, x, y, w, h, color) {
  slide.addShape(pres.shapes.ROUNDED_RECTANGLE, {
    x, y, w, h, fill: { color }, line: { type: "none" }, rectRadius: Math.min(w, h) * 0.08,
  });
  const s = w * 0.27;
  const positions = [
    [0.215, -0.130],
    [0.631, -0.057],
    [0.163, 0.326],
    [0.579, 0.399],
  ];
  for (const [fx, fy] of positions) {
    slide.addShape(pres.shapes.OVAL, {
      x: x + w * fx, y: y + h * fy, w: s, h: s,
      fill: { color }, line: { type: "none" },
    });
  }
}

function addSlideHeader(slide, label, labelColor = C.dark) {
  slide.addShape(pres.shapes.OVAL, {
    x: 1.25, y: 1.145, w: 0.146, h: 0.146,
    fill: { color: labelColor }, line: { type: "none" },
  });
  slide.addText(label, {
    x: 1.542, y: 1.033, w: 10.0, h: 0.4,
    fontFace: FONT, fontSize: 16, bold: true, color: labelColor,
    align: "left", valign: "middle", margin: 0,
  });
}

function addFooter(slide, pageNum, textColor = C.dark) {
  slide.addText("THE BIRTH OF OPEN HOP  ·  ROBOTIC DISCIPLINE", {
    x: 1.25, y: 10.55, w: 12.0, h: 0.367,
    fontFace: FONT, fontSize: 12, color: textColor, align: "left", valign: "middle", margin: 0,
  });
  slide.addText(`${String(pageNum).padStart(2, "0")} / 07`, {
    x: 16.8, y: 10.55, w: 2.0, h: 0.367,
    fontFace: FONT, fontSize: 12, color: textColor, align: "right", valign: "middle", margin: 0,
  });
}

function card(slide, x, y, w, h, fill, title, body, titleColor = C.dark) {
  slide.addShape(pres.shapes.ROUNDED_RECTANGLE, {
    x, y, w, h,
    fill: { color: fill },
    line: { color: C.dark, width: 1.5 },
    rectRadius: 0.08,
  });
  slide.addText(title, {
    x: x + 0.18, y: y + 0.14, w: w - 0.36, h: 0.38,
    fontFace: FONT, fontSize: 15, bold: true, color: titleColor, margin: 0,
  });
  slide.addText(body, {
    x: x + 0.18, y: y + 0.52, w: w - 0.36, h: h - 0.68,
    fontFace: FONT, fontSize: 13, color: C.ink2, margin: 0, valign: "top",
  });
}

// ======================================================================
// SLIDE 1 — COVER
// ======================================================================
{
  const s = pres.addSlide();
  s.background = { color: C.cream };
  addBrick(s, 17.55, -0.15, 1.9, 1.5, C.red);
  addBrick(s, 18.55, 1.35, 1.7, 1.35, C.yellow);
  addBrick(s, 16.85, 0.85, 1.35, 1.05, C.blue);
  addBrick(s, 18.15, 2.55, 1.15, 0.9, C.green);

  s.addShape(pres.shapes.RECTANGLE, {
    x: 1.25, y: 1.25, w: 7.4, h: 0.55,
    fill: { color: C.dark }, line: { type: "none" },
  });
  s.addShape(pres.shapes.OVAL, {
    x: 1.48, y: 1.43, w: 0.16, h: 0.16,
    fill: { color: C.yellow }, line: { type: "none" },
  });
  s.addText("GETTING STARTED  ·  LAMP BUNNY MINI UNIVERSE", {
    x: 1.78, y: 1.32, w: 6.7, h: 0.4,
    fontFace: FONT, fontSize: 14, bold: true, color: C.yellow, margin: 0, valign: "middle",
  });

  s.addText("THE BIRTH", {
    x: 1.25, y: 2.05, w: 15.6, h: 1.7,
    fontFace: FONT, fontSize: 72, bold: true, color: C.dark, margin: 0,
  });
  s.addText("OF OPEN HOP", {
    x: 1.25, y: 3.6, w: 15.6, h: 1.7,
    fontFace: FONT, fontSize: 72, bold: true, color: C.red, margin: 0,
  });

  s.addText([
    { text: "A pad of live computers. Prompt Engineer on the paper. ", options: {} },
    { text: "Jev by TypeSafe", options: { bold: true } },
    { text: " for judgment. Pre-2019 Last Book. Voice on the desk. Cartridges like a DS.", options: {} },
  ], {
    x: 1.25, y: 5.55, w: 14.5, h: 0.9,
    fontFace: FONT, fontSize: 20, color: C.ink2, margin: 0,
  });

  const chips = [
    [C.red, "PROMPT ENGINEER"],
    [C.blue, "LAMP BUNNY MINI"],
    [C.green, "JEV · TYPESAFE"],
    [C.yellow, "PRE-2019 BOOK"],
  ];
  chips.forEach(([color, label], i) => {
    const x = 1.25 + i * 3.7;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, {
      x, y: 6.8, w: 3.45, h: 0.7,
      fill: { color }, line: { type: "none" }, rectRadius: 0.06,
    });
    s.addText(label, {
      x, y: 6.8, w: 3.45, h: 0.7,
      fontFace: FONT, fontSize: 13, bold: true,
      color: color === C.yellow ? C.dark : C.white,
      align: "center", valign: "middle", margin: 0,
    });
  });

  s.addText("Written so a 15-year-old can finish it. Useful to a scientist or an artist. Prompt the paper bigger later.", {
    x: 1.25, y: 7.8, w: 14, h: 0.5,
    fontFace: FONT, fontSize: 14, italic: true, color: C.muted, margin: 0,
  });
  s.addText("open-hop-ten.vercel.app", {
    x: 1.25, y: 8.4, w: 10, h: 0.4,
    fontFace: FONT, fontSize: 16, bold: true, color: C.dark, margin: 0,
  });
  addFooter(s, 1);
}

// ======================================================================
// SLIDE 2 — THE PAD
// ======================================================================
{
  const s = pres.addSlide();
  s.background = { color: C.cream };
  addSlideHeader(s, "01  THE PAD IS THE PRODUCT");
  s.addText("Clay paper that holds live computers.", {
    x: 1.25, y: 1.55, w: 16, h: 0.55,
    fontFace: FONT, fontSize: 28, bold: true, color: C.dark, margin: 0,
  });

  const pads = [
    [C.red, "PAPER", "Dot-grid clay field. Pan every way. Zoom 0.32–1.5. Phone keeps the same sideways map."],
    [C.blue, "BOXES", "YouTube, Hangout, Terminal, FOOD, Inspo, Prompt Engineer. Each one is a mini-computer."],
    [C.green, "STRETCH", "Prompt Engineer grows over the paper. VIDEO and FOOD stay behind it. X shrinks."],
    [C.yellow, "HOP://", "hop://prompts?q=love is a seeded map. hop://search is mix. hop://hangout-live is voice."],
  ];
  pads.forEach(([color, title, body], i) => {
    const x = 1.25 + (i % 2) * 8.7;
    const y = 2.3 + Math.floor(i / 2) * 3.5;
    s.addShape(pres.shapes.RECTANGLE, {
      x, y, w: 0.18, h: 3.2, fill: { color }, line: { type: "none" },
    });
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, {
      x: x + 0.18, y, w: 8.2, h: 3.2,
      fill: { color: C.white }, line: { color: C.dark, width: 1.25 }, rectRadius: 0.06,
    });
    s.addText(title, {
      x: x + 0.5, y: y + 0.25, w: 7.6, h: 0.5,
      fontFace: FONT, fontSize: 20, bold: true, color: C.dark, margin: 0,
    });
    s.addText(body, {
      x: x + 0.5, y: y + 0.9, w: 7.6, h: 1.9,
      fontFace: FONT, fontSize: 16, color: C.ink2, margin: 0,
    });
  });
  addFooter(s, 2);
}

// ======================================================================
// SLIDE 3 — FEATURE ATLAS
// ======================================================================
{
  const s = pres.addSlide();
  s.background = { color: C.cream };
  addSlideHeader(s, "02  FEATURE ATLAS  ·  WHAT EXISTS AT BIRTH");
  s.addText("The inventory. Prompt Engineer is the new particular board. Search stays mixed.", {
    x: 1.25, y: 1.5, w: 17, h: 0.4,
    fontFace: FONT, fontSize: 16, italic: true, color: C.ink2, margin: 0,
  });

  const feats = [
    ["Mix search", "Keyless fan-in. Video, articles, shop, books, news. Wikipedia cannot fill the page."],
    ["Desk chips", "This month on the desk. Hidden during a query. No Special: junk."],
    ["YouTube", "Live embed. Ask AI. Keep playing. Six on-screen max."],
    ["Hangout", "Free WebRTC voice. Stranger 3+3. Pro FaceTime gated."],
    ["Terminal", "Real xterm.js + WebContainers. Type ls."],
    ["FOOD", "Group cart, split, budget helper."],
    ["Multi-pane", "Up to 15 panes. Approve, then add. Frame-check first."],
    ["Study + Profiles", "Invite rooms. Clickable @handle libraries."],
    ["Hop Lab", "20-slot rack, skills, 2700K glow, Last Book preview."],
    ["Calls", "WebRTC + STUN + optional Cloudflare TURN."],
    ["Local library", "Captioned study video + Kiwix snapshot."],
    ["AI inside a box", "Screen-aware helper. Local composer always. Keys later."],
  ];
  feats.forEach(([title, body], i) => {
    const col = i % 4;
    const row = Math.floor(i / 4);
    const x = 1.25 + col * 4.5;
    const y = 2.1 + row * 2.55;
    card(s, x, y, 4.3, 2.35, C.white, title, body);
  });
  addFooter(s, 3);
}

// ======================================================================
// SLIDE 4 — PROMPT ENGINEER
// ======================================================================
{
  const s = pres.addSlide();
  s.background = { color: C.dark };
  addSlideHeader(s, "03  PROMPT ENGINEER  ·  THE JOB ON PAPER", C.yellow);
  s.addText("Type a seed. Drag families. Heat is distance. Blend is closeness.", {
    x: 1.25, y: 1.5, w: 17, h: 0.5,
    fontFace: FONT, fontSize: 22, bold: true, color: C.white, margin: 0,
  });

  const steps = [
    ["1", "SEED", "One word in the middle. love. photosynthesis. clay lamp."],
    ["2", "FAMILIES", "6: Tone, Audience, Format, Constraints, Wild, Length. 8 adds Stakes + Voice."],
    ["3", "HEAT", "Drag away from center. Radius 0..1 picks a 5-rung ladder. Farther is hotter."],
    ["4", "BLEND", "Drag toward another node. Distance < 0.38 mixes families. The prompt names the %."],
    ["5", "HAND OFF", "Copy, or Open as doc onto the Pad. Paste into ChatGPT, a helper, a friend."],
    ["6", "STRETCH", "The map grows over VIDEO / FOOD. Corner handle resizes. Shrink / X collapses."],
  ];
  steps.forEach(([n, title, body], i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const x = 1.25 + col * 5.9;
    const y = 2.2 + row * 3.7;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, {
      x, y, w: 5.6, h: 3.4,
      fill: { color: "1C1A18" }, line: { color: "3A3530", width: 1.25 }, rectRadius: 0.08,
    });
    s.addText(n, {
      x: x + 0.25, y: y + 0.2, w: 1.0, h: 0.6,
      fontFace: FONT, fontSize: 28, bold: true, color: C.yellow, margin: 0,
    });
    s.addText(title, {
      x: x + 1.2, y: y + 0.28, w: 4.0, h: 0.5,
      fontFace: FONT, fontSize: 18, bold: true, color: C.white, margin: 0, valign: "middle",
    });
    s.addText(body, {
      x: x + 0.25, y: y + 1.05, w: 5.1, h: 2.0,
      fontFace: FONT, fontSize: 16, color: "DDD6C8", margin: 0,
    });
  });
  addFooter(s, 4, C.sand);
}

// ======================================================================
// SLIDE 5 — LAMP + CARTRIDGES
// ======================================================================
{
  const s = pres.addSlide();
  s.background = { color: C.cream };
  addSlideHeader(s, "04  LAMP BUNNY MINI  ·  CARTRIDGES");
  s.addText("The lamp is a body. Carts slot in like a DS / PSP / Pokémon.", {
    x: 1.25, y: 1.5, w: 17, h: 0.5,
    fontFace: FONT, fontSize: 24, bold: true, color: C.dark, margin: 0,
  });

  s.addShape(pres.shapes.ROUNDED_RECTANGLE, {
    x: 1.25, y: 2.2, w: 8.4, h: 7.6,
    fill: { color: C.white }, line: { color: C.dark, width: 1.5 }, rectRadius: 0.08,
  });
  s.addText("HOW TO CONNECT MINI BUNNY", {
    x: 1.5, y: 2.4, w: 8.0, h: 0.4,
    fontFace: FONT, fontSize: 14, bold: true, color: C.red, margin: 0,
  });
  s.addText([
    { text: "1. Open the Pad in any browser. Nothing to pair.", options: { breakLine: true } },
    { text: "2. Put Lamp Bunny Mini on the same local network.", options: { breakLine: true } },
    { text: "3. Hop Lab → 2700K glow, 4-DOF ears, consent-first memory.", options: { breakLine: true } },
    { text: "4. KIWIX_BASE_URL = http://lamp-bunny.local:8080 for Last Book on LAN.", options: { breakLine: true } },
    { text: "5. Personality carts (future) switch Voice + ears + glow together.", options: {} },
  ], {
    x: 1.5, y: 3.0, w: 7.9, h: 4.4,
    fontFace: FONT, fontSize: 16, color: C.ink2, margin: 0, paraSpaceAfter: 10,
  });
  s.addText("The lamp is not a mascot. It is light, motion, local storage, later a microphone.", {
    x: 1.5, y: 8.3, w: 7.9, h: 1.1,
    fontFace: FONT, fontSize: 15, italic: true, color: C.muted, margin: 0,
  });

  const carts = [
    [C.red, "TOOL CARTS", "Prompt Engineer, Terminal, Study Coach, prices pane, radio tree."],
    [C.blue, "WORLD CARTS", "YouTube desk, hangout, shared study room. Each board is a computer."],
    [C.green, "PERSONALITY", "Lab partner. Director in rehearsal. Patient teacher. Slot it; the lamp follows."],
  ];
  carts.forEach(([color, title, body], i) => {
    const y = 2.2 + i * 2.55;
    s.addShape(pres.shapes.RECTANGLE, {
      x: 10.0, y, w: 0.18, h: 2.35, fill: { color }, line: { type: "none" },
    });
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, {
      x: 10.18, y, w: 8.5, h: 2.35,
      fill: { color: C.white }, line: { color: C.dark, width: 1.25 }, rectRadius: 0.06,
    });
    s.addText(title, {
      x: 10.55, y: y + 0.25, w: 7.9, h: 0.45,
      fontFace: FONT, fontSize: 18, bold: true, color: C.dark, margin: 0,
    });
    s.addText(body, {
      x: 10.55, y: y + 0.8, w: 7.9, h: 1.2,
      fontFace: FONT, fontSize: 15, color: C.ink2, margin: 0,
    });
  });
  addFooter(s, 5);
}

// ======================================================================
// SLIDE 6 — JEV + PRE-2019 + VOICE
// ======================================================================
{
  const s = pres.addSlide();
  s.background = { color: C.cream };
  addSlideHeader(s, "05  JEV  ·  PRE-2019  ·  VOICE AGENT  ·  LAST BOOK");
  s.addText("Say it right: Jev, by TypeSafe. Not Grok. Not Groq.", {
    x: 1.25, y: 1.5, w: 17, h: 0.5,
    fontFace: FONT, fontSize: 24, bold: true, color: C.red, margin: 0,
  });

  const blocks = [
    [C.blue, "JEV · TYPESAFE SYSTEM ONE", "Decision-only. Typed Choice / Score / Noul. 70–500 ms. Cheap enough for every drag. Geometry writes the prompt. Jev routes, scores, refuses. A writer model (optional) rewrites sentences. Jev does not write the essay. Jev judges."],
    [C.yellow, "PRE-2019  /  THE LAST BOOK", "Wikipedia dump from before 2019, hashed and mirrored. Kiwix on the lamp. Bundled science ZIMs + captioned study video already ship. When WAN dies, this is search. Frozen corpus for local models that does not mutate overnight."],
    [C.green, "VOICE AGENT", "Now: free WebRTC voice, avatars, Stranger 3+3, Pro FaceTime gated. Next: wake on the desk. “Seed photosynthesis, heat wild.” Offline once Last Book + a local model sit on the hardware. Jev as the fast ear."],
    [C.red, "OFFLINE CONSOLE", "Open Hop as a machine you own. Local models, local dump, local voice, local pads. The public site is a window. The hardware cloud is a lamp, a mini PC, a rack in a garage — our cloud."],
  ];
  blocks.forEach(([color, title, body], i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = 1.25 + col * 8.85;
    const y = 2.2 + row * 3.85;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, {
      x, y, w: 8.55, h: 3.6,
      fill: { color: C.white }, line: { color: C.dark, width: 1.5 }, rectRadius: 0.08,
    });
    s.addShape(pres.shapes.RECTANGLE, {
      x, y, w: 8.55, h: 0.12, fill: { color }, line: { type: "none" },
    });
    s.addText(title, {
      x: x + 0.3, y: y + 0.35, w: 8.0, h: 0.5,
      fontFace: FONT, fontSize: 16, bold: true, color: C.dark, margin: 0,
    });
    s.addText(body, {
      x: x + 0.3, y: y + 1.0, w: 8.0, h: 2.3,
      fontFace: FONT, fontSize: 15, color: C.ink2, margin: 0,
    });
  });
  addFooter(s, 6);
}

// ======================================================================
// SLIDE 7 — FUTURE + START
// ======================================================================
{
  const s = pres.addSlide();
  s.background = { color: C.cream };
  addSlideHeader(s, "06  MAKE IT DOPE  ·  THEN DO THIS TODAY");
  s.addText("Destinations in the birth record. Then seven moves on the live Pad.", {
    x: 1.25, y: 1.5, w: 17, h: 0.45,
    fontFace: FONT, fontSize: 20, bold: true, color: C.dark, margin: 0,
  });

  const future = [
    "Jev on every drag",
    "Writer on drag (Groq / Ollama)",
    "Pre-2019 dump on the lamp",
    "Offline voice agent",
    "Hardware cloud / our internet",
    "PiP panes like YouTube miniplayer",
    "Search that feels like Brave",
    "More cartridges + local harness",
  ];
  future.forEach((label, i) => {
    const col = i % 4;
    const row = Math.floor(i / 4);
    const x = 1.25 + col * 4.5;
    const y = 2.15 + row * 1.15;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, {
      x, y, w: 4.3, h: 1.0,
      fill: { color: C.dark }, line: { type: "none" }, rectRadius: 0.06,
    });
    s.addText(label, {
      x, y, w: 4.3, h: 1.0,
      fontFace: FONT, fontSize: 14, bold: true, color: C.yellow,
      align: "center", valign: "middle", margin: 0,
    });
  });

  const start = [
    ["1", "Open open-hop-ten.vercel.app"],
    ["2", "Find Prompt Engineer right of Hangout (or Add a demo box → Prompts)"],
    ["3", "Type a seed. Drag Tone out. Watch it get hotter."],
    ["4", "Drag Tone toward Wild until it blends. Copy. Open as doc."],
    ["5", "Stretch. VIDEO and FOOD sit behind. Shrink."],
    ["6", "Try Voice. Search a word you care about — mixed media, not Wiki alone."],
    ["7", "Hop Lab: Last Book preview. 2700K glow if you have the lamp."],
  ];
  start.forEach(([n, label], i) => {
    const y = 4.65 + i * 0.72;
    s.addShape(pres.shapes.OVAL, {
      x: 1.25, y, w: 0.48, h: 0.48,
      fill: { color: C.red }, line: { type: "none" },
    });
    s.addText(n, {
      x: 1.25, y, w: 0.48, h: 0.48,
      fontFace: FONT, fontSize: 14, bold: true, color: C.white,
      align: "center", valign: "middle", margin: 0,
    });
    s.addText(label, {
      x: 1.9, y, w: 16.5, h: 0.48,
      fontFace: FONT, fontSize: 16, color: C.dark, valign: "middle", margin: 0,
    });
  });
  addFooter(s, 7);
}

const out = path.join(__dirname, "The-Birth-of-Open-Hop-Deck.pptx");
pres.writeFile({ fileName: out }).then(() => {
  console.log("wrote", out);
});
