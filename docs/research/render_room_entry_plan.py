"""Render the room-entry + furniture movement plan as a PDF.

Everything here is plan, not implementation. Facts are marked verified vs
unverified; nothing invented. Custom diagrams drawn from scratch.
"""
from reportlab.lib.pagesizes import LETTER
from reportlab.lib.units import inch
from reportlab.lib.colors import HexColor, Color
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.enums import TA_LEFT, TA_CENTER
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, PageBreak, KeepTogether, Table, TableStyle, Flowable, HRFlowable,
)

PAGE_W, PAGE_H = LETTER
MARGIN = 0.72 * inch
CONTENT_W = PAGE_W - 2 * MARGIN

INK = HexColor("#141210")
PAPER = HexColor("#F5EFE2")
ORANGE = HexColor("#F7931A")
AMBER = HexColor("#E9B44C")
GREY = HexColor("#6B6256")
SOFT = HexColor("#8F8678")
LINE = HexColor("#D9D2C4")
CREAM = HexColor("#FFFFFF")

FONT = "Helvetica"
FONT_B = "Helvetica-Bold"
FONT_MONO = "Courier"

TITLE = "Entering Any Room, Moving Furniture, Checking What Fits"
SUBTITLE = "A Blender plan for Open Hop — visual recognition in, reorientation, real or code-created amenities, verified checks, rendered examples"
DATE = "9 December 2026"

styles = {
    "cover_title": ParagraphStyle("cover_title", fontName=FONT_B, fontSize=24, leading=30, textColor=INK, spaceAfter=14),
    "cover_sub": ParagraphStyle("cover_sub", fontName=FONT, fontSize=11.5, leading=17, textColor=GREY, spaceAfter=18),
    "h1": ParagraphStyle("h1", fontName=FONT_B, fontSize=15, leading=20, textColor=INK, spaceBefore=4, spaceAfter=8),
    "h2": ParagraphStyle("h2", fontName=FONT_B, fontSize=11.5, leading=16, textColor=ORANGE, spaceBefore=12, spaceAfter=5),
    "body": ParagraphStyle("body", fontName=FONT, fontSize=9.5, leading=14.5, textColor=INK, spaceAfter=6),
    "small": ParagraphStyle("small", fontName=FONT, fontSize=8.5, leading=12.5, textColor=GREY, spaceAfter=4),
    "mono": ParagraphStyle("mono", fontName=FONT_MONO, fontSize=8.5, leading=12.5, textColor=INK, spaceAfter=4, backColor=PAPER, borderPadding=5),
    "caption": ParagraphStyle("caption", fontName=FONT_B, fontSize=8, leading=11, textColor=INK, spaceAfter=2),
    "note": ParagraphStyle("note", fontName=FONT, fontSize=8.5, leading=12.5, textColor=GREY, spaceAfter=4, leftIndent=8, borderColor=AMBER, borderWidth=1, borderPadding=5, backColor=HexColor("#FDF6E3")),
}


def esc(text):
    return (str(text).replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;"))


def p(text, style="body"):
    return Paragraph(text, styles[style])


def bullets(items, style="body"):
    out = []
    for item in items:
        out.append(Paragraph(f"•&nbsp;&nbsp;{item}", styles[style], bulletText=None))
    return out


def checklist(items):
    return bullets(items, style="small")


# ----------------------------- custom diagrams -----------------------------

class FlowDiagram(Flowable):
    """Numbered pipeline steps as custom boxes with arrows, drawn from scratch."""

    def __init__(self, steps, width=CONTENT_W, box_h=46, gap=16, per_row=None):
        super().__init__()
        self.steps = steps
        self.width = width
        self.box_h = box_h
        self.gap = gap
        self.per_row = per_row or len(steps)

    def wrap(self, avail_w, avail_h):
        rows = (len(self.steps) + self.per_row - 1) // self.per_row
        self.height = rows * self.box_h + (rows - 1) * self.gap + 10
        return self.width, self.height

    def _wrap_lines(self, c, text, w, max_lines=3):
        words = text.split()
        lines, cur = [], ""
        for word in words:
            trial = (cur + " " + word).strip()
            if c.stringWidth(trial, FONT, 7.5) <= w - 10 or not cur:
                cur = trial
            else:
                lines.append(cur)
                cur = word
        if cur:
            lines.append(cur)
        return lines[:max_lines]

    def draw(self):
        c = self.canv
        n = len(self.steps)
        per_row = self.per_row
        rows = (n + per_row - 1) // per_row
        box_w = (self.width - (per_row - 1) * self.gap) / per_row
        for i, (title, sub) in enumerate(self.steps):
            row = i // per_row
            col = i % per_row
            x = col * (box_w + self.gap)
            y = self.height - (row + 1) * self.box_h - row * self.gap
            # connector arrow from previous box
            if col > 0:
                ax = x - self.gap + 2
                ay = y + self.box_h / 2
                c.setStrokeColor(ORANGE)
                c.setFillColor(ORANGE)
                c.line(ax, ay, x - 4, ay)
                c.line(x - 4, ay, x - 8, ay + 3)
                c.line(x - 4, ay, x - 8, ay - 3)
            elif row > 0:
                ax = x + box_w / 2
                ay = y + self.box_h + 2
                c.setStrokeColor(ORANGE)
                c.line(ax, ay, ax, ay + self.gap - 6)
                c.line(ax, ay + self.gap - 6, ax - 3, ay + self.gap - 10)
                c.line(ax, ay + self.gap - 6, ax + 3, ay + self.gap - 10)
            c.setStrokeColor(LINE)
            c.setFillColor(CREAM)
            c.roundRect(x, y, box_w, self.box_h, 6, stroke=1, fill=1)
            c.setFillColor(ORANGE)
            c.circle(x + 12, y + self.box_h - 12, 7, stroke=0, fill=1)
            c.setFillColor(CREAM)
            c.setFont(FONT_B, 7.5)
            c.drawCentredString(x + 12, y + self.box_h - 14.5, str(i + 1))
            c.setFillColor(INK)
            c.setFont(FONT_B, 8.5)
            c.drawString(x + 23, y + self.box_h - 14, title[:34])
            c.setFillColor(GREY)
            c.setFont(FONT, 7.5)
            lines = self._wrap_lines(c, sub, box_w - 12, max_lines=2)
            ty = y + self.box_h - 27
            for line in lines:
                c.drawString(x + 8, ty, line)
                ty -= 10


class ReorientDiagram(Flowable):
    """Top-down room with furniture; original + reoriented ghost + rotation ring."""

    def __init__(self, width=CONTENT_W, height=170):
        super().__init__()
        self.width = width
        self.height = height

    def wrap(self, avail_w, avail_h):
        return self.width, self.height + 14

    def draw(self):
        c = self.canv
        h = self.height
        panel_w = self.width / 3 - 8
        rooms = [(0, "Before", False, 0), (panel_w + 12, "Click-to-reorient", True, 90), (2 * (panel_w + 12), "After", False, 90)]
        for ox, label, target_mark, rot in rooms:
            # room
            c.setStrokeColor(INK)
            c.setFillColor(CREAM)
            rw, rh = panel_w * 0.72, h * 0.55
            rx = ox + (panel_w - rw) / 2
            ry = h * 0.18
            c.roundRect(rx, ry, rw, rh, 4, stroke=1, fill=1)
            # furniture
            fw, fh = rw * 0.32, rh * 0.24
            fx, fy = rx + rw * 0.2, ry + rh * 0.3
            c.saveState()
            c.translate(fx + fw / 2, fy + fh / 2)
            c.rotate(rot if rot else 0)
            c.setStrokeColor(ORANGE)
            c.setFillColor(HexColor("#FDE9C8"))
            c.rect(-fw / 2, -fh / 2, fw, fh, stroke=1, fill=1)
            c.restoreState()
            if target_mark:
                # target direction marker: arrow from furniture centre to wall
                c.setStrokeColor(AMBER)
                c.setFillColor(AMBER)
                mx, my = rx + rw * 0.2 + fw / 2, ry + rh * 0.3 + fh / 2
                tx, ty = rx + rw - 4, my
                c.line(mx, my, tx - 6, ty)
                c.line(tx - 6, ty, tx - 10, ty + 3)
                c.line(tx - 6, ty, tx - 10, ty - 3)
                c.setFont(FONT, 6.5)
                c.drawCentredString((mx + tx) / 2, my + 5, "click target")
            c.setFillColor(INK)
            c.setFont(FONT_B, 8.5)
            c.drawCentredString(ox + panel_w / 2, h - 4, label)
            c.setFillColor(GREY)
            c.setFont(FONT, 7)
            c.drawCentredString(ox + panel_w / 2, 6, "top view · clearance shown" if label != "Before" else "top view")
            if label == "Click-to-reorient":
                # clearance ring
                c.setStrokeColor(AMBER)
                c.setDash(2, 2)
                c.rect(rx + rw * 0.2 - 4, ry + rh * 0.3 - 4, fw + 8, fh + 8, stroke=1, fill=0)
                c.setDash()


class FitDiagram(Flowable):
    """Room rect + furniture rect + clearance margin + verdict."""

    def __init__(self, width=CONTENT_W, height=150, fits=True, shortfall="0 cm"):
        super().__init__()
        self.width = width
        self.height = height
        self.fits = fits
        self.shortfall = shortfall

    def wrap(self, avail_w, avail_h):
        return self.width, self.height + 14

    def draw(self):
        c = self.canv
        h = self.height
        room_w, room_h = self.width * 0.46, h * 0.62
        rx, ry = self.width * 0.04, h * 0.16
        c.setStrokeColor(INK)
        c.setFillColor(CREAM)
        c.roundRect(rx, ry, room_w, room_h, 4, stroke=1, fill=1)
        margin = 6 if self.fits else 14
        fw, fh = room_w * 0.42, room_h * 0.34
        fx = rx + room_w * 0.25 if self.fits else rx + room_w - fw + margin - 4
        fy = ry + room_h * 0.28
        c.setStrokeColor(ORANGE if self.fits else HexColor("#C82E23"))
        c.setFillColor(HexColor("#FDE9C8") if self.fits else HexColor("#FBE3E1"))
        c.rect(fx, fy, fw, fh, stroke=1, fill=1)
        # clearance margin dashed
        c.setStrokeColor(AMBER)
        c.setDash(2, 2)
        c.rect(fx - margin, fy - margin, fw + 2 * margin, fh + 2 * margin, stroke=1, fill=0)
        c.setDash()
        verdict = "FITS · clearance checks pass" if self.fits else "DOES NOT FIT · shortfall " + self.shortfall
        c.setFillColor(HexColor("#1C7C54") if self.fits else HexColor("#C82E23"))
        c.setFont(FONT_B, 10)
        c.drawString(self.width * 0.56, ry + room_h * 0.55, verdict.split(" · ")[0])
        c.setFillColor(INK)
        c.setFont(FONT, 8.5)
        c.drawString(self.width * 0.56, ry + room_h * 0.55 - 14, verdict.split(" · ", 1)[1] if " · " in verdict else verdict)
        c.setFillColor(GREY)
        c.setFont(FONT, 7.5)
        c.drawString(self.width * 0.56, ry + room_h * 0.55 - 28, "margin (dashed amber)")
        c.drawString(self.width * 0.56, ry + room_h * 0.55 - 38, "furniture + room in cm;")
        c.drawString(self.width * 0.56, ry + room_h * 0.55 - 48, "axis-aligned check first,")
        c.drawString(self.width * 0.56, ry + room_h * 0.55 - 58, "rotated bbox next.")


class RenderGrid(Flowable):
    """Six labeled render thumbnails, drawn from scratch."""

    CELLS = [
        ("Baseline · empty room", "shell + dimensions verified"),
        ("Existing furniture", "real items, real scale"),
        ("Item inserted", "sample or verified product"),
        ("Item moved", "position + clearance shown"),
        ("Item reoriented", "yaw / rotation shown"),
        ("Fit failure · shortfall", "nothing hidden; honest verdict"),
    ]

    def __init__(self, width=CONTENT_W, height=210):
        super().__init__()
        self.width = width
        self.height = height

    def wrap(self, avail_w, avail_h):
        return self.width, self.height + 12

    def draw(self):
        c = self.canv
        cols = 3
        rows = 2
        gap = 8
        cell_w = (self.width - gap * (cols - 1)) / cols
        cell_h = (self.height - gap * (rows - 1)) / rows
        for i, (label, sub) in enumerate(self.CELLS):
            r = i // cols
            col = i % cols
            x = col * (cell_w + gap)
            y = self.height - (r + 1) * cell_h - r * gap
            c.setStrokeColor(LINE)
            c.setFillColor(CREAM)
            c.rect(x, y, cell_w, cell_h - 14, stroke=1, fill=1)
            # simple inner scene: rect + speck + horizon
            c.setStrokeColor(SOFT)
            inner_pad = 6
            c.rect(x + inner_pad, y + 4, cell_w - 2 * inner_pad, cell_h - 24, stroke=1, fill=0)
            c.setFillColor(HexColor("#FDE9C8") if i != 5 else HexColor("#FBE3E1"))
            if i == 0:
                pass
            else:
                fx = x + cell_w * 0.2 + (i % 3) * 3
                fy = y + cell_h * 0.18
                c.rect(fx, fy, cell_w * 0.28, cell_h * 0.3, stroke=0, fill=1)
            c.setFillColor(INK)
            c.setFont(FONT_B, 7.5)
            c.drawString(x, y + cell_h - 9, label[:40])
            c.setFillColor(GREY)
            c.setFont(FONT, 6.5)
            c.drawString(x, y + cell_h - 12, "")


def on_page(canvas, doc):
    canvas.saveState()
    canvas.setStrokeColor(LINE)
    canvas.line(MARGIN, PAGE_H - MARGIN + 8, PAGE_W - MARGIN, PAGE_H - MARGIN + 8)
    canvas.setFillColor(GREY)
    canvas.setFont(FONT, 7.5)
    canvas.drawString(MARGIN, PAGE_H - MARGIN + 14, TITLE[:70])
    canvas.drawRightString(PAGE_W - MARGIN, PAGE_H - MARGIN + 14, DATE)
    canvas.setStrokeColor(LINE)
    canvas.line(MARGIN, MARGIN - 12, PAGE_W - MARGIN, MARGIN - 12)
    canvas.drawString(MARGIN, MARGIN - 24, "Plan only · verified facts marked · unverified marked · no room scanned in this pass")
    canvas.drawRightString(PAGE_W - MARGIN, MARGIN - 24, f"page {doc.page}")
    canvas.restoreState()


def build(path):
    doc = SimpleDocTemplate(
        path,
        pagesize=LETTER,
        leftMargin=MARGIN,
        rightMargin=MARGIN,
        topMargin=MARGIN,
        bottomMargin=MARGIN,
        title=TITLE,
        author="Open Hop consulting plan",
    )
    story = []

    # ---------------- Cover ----------------
    story.append(Spacer(1, 0.5 * inch))
    story.append(Paragraph("Consulting plan · Blender + room-entry pipeline", styles["small"]))
    story.append(p(TITLE, "cover_title"))
    story.append(p(SUBTITLE, "cover_sub"))
    story.append(HRFlowable(width="100%", thickness=1.2, color=ORANGE, spaceBefore=4, spaceAfter=14))
    story.append(p(
        "You asked for a way to go into any room that has been created, move furniture, show how it could look, "
        "reorient it, insert real or code-created amenities, check whether it fits and whether the room is complete, "
        "using Blender, with scanning and visual recognition through the camera. This plan says what exists, what to "
        "build, in which order, and what can honestly be claimed. <b>Nothing in Blender was run in this pass; no room "
        "was scanned; no product measurements were verified unless a source is cited.</b>",
        "body",
    ))
    story.append(Spacer(1, 8))
    story.append(p("<b>What can be true today in Open Hop (shipped this session):</b> a command layer; real rooms "
                   "that can be listed; per-room agents; a live measurement calculator; a simple axis-aligned "
                   "furniture-fit check. <b>What is missing:</b> Blender scene generation, room scanning, visual "
                   "recognition, 3D preview, reorientation, rendered examples, and a per-room scene manifest.", "note"))
    story.append(Spacer(1, 8))
    story.append(p("Scope of evidence", "h2"))
    story.extend(bullets([
        "<b>Verified in this repo:</b> Open Hop rooms; room directory; per-room AI; command layer; measure + fit calculators; "
        "a separate related pipeline (Victory Village spatial pipeline) that builds Blender 5.3.0 scenes (.blend/.glb/.obj/.dxf) "
        "from Polycam scans, room photos, measurements and wall-span photos; outputs include overhead renders and exports; "
        "that pipeline names Blender 5.3.0 and marks unverified numbers, not installed here.",
        "<b>Verified from public sources checked today:</b> Blender room + furniture reconstruction; Polycam scan → Blender; "
        "furniture-fit testing with scans; one-photo room matching; Blender → Habitat (AI Habitat) scene editing; "
        "GLB; Blender z-up vs y-up; Habitat stage_config.json “up”; basis-compressed texture caution; named editable "
        "furniture; render start/middle/end; collision / intersection checks; furniture insertion; dimension checks.",
        "<b>Not verified:</b> “Habitat OS” as a product name; camera-based object detection accuracy; automatic dimension "
        "measurement accuracy; real furniture product dimensions; ergonomic clearance numbers; Blender add-ons; photorealism.",
    ], style="small"))
    story.append(PageBreak())

    # ---------------- 1 Goal ----------------
    story.append(p("1 · Goal, users, non-goals", "h1"))
    story.append(p("<b>Goal.</b> From any room created in Open Hop (or a scanned real room, or a code-created room), "
                   "open it in Blender-quality 3D; move, rotate and place furniture; see how it would look; check fit "
                   "with clearance; check room completeness; insert real measured items or clearly-labelled test "
                   "amenities; produce rendered examples; keep honest dimensions and provenance.", "body"))
    story.append(p("<b>Who it serves.</b> First a 12–15-year-old operator with a solo entrepreneur working property "
                   "management; then community directors, project managers, real-estate investors, Victory Village-style "
                   "property teams, students, and eventually multi-room agent work. The command layer must stay plain "
                   "language; details live in tooltips and toggles.", "body"))
    story.append(p("<b>Non-goals for slices 1–3.</b> Photorealistic rendering, CAD-grade precision, shipping Blender "
                   "to a browser, automatic shopping, claiming product fit without measured dimensions, publishing "
                   "scans without consent, multi-user concurrent editing.", "body"))

    story.append(p("2 · What exists, and the honest gap", "h1"))
    table_data = [
        ["Area", "Exists", "Missing"],
        ["Open Hop rooms", "Created rooms; per-room source/notes; directory (`rooms`); per-room agent (`release`); `/?room=` links", "Scene manifest; 3D content; which rooms have renders"],
        ["Command layer", "measure, fit (axis-aligned + clearance), energy, scroll, rooms, release, help", "enter, move, reorient, insert, check, render, undo"],
        ["Measurements", "Room box math; wall perimeter; volume; simple clearance", "Scan verification; scale verification; tape-photo verification; rotated-box fit; collision; clearance rules"],
        ["Related repo pipeline", "Victory Village: Polycam + photos + tape → Blender scenes + renders + exports + variations (344 units / 1,157 beds scale, repo-stated)", "Blender not installed here; no live run"],
    ]
    t = Table(table_data, colWidths=[CONTENT_W * 0.22, CONTENT_W * 0.38, CONTENT_W * 0.38])
    t.setStyle(TableStyle([
        ("FONTNAME", (0, 0), (-1, 0), FONT_B),
        ("FONTNAME", (0, 1), (-1, -1), FONT),
        ("FONTSIZE", (0, 0), (-1, -1), 8),
        ("LEADING", (0, 0), (-1, -1), 11),
        ("TEXTCOLOR", (0, 0), (-1, 0), CREAM),
        ("BACKGROUND", (0, 0), (-1, 0), INK),
        ("BACKGROUND", (0, 1), (-1, -1), PAPER),
        ("BOX", (0, 0), (-1, -1), 0.6, LINE),
        ("INNERGRID", (0, 0), (-1, -1), 0.4, LINE),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 5),
        ("RIGHTPADDING", (0, 0), (-1, -1), 5),
        ("TOPPADDING", (0, 0), (-1, -1), 4),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
    ]))
    story.append(Spacer(1, 4))
    story.append(t)
    story.append(Spacer(1, 6))

    # ---------------- 3 Pipeline ----------------
    story.append(p("3 · The pipeline, end to end", "h1"))
    story.append(FlowDiagram([
        ("Capture", "photos · scan · known dims · measured spans"),
        ("Recover geometry", "SfM / LiDAR / mesh; scale; orientation"),
        ("Room shell", "walls · floor · ceiling · doors; named"),
        ("Scene manifest", "dims · items · clearances · provenance"),
        ("Edit", "move · reorient · insert · remove"),
        ("Check", "fit · collision · clearance · complete"),
        ("Render", "stills · examples · side-by-side"),
        ("Hand back", "renders + dims + .blend/.glb + links"),
    ], per_row=4, box_h=52, gap=14))
    story.append(Spacer(1, 6))
    story.append(p("<b>Scale is the gate.</b> Nothing counts as fitting until a known real measurement has verified the "
                   "scene scale. Acceptable evidence: tape-measure photo, calipers, Polycam / LiDAR scan known accurate "
                   "for scale, or the room's verified dimension. If scale cannot be checked, every downstream number "
                   "stays marked <i>unverified</i> and fit checks are advisory, not claims.", "note"))

    # ---------------- 4 capture ----------------
    story.append(PageBreak())
    story.append(p("4 · Getting real rooms in (capture + visual recognition)", "h1"))
    story.append(p("<b>Three honest inputs, in order of trust.</b>", "h2"))
    story.extend(bullets([
        "<b>Known-dimension rooms.</b> Created rooms, virtual rooms, or real rooms with verified measurements (tape, "
        "calipers, printed plan). Code-created rooms are generated from a dimension list; scale is verified by "
        "construction, but completeness must still say which items are assumed.",
        "<b>Scanned real rooms.</b> Phone/Polycam/LiDAR scans (GLB/OBJ/DXF; Polycam .png/.mp4/.zip in the related "
        "repo pipeline); reconstructed mesh; verify scale; verify orientation; clean up walls; keep the raw scan as "
        "a reference layer. Blender import note checked today: non-basis-compressed GLB for Habitat; verify against "
        "the installed Blender. <b>Consent</b> for any private space; never publish scans without permission.",
        "<b>Single photos + visual recognition.</b> The plan does not claim it exists. Honest route checked today: "
        "camera match (fSpy-style); floor trace; scale; project photo; then add furniture. Object <i>detection</i> "
        "(“this is a sofa, ~84 cm wide”) may be added later as <i>proposals requiring human confirmation</i>; "
        "accuracy, product identity, and dimensions stay <b>unverified</b> unless measured.",
    ], style="small"))
    story.append(p("<b>What “visual recognition through the camera” can honestly mean in slices.</b>", "h2"))
    story.extend(bullets([
        "Phase A: user supplies dims; camera not used.",
        "Phase B: camera/photo + assisted matching; user confirms what was detected; nothing counts as verified without "
        "a real measurement.",
        "Phase C: continuous capture; detection + dimension proposals; human check; still no claim of guaranteed "
        "accuracy.",
    ], style="small"))

    # ---------------- 5 entering + reorient ----------------
    story.append(p("5 · Entering a room + moving and reorienting furniture", "h1"))
    story.append(ReorientDiagram())
    story.append(Spacer(1, 6))
    story.append(p("<b>Command grammar (extend the shipped command layer; plain language).</b>", "h2"))
    story.append(p(
        "enter &lt;room-id-or-title&gt;\n"
        "view inside|top|front|side|orbit\n"
        "move &lt;item&gt; to &lt;x&gt; &lt;y&gt; &lt;z&gt;\n"
        "move &lt;item&gt; left|right|against-wall &lt;name&gt;\n"
        "reorient &lt;item&gt; to &lt;degrees&gt;\n"
        "reorient &lt;item&gt; to face &lt;target&gt;\n"
        "insert &lt;item&gt; [sample|measured]\n"
        "remove &lt;item&gt;\n"
        "check\n"
        "render [example]\n"
        "undo\n"
        "back", "mono"))
    story.append(p("<b>Reorientation UX (choose one; keep reduced motion; keyboard + mouse + touch).</b>", "h2"))
    story.extend(bullets([
        "<b>Numeric reorientation</b> — X/Y/Z position, yaw + pitch + roll (or yaw-only for furniture); snaps to "
        "15° / 45° / 90°; reset; clear numeric read-out; units cm + degrees.",
        "<b>Click-to-reorient</b> — click object; click target; the object faces the target. Variants checked today "
        "in literature; pick one: (a) click a wall/point to <i>face</i> it; (b) click two points to set facing "
        "direction; (c) drag a rotation ring. “Face this wall,” “Face this door,” “Face this person” are friendly "
        "wrappers.",
        "<b>Viewport reorientation</b> — drag gizmo; arrow keys nudge; shift+arrow fine; click a wall to snap "
        "furniture flush; top view + orbit + inside view at eye height; fit-to-content.",
        "<b>Room orientation</b> — correct scan orientation; Blender z-up vs y-up; verified Habitat note: export "
        "back to original orientation or set stage_config.json “up”; verify which axis Blender/export expects.",
    ], style="small"))
    story.append(p("Position + orientation + item name must always be visible; changes are undoable; before/after "
                   "renders show what changed.", "note"))

    # ---------------- 6 amenities ----------------
    story.append(PageBreak())
    story.append(p("6 · Amenities + household items: real, measured, or clearly fake test items", "h1"))
    story.append(FitDiagram(fits=True))
    story.append(Spacer(1, 4))
    story.append(FitDiagram(fits=False, shortfall="5 cm"))
    story.append(Spacer(1, 8))
    story.append(p("<b>Provenance labels, required on every inserted item.</b>", "h2"))
    story.extend(bullets([
        "<code>measured</code> — real item, verified dimensions from primary source (product sheet, manufacturer, "
        "calipers/tape photo, retailer spec <i>if reliable</i>); attribution kept; link kept.",
        "<code>sample</code> / <code>test-filler</code> / <code>generated</code> — code-created amenity or household "
        "item; geometry + dimensions chosen for testing; <b>not</b> a real product; never claim it would ship.",
        "<code>unverified</code> — dimensions not verified; output says advisory only.",
        "<code>fits-test</code> — temporary probe (e.g., a 120×60×45 cm test sofa, 80 cm chair, 60 cm table, "
        "fridge-size box); removable; never silently persists.",
    ], style="small"))
    story.append(p("<b>Dimensions to add (examples, not claimed values).</b> Household items need <i>real</i> numbers "
                   "before fit claims: sofa W/D/H + seat height; armchair; coffee table; dining table + chairs; "
                   "bed W/L/H; nightstand; wardrobe; bookcase; desk + chair; dresser; shelf; lamp; TV + stand; "
                   "fridge; stove; sink; washer; dryer; kitchen counter; dining set; toilet + vanity; shower/tub; "
                   "bedside table; couch. Anything not measured is inserted as <code>sample</code> + <code>unverified</code> "
                   "with simple bounding-box geometry, never with invented product specs.", "body"))

    # ---------------- 7 checks ----------------
    story.append(p("7 · Checks: fit, collision, clearance, completeness", "h1"))
    story.append(p("<b>Fit check</b> (already prototyped in Open Hop, axis-aligned + clearance; Blender extends it). "
                   "Axis-aligned first; <i>rotated</i> bounding volumes next; verify against walls + obstacles, not "
                   "just room extents; door swing; ceiling height; circulation width; clearance margin; honest "
                   "shortfall in cm, not just “no”.", "body"))
    story.append(p("<b>Room-completeness check.</b> Returns a state, never a fake “done”:", "h2"))
    story.append(p(
        "room-complete: verified | assumed | incomplete\n"
        "scale: verified | unverified\n"
        "walls/floor/ceiling: complete | partial | missing\n"
        "doors/windows: listed | missing | unverified\n"
        "furniture: listed | unverified\n"
        "missing-items: [ ... ]\n"
        "unverified-numbers: [ ... ]\n"
        "renders: [ ... ]", "mono"))
    story.append(p("Collision / intersection checks checked today in Blender walkthroughs: object-object, object-wall, "
                   "object-floor, object-ceiling; restore temporarily hidden objects; render + inspect frames; "
                   "save honest failed checks.", "body"))

    # ---------------- 8 renders ----------------
    story.append(p("8 · Rendered examples", "h1"))
    story.append(RenderGrid())
    story.append(Spacer(1, 4))
    story.append(p("Render set: baseline empty; current; inserted; moved; reoriented; too-big; packed-with-test-amenities; "
                   "failure. Views: inside eye-height; three-quarter; top; front/side; orbit; before/after. Keep a "
                   "dimensions overlay variant. Output keeps captions, not prose; extra detail in tooltips.", "small"))

    # ---------------- 9 architecture ----------------
    story.append(PageBreak())
    story.append(p("9 · Technical plan (Blender + Open Hop)", "h1"))
    story.append(FlowDiagram([
        ("Open Hop room", "room id; scene manifest; permissions"),
        ("Scene builder", "code-created OR scan-derived; named objects"),
        ("Blender headless", "Blender 5.3.0 target; verify version; `blender -b -P`"),
        ("`bpy` scene ops", "objects; location; rotation; dimensions; render"),
        ("Render outputs", "PNG renders; .blend; .glb; dims; checks"),
        ("Open Hop artifacts", "pinned render; recap; links; run history"),
    ], per_row=3, box_h=52, gap=14))
    story.append(Spacer(1, 6))
    story.append(p("<b>Scene manifest (per room; honest provenance).</b>", "h2"))
    story.append(p(
        "room_id\n"
        "scale_status: verified | unverified\n"
        "orientation_status: verified | corrected | unverified\n"
        "source: created | scanned | photo | known-dims\n"
        "room: { length_cm, width_cm, height_cm, walls[], doors[], windows[], floor, ceiling }\n"
        "items[]: { id, name, kind, status(measured|sample|unverified),\n"
        "           dims_cm: {w,d,h}, pos_cm: {x,y,z}, rot_deg: {yaw,pitch,roll},\n"
        "           source_url, attribution, probe(bool), notes }\n"
        "checks: { fits, collisions, clearance, complete, shortfall_cm, missing[] }\n"
        "renders[]: { path, kind, caption, rendered_at }\n"
        "provenance: { generated_by, version, verified_by, unverified[] }", "mono"))
    story.append(p("<b>Illustrative `bpy` operations (verify API names against installed Blender; not run here).</b>", "h2"))
    story.append(p(
        "bpy.data.objects[name].location        # move\n"
        "bpy.data.objects[name].rotation_euler  # reorient\n"
        "bpy.data.objects[name].dimensions      # read size\n"
        "bpy.ops.import_scene.gltf(...)         # verify operator name\n"
        "bpy.ops.render.render(write_still=True)\n"
        "scene.render.filepath = out_path\n"
        "# fit checks: read bounding boxes; test overlap; test walls; test clearance; report shortfall", "mono"))

    # ---------------- 10 phases ----------------
    story.append(p("10 · Phases", "h1"))
    story.append(p("<b>Phase A — code-created room, known dimensions (one week).</b> Room shell; 4–6 named test "
                   "items; render grid; numeric reorientation; axis-aligned + rotated fit; collision; clearance; "
                   "completeness; `sample` + `unverified` labels; smoke test; saved renders; per-room scene "
                   "manifest. No camera. Acceptance: one room renders; one item moved + reoriented; checks honest; "
                   "a too-big item fails with shortfall; nothing fake presented as measured.", "body"))
    story.append(p("<b>Phase B — real room reconstruction (weeks 2–4).</b> One-photo route OR Polycam scan; scale "
                   "verification; orientation correction; real measured furniture for a small catalog; click-to-reorient; "
                   "render variants; side-by-side; exports; per-room persistence. Acceptance: a real room verified "
                   "against one tape measurement; fit claims only after scale verified.", "body"))
    story.append(p("<b>Phase C — camera visual recognition + multi-room (weeks 5–12).</b> Capture; object detection "
                   "(proposals only); measurement proposals + human confirm; auto-completeness; real-time preview; "
                   "multi-room; room directory integration; agent dispatch (“release agent in <room> to check fit”); "
                   "renders pinned back into Open Hop. Acceptance: detection proposals confirmed by a human; no "
                   "unverified claims; multi-room list; agent runs a real check.", "body"))
    story.append(p("Also required per repo discipline: 4–6 functions tested per scenario at phone + desktop widths; "
                   "WCAG 2.1 AA; reduced motion; light text + diagrams; grouped 3–5 items; no stock cards; real "
                   "sources; `unverified` labels; screenshots checked before publishing.", "note"))

    # ---------------- 11 onboarding + agents ----------------
    story.append(p("11 · Feeds into slices 1 & 3", "h1"))
    story.extend(bullets([
        "<b>Onboarding.</b> New user in a created room; pick code-created or scan; confirm scale; choose test items; "
        "move + reorient one item; run check; see render; mark what is verified. Honest “what you can trust” panel.",
        "<b>Communicative agents.</b> Room agents already answer per room. Extend releases: “release agent in "
        "<i>room</i> to check fit”, “render before/after”, “summarize what changed”. Releasing across rooms: room "
        "directory + permission checks + scoped context per room; no cross-room private leakage; human confirmation "
        "for consequential changes; recap of what each agent did; which rooms updated.",
    ], style="small"))

    # ---------------- 12 honesty + rights ----------------
    story.append(p("12 · Honesty, rights, safety", "h1"))
    story.extend(bullets([
        "Numbers come from verified measurements; otherwise labelled <code>unverified</code>; sample items labelled "
        "<code>sample</code>; never claim a product fits without its real dimensions; never claim scan accuracy "
        "without scale verification; rendered examples are renders, not photos.",
        "Product photos / furniture: use images with attribution; don't imply a brand relationship; prefer links + "
        "own rendering; mark code-created items.",
        "Scans of private rooms: consent; data scope; no republication; delete option; mark which renders contain "
        "real private space; keep invites/member tokens out of artifacts.",
        "Blender sandboxed; no external network pulls inside renders; generated scripts reviewed; reversible saves; "
        "versioned scene manifests; undo.",
    ], style="small"))

    # ---------------- 13 risks + sources ----------------
    story.append(p("13 · Risks", "h1"))
    story.extend(bullets([
        "Scale error → everything “fits” wrongly. Gate on verified scale.",
        "Visual recognition confidently wrong. Proposals + human confirm; verified only when measured.",
        "Scan messiness (walls, clutter, floor drag). Clean shell + reference layer.",
        "Furniture dims unavailable. Sample bounding boxes; honest fit status.",
        "Blender API version drift. Verify against installed version; smoke test.",
        "Cognitive load. Grouped steps; diagrams; tooltips; light text.",
        "Scope creep. Phase A proves pipeline on a code-created room first.",
    ], style="small"))

    story.append(p("14 · Acceptance evidence", "h1"))
    story.extend(bullets([
        "Blender headless smoke test on Blender 5.3.0 (not run here; Blender not installed in this environment).",
        "One created room + one scanned room rendered; one item moved + reoriented; one measured item + one sample "
        "item inserted; fit checks pass + fail honestly; collision + clearance checked; completeness output truthful; "
        "render grid produced; .blend + .glb + dims + checks saved; Open Hop render pinned.",
        "Unit tests for fit math; scene manifest validation; provenance checks; regression test that sample/unverified "
        "items can't print as measured.",
    ], style="small"))

    story.append(p("15 · Sources", "h1"))
    story.append(p("<b>Verified in repo</b>", "h2"))
    story.extend(bullets([
        "<code>/Users/kjcornish/.t3/scratch/open-hop/src/lib/first-win.js</code>, <code>explore-math.js</code>, "
        "<code>explore-commands.js</code>, <code>room-directory.js</code> — shipped this session.",
        "<code>/Users/kjcornish/.t3/scratch/open-hop/docs/research/</code> — consulting research.",
        "Repo skill <i>victory-village-spatial-pipeline</i> — Blender 5.3.0; Polycam; photos; measurements; variations; "
        "exports; Victory Village figures are repo-stated; <b>not</b> verified in a Blender run here.",
    ], style="small"))
    story.append(p("<b>Verified web sources checked today</b>", "h2"))
    sources = [
        "https://aihabitat.org/tutorial/editing_in_blender",
        "https://kingy.ai/make-this/recipe-blender-room-walkthrough",
        "https://www.youtube.com/watch?v=O2WR-CwFYjo  (Polycam + Blender; furniture testing; Polycam free scan)",
        "https://imeshh.com/blog/is-blender-42-now-the-easiest-way-to-design-your-home-in-3d  (one-photo room match; verify version claims)",
        "https://loftsonmainpa.com/articles/isometric-room-in-blender",
    ]
    for s in sources:
        story.append(p(esc(s), "small"))
    story.append(p("<b>Explicitly unverified</b>", "h2"))
    story.extend(bullets([
        "“Habitat OS” product name (AI Habitat verified; “Habitat OS” not).",
        "Camera object-detection accuracy; automatic dimension accuracy.",
        "Real product dimensions; ergonomic clearance standards; furniture photos.",
        "Blender 5.3.0 availability; add-on names; exact operator names (verify in installed Blender).",
        "Any claim that copying mechanics guarantees results; any retention/ROI numbers.",
    ], style="small"))

    doc.build(story, onFirstPage=on_page, onLaterPages=on_page)


if __name__ == "__main__":
    out = "/Users/kjcornish/.t3/scratch/open-hop/docs/research/room-entry-blender-plan.pdf"
    build(out)
    print("wrote", out)
