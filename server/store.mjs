import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '../data');
const STATE_PATH = path.join(DATA_DIR, 'board-state.json');

export function createSeedState() {
  const now = Date.now();
  const mins = (m) => now - m * 60 * 1000;

  return {
    version: 1,
    lanes: [
      {
        id: 'lane-open',
        title: 'Open Desk',
        eyebrow: '01 · OPEN LANE',
        description: 'Fresh ideas, live URLs, and companion sketches anyone can join.',
        accent: '#fbf3cc',
      },
      {
        id: 'lane-crit',
        title: 'Design Crit',
        eyebrow: '02 · OVERLAY PINS',
        description: 'UI reviews with spatial pins and Pop-Clay token experiments.',
        accent: '#e4f2f9',
      },
      {
        id: 'lane-browser',
        title: 'Browser Context',
        eyebrow: '03 · TAB WORKFLOWS',
        description: 'Side-by-side web pages with threaded notes and next steps.',
        accent: '#dcf4e8',
      },
      {
        id: 'lane-shipped',
        title: 'Ready to Ship',
        eyebrow: '04 · VERIFIED',
        description: 'Resolved threads and approved tokens ready for Lamp Bunny Mini.',
        accent: '#eadbc0',
      },
    ],
    threads: [
      {
        id: 'thr-lamp-hero',
        laneId: 'lane-crit',
        x: 540,
        y: 265,
        title: '2700K Desk Lamp hero card spacing & warmth',
        summary: 'Checking whether the 2px comic ink frame feels inviting at 200% zoom and on a narrow desk pane.',
        contextUrl: 'https://lampbunnyold.vercel.app/#robot',
        specimenId: 'lamp-hero',
        state: 'OPEN',
        pinned: true,
        starredBy: ['u-lumi'],
        resolutionId: null,
        author: { id: 'u-lumi', handle: 'lumi-studio', role: 'Designer', color: '#b82914' },
        createdAt: mins(95),
        lastReplyAt: mins(12),
        messages: [
          {
            id: 'msg-1',
            author: { id: 'u-lumi', handle: 'lumi-studio', role: 'Designer', color: '#b82914' },
            body: 'Pinned the Lamp Bunny Mini hero specimen on the left. Try turning on **Design Overlay** (`⌘.` / `Ctrl+.`) and clicking the primary CTA to check contrast and padding.',
            createdAt: mins(95),
            reactions: { '✨': ['u-lumi', 'u-kai'], '👀': ['u-kai'] },
            pinRef: { x: 24, y: 83, label: 'Primary CTA' },
          },
          {
            id: 'msg-2',
            author: { id: 'u-kai', handle: 'kai-builds', role: 'Builder', color: '#1254a1' },
            body: '@lumi-studio love how the `#b82914` crimson keeps 6.1:1 contrast on `#fffdf6`. Keeping only one crimson CTA per pane makes the hierarchy super calm.',
            createdAt: mins(12),
            reactions: { '👏': ['u-lumi'] },
          },
        ],
      },
      {
        id: 'thr-browser-rail',
        laneId: 'lane-browser',
        x: 1005,
        y: 110,
        title: 'Polar-style side-by-side tab context + social notes',
        summary: 'Keep a live design or reference page on the left while teammates and agents thread directly beside it.',
        contextUrl: 'https://polarbrowser.com',
        specimenId: 'browser-rail',
        state: 'OPEN',
        pinned: false,
        starredBy: [],
        resolutionId: null,
        author: { id: 'u-kai', handle: 'kai-builds', role: 'Builder', color: '#1254a1' },
        createdAt: mins(70),
        lastReplyAt: mins(24),
        messages: [
          {
            id: 'msg-3',
            author: { id: 'u-kai', handle: 'kai-builds', role: 'Builder', color: '#1254a1' },
            body: 'Instead of jumping between a browser tab and a chat app, every browser card opens its context pane beside the thread — 100% open lane so anyone can drop in a note or pin.',
            createdAt: mins(70),
            reactions: { '🔥': ['u-lumi'] },
          },
          {
            id: 'msg-4',
            author: { id: 'u-lumi', handle: 'lumi-studio', role: 'Designer', color: '#b82914' },
            body: 'And when someone drops a spatial pin on the preview, it writes straight into this thread with the exact `(x%, y%)` coordinates so nobody has to guess which button we mean.',
            createdAt: mins(24),
            reactions: { '✨': ['u-kai'] },
          },
        ],
      },
      {
        id: 'thr-memory-gate',
        laneId: 'lane-open',
        x: 75,
        y: 115,
        title: 'Consent-first memory badge for companion threads',
        summary: 'Lamp Bunny Mini always asks before remembering. How should shared pad tabs signal local vs saved state?',
        contextUrl: 'https://lampbunnyold.vercel.app/#companion/chat',
        specimenId: 'memory-gate',
        state: 'OPEN',
        pinned: false,
        starredBy: [],
        resolutionId: null,
        author: { id: 'u-mira', handle: 'mira-ux', role: 'Designer', color: '#2b7a57' },
        createdAt: mins(50),
        lastReplyAt: mins(50),
        messages: [
          {
            id: 'msg-5',
            author: { id: 'u-mira', handle: 'mira-ux', role: 'Designer', color: '#2b7a57' },
            body: 'Using the sage pill (`#dcf4e8` fill + `#144830` ink) for verified/saved notes keeps a clear emotional distinction between scratch thoughts and approved decisions.',
            createdAt: mins(50),
            reactions: { '👏': ['u-lumi'] },
          },
        ],
      },
      {
        id: 'thr-tokens-v1',
        laneId: 'lane-shipped',
        x: 1005,
        y: 470,
        title: 'Pop Art × Clay token parity verified (WCAG AA)',
        summary: 'Cream `#f4e9cf`, ink `#090406`, crimson `#b82914`, cobalt `#1254a1`, sage `#2b7a57` locked in.',
        contextUrl: 'https://lampbunnyold.vercel.app/#blueprint',
        specimenId: 'token-sheet',
        state: 'RESOLVED',
        pinned: false,
        starredBy: ['u-lumi'],
        resolutionId: 'msg-6',
        author: { id: 'u-lumi', handle: 'lumi-studio', role: 'Designer', color: '#b82914' },
        createdAt: mins(180),
        lastReplyAt: mins(140),
        messages: [
          {
            id: 'msg-6',
            author: { id: 'u-lumi', handle: 'lumi-studio', role: 'Designer', color: '#b82914' },
            body: 'Confirmed every text pair meets WCAG 2.1 AA (≥ 4.5:1) and every interactive control holds a 44×44px tap target.',
            createdAt: mins(140),
            reactions: { '✨': ['u-kai', 'u-mira'] },
          },
        ],
      },
    ],
    links: [
      { id: 'lnk-1', from: 'thr-lamp-hero', to: 'thr-memory-gate', label: 'memory consent' },
      { id: 'lnk-2', from: 'thr-lamp-hero', to: 'thr-browser-rail', label: 'split thread' },
      { id: 'lnk-3', from: 'thr-lamp-hero', to: 'thr-tokens-v1', label: 'WCAG AA tokens' },
    ],
    pins: [
      {
        id: 'pin-1',
        threadId: 'thr-lamp-hero',
        x: 24,
        y: 83,
        selector: '[data-inspect="hero-cta"]',
        label: 'Primary CTA contrast',
        note: '6.1:1 crimson on bright clay — passes AA cleanly.',
        authorHandle: 'lumi-studio',
        createdAt: mins(90),
      },
      {
        id: 'pin-2',
        threadId: 'thr-lamp-hero',
        x: 84,
        y: 16,
        selector: '[data-inspect="lamp-glow"]',
        label: '2700K warm glow',
        note: 'Keep soft peach halo restrained so ink strokes stay crisp.',
        authorHandle: 'kai-builds',
        createdAt: mins(35),
      },
    ],
  };
}

export class BoardStore {
  constructor(filePath = STATE_PATH) {
    this.filePath = filePath;
    this.state = this.load();
  }

  load() {
    try {
      if (fs.existsSync(this.filePath)) {
        const raw = fs.readFileSync(this.filePath, 'utf8');
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed.links)) parsed.links = [];
        parsed.threads = (parsed.threads || []).map((t, idx) => ({
          ...t,
          x: Number.isFinite(t.x) ? t.x : 140 + (idx % 3) * 380,
          y: Number.isFinite(t.y) ? t.y : 140 + Math.floor(idx / 3) * 280,
        }));
        return parsed;
      }
    } catch {
      // fall through to seed
    }
    const seed = createSeedState();
    this.save(seed);
    return seed;
  }

  save(nextState = this.state) {
    this.state = nextState;
    fs.mkdirSync(path.dirname(this.filePath), { recursive: true });
    const tmp = `${this.filePath}.${crypto.randomBytes(4).toString('hex')}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(this.state, null, 2), 'utf8');
    fs.renameSync(tmp, this.filePath);
    return this.state;
  }

  getBoard() {
    return this.state;
  }

  createLane({ title, eyebrow, description, accent }) {
    const lane = {
      id: `lane-${crypto.randomUUID().slice(0, 8)}`,
      title: String(title || '').trim().slice(0, 48),
      eyebrow: String(eyebrow || `0${this.state.lanes.length + 1} · OPEN LANE`).trim().slice(0, 32),
      description: String(description || 'Open lane for collaborative threads.').trim().slice(0, 140),
      accent: accent || '#fbf3cc',
    };
    this.state.lanes.push(lane);
    this.save();
    return lane;
  }

  createThread({ laneId, title, body, contextUrl, specimenId, author, pinRef, x, y, connectToId, linkLabel }) {
    const lane = this.state.lanes.find((l) => l.id === laneId) || this.state.lanes[0];
    const now = Date.now();
    const firstMsgId = `msg-${crypto.randomUUID().slice(0, 8)}`;
    const count = this.state.threads.length;
    const defaultX = Math.round(240 + ((count * 173) % 720));
    const defaultY = Math.round(140 + ((count * 127) % 360));
    const thread = {
      id: `thr-${crypto.randomUUID().slice(0, 8)}`,
      laneId: lane.id,
      x: Number.isFinite(Number(x)) ? Math.round(Number(x)) : defaultX,
      y: Number.isFinite(Number(y)) ? Math.round(Number(y)) : defaultY,
      title: String(title || '').trim().slice(0, 120),
      summary: String(body || '').trim().slice(0, 180),
      contextUrl: String(contextUrl || '').trim().slice(0, 400),
      specimenId: specimenId || 'lamp-hero',
      state: 'OPEN',
      pinned: false,
      starredBy: [],
      resolutionId: null,
      author,
      createdAt: now,
      lastReplyAt: now,
      messages: [
        {
          id: firstMsgId,
          author,
          body: String(body || '').trim().slice(0, 2000),
          createdAt: now,
          reactions: {},
          ...(pinRef ? { pinRef } : {}),
        },
      ],
    };
    this.state.threads.unshift(thread);
    if (!Array.isArray(this.state.links)) this.state.links = [];
    if (connectToId && this.state.threads.some((t) => t.id === connectToId) && connectToId !== thread.id) {
      this.state.links.push({
        id: `lnk-${crypto.randomUUID().slice(0, 8)}`,
        from: connectToId,
        to: thread.id,
        label: String(linkLabel || 'branch').trim().slice(0, 32),
      });
    }
    this.save();
    return thread;
  }

  updateThread(threadId, patch) {
    const thread = this.state.threads.find((t) => t.id === threadId);
    if (!thread) return null;
    if (patch.laneId && this.state.lanes.some((l) => l.id === patch.laneId)) {
      thread.laneId = patch.laneId;
    }
    if (typeof patch.title === 'string' && patch.title.trim()) {
      thread.title = patch.title.trim().slice(0, 120);
    }
    if (typeof patch.contextUrl === 'string') {
      thread.contextUrl = patch.contextUrl.trim().slice(0, 400);
    }
    if (Number.isFinite(Number(patch.x))) {
      thread.x = Math.round(Number(patch.x));
    }
    if (Number.isFinite(Number(patch.y))) {
      thread.y = Math.round(Number(patch.y));
    }
    if (patch.state === 'OPEN' || patch.state === 'RESOLVED') {
      thread.state = patch.state;
    }
    if (typeof patch.pinned === 'boolean') {
      thread.pinned = patch.pinned;
    }
    if (patch.resolutionId !== undefined) {
      thread.resolutionId = patch.resolutionId;
      if (patch.resolutionId) thread.state = 'RESOLVED';
    }
    if (typeof patch.toggleStarBy === 'string') {
      const idx = thread.starredBy.indexOf(patch.toggleStarBy);
      if (idx >= 0) thread.starredBy.splice(idx, 1);
      else thread.starredBy.push(patch.toggleStarBy);
    }
    this.save();
    return thread;
  }

  addLink({ from, to, label }) {
    if (!from || !to || from === to) return null;
    const hasFrom = this.state.threads.some((t) => t.id === from);
    const hasTo = this.state.threads.some((t) => t.id === to);
    if (!hasFrom || !hasTo) return null;
    if (!Array.isArray(this.state.links)) this.state.links = [];
    const existing = this.state.links.find(
      (l) => (l.from === from && l.to === to) || (l.from === to && l.to === from)
    );
    if (existing) {
      if (typeof label === 'string' && label.trim()) {
        existing.label = label.trim().slice(0, 32);
        this.save();
      }
      return existing;
    }
    const link = {
      id: `lnk-${crypto.randomUUID().slice(0, 8)}`,
      from,
      to,
      label: String(label || 'linked').trim().slice(0, 32),
    };
    this.state.links.push(link);
    this.save();
    return link;
  }

  deleteLink(linkId) {
    if (!Array.isArray(this.state.links)) return false;
    const idx = this.state.links.findIndex((l) => l.id === linkId);
    if (idx === -1) return false;
    this.state.links.splice(idx, 1);
    this.save();
    return true;
  }

  addMessage(threadId, { author, body, pinRef }) {
    const thread = this.state.threads.find((t) => t.id === threadId);
    if (!thread) return null;
    const now = Date.now();
    const message = {
      id: `msg-${crypto.randomUUID().slice(0, 8)}`,
      author,
      body: String(body || '').trim().slice(0, 2000),
      createdAt: now,
      reactions: {},
      ...(pinRef ? { pinRef } : {}),
    };
    thread.messages.push(message);
    thread.lastReplyAt = now;
    this.save();
    return { thread, message };
  }

  deleteMessage(threadId, messageId) {
    const threadIdx = this.state.threads.findIndex((t) => t.id === threadId);
    if (threadIdx === -1) return null;
    const thread = this.state.threads[threadIdx];
    const msgIdx = thread.messages.findIndex((m) => m.id === messageId);
    if (msgIdx === -1) return null;
    thread.messages.splice(msgIdx, 1);
    if (thread.resolutionId === messageId) thread.resolutionId = null;

    // Clean-room lesson from Linen: deleting the last message removes the empty thread
    let threadDeleted = false;
    if (thread.messages.length === 0) {
      this.state.threads.splice(threadIdx, 1);
      this.state.pins = this.state.pins.filter((p) => p.threadId !== threadId);
      if (Array.isArray(this.state.links)) {
        this.state.links = this.state.links.filter((l) => l.from !== threadId && l.to !== threadId);
      }
      threadDeleted = true;
    } else {
      thread.lastReplyAt = thread.messages[thread.messages.length - 1].createdAt;
    }
    this.save();
    return { threadDeleted, thread: threadDeleted ? null : thread };
  }

  toggleReaction(threadId, messageId, emoji, userId) {
    const thread = this.state.threads.find((t) => t.id === threadId);
    if (!thread) return null;
    const msg = thread.messages.find((m) => m.id === messageId);
    if (!msg) return null;
    if (!msg.reactions) msg.reactions = {};
    const list = Array.isArray(msg.reactions[emoji]) ? msg.reactions[emoji] : [];
    const idx = list.indexOf(userId);
    if (idx >= 0) {
      list.splice(idx, 1);
      if (list.length === 0) delete msg.reactions[emoji];
      else msg.reactions[emoji] = list;
    } else {
      msg.reactions[emoji] = [...list, userId];
    }
    this.save();
    return thread;
  }

  addPin({ threadId, x, y, selector, label, note, author }) {
    const pin = {
      id: `pin-${crypto.randomUUID().slice(0, 8)}`,
      threadId,
      x: Math.max(2, Math.min(98, Number(x) || 50)),
      y: Math.max(2, Math.min(98, Number(y) || 50)),
      selector: String(selector || 'canvas').slice(0, 120),
      label: String(label || 'Design Pin').trim().slice(0, 60),
      note: String(note || '').trim().slice(0, 400),
      authorHandle: author.handle,
      createdAt: Date.now(),
    };
    this.state.pins.push(pin);

    // Also log the spatial pin into the linked thread so social conversation stays unified
    const thread = this.state.threads.find((t) => t.id === threadId);
    if (thread && pin.note) {
      thread.messages.push({
        id: `msg-${crypto.randomUUID().slice(0, 8)}`,
        author,
        body: `Pinned **${pin.label}** (${Math.round(pin.x)}%, ${Math.round(pin.y)}%): ${pin.note}`,
        createdAt: Date.now(),
        reactions: {},
        pinRef: { x: pin.x, y: pin.y, label: pin.label, pinId: pin.id },
      });
      thread.lastReplyAt = Date.now();
    }
    this.save();
    return { pin, thread };
  }

  applyTemplate(templateId) {
    const base = createSeedState();
    const now = Date.now();
    const mins = (m) => now - m * 60 * 1000;

    if (templateId === 'lamp-bunny-desk') {
      return this.save(base);
    }

    if (templateId === 'research-web') {
      const next = {
        ...base,
        threads: [
          {
            id: 'thr-res-hub',
            laneId: 'lane-open',
            x: 540,
            y: 255,
            title: 'Robotic Discipline · Spatial Browser Research Hub',
            summary: 'Central synthesis card for open-pad browsing, ambient hardware cues, and calm typography.',
            contextUrl: 'https://roboticdiscipline.studio/open-hop',
            specimenId: 'browser-rail',
            state: 'OPEN',
            pinned: true,
            starredBy: ['u-lumi'],
            resolutionId: null,
            author: { id: 'u-lumi', handle: 'robotic-discipline', role: 'Designer', color: '#b82914' },
            createdAt: mins(40),
            lastReplyAt: mins(8),
            messages: [
              {
                id: 'msg-r1',
                author: { id: 'u-lumi', handle: 'robotic-discipline', role: 'Designer', color: '#b82914' },
                body: 'Drop reference URLs around this hub and branch ideas outward — double-click any card to annotate side-by-side.',
                createdAt: mins(40),
                reactions: { '✨': ['u-lumi'] },
              },
            ],
          },
          {
            id: 'thr-res-tactile',
            laneId: 'lane-crit',
            x: 75,
            y: 120,
            title: 'Tactile Hardware × Browser Desk Gestures',
            summary: 'How Lamp Bunny Mini 2700K glow and 4-DOF ear tilts can echo pad saves and pin drops.',
            contextUrl: 'https://lampbunnyold.vercel.app/#robot',
            specimenId: 'lamp-hero',
            state: 'OPEN',
            pinned: false,
            starredBy: [],
            resolutionId: null,
            author: { id: 'u-mira', handle: 'mira-ux', role: 'Designer', color: '#2b7a57' },
            createdAt: mins(32),
            lastReplyAt: mins(18),
            messages: [
              {
                id: 'msg-r2',
                author: { id: 'u-mira', handle: 'mira-ux', role: 'Designer', color: '#2b7a57' },
                body: 'When connected to Lamp Bunny Mini, dropping a verified pin triggers a subtle warm brow pulse instead of a loud notification chime.',
                createdAt: mins(18),
                reactions: { '👏': ['u-lumi'] },
              },
            ],
          },
          {
            id: 'thr-res-consent',
            laneId: 'lane-open',
            x: 1005,
            y: 120,
            title: 'Local-First Consent Gate & Open Handles',
            summary: 'Zero dark patterns: drafts remain local until explicitly approved for the shared Open Hop pad.',
            contextUrl: 'https://lampbunnyold.vercel.app/#companion/chat',
            specimenId: 'memory-gate',
            state: 'OPEN',
            pinned: false,
            starredBy: [],
            resolutionId: null,
            author: { id: 'u-kai', handle: 'kai-builds', role: 'Builder', color: '#1254a1' },
            createdAt: mins(28),
            lastReplyAt: mins(14),
            messages: [
              {
                id: 'msg-r3',
                author: { id: 'u-kai', handle: 'kai-builds', role: 'Builder', color: '#1254a1' },
                body: 'Signed `HttpOnly` handle cookies + CSRF double-submit let guests hop in cleanly without forced passwords.',
                createdAt: mins(14),
                reactions: { '🔥': ['u-lumi'] },
              },
            ],
          },
          {
            id: 'thr-res-motion',
            laneId: 'lane-shipped',
            x: 1005,
            y: 465,
            title: '60fps GPU Motion & WCAG 2.1 AA Spec',
            summary: 'Every transition stays on `transform`, `opacity`, and `clip-path` with automatic AA contrast healing.',
            contextUrl: 'https://roboticdiscipline.studio/tokens',
            specimenId: 'token-sheet',
            state: 'RESOLVED',
            pinned: false,
            starredBy: ['u-lumi'],
            resolutionId: 'msg-r4',
            author: { id: 'u-lumi', handle: 'robotic-discipline', role: 'Designer', color: '#b82914' },
            createdAt: mins(22),
            lastReplyAt: mins(10),
            messages: [
              {
                id: 'msg-r4',
                author: { id: 'u-lumi', handle: 'robotic-discipline', role: 'Designer', color: '#b82914' },
                body: 'Locked 60fps spring curves and `>= 4.6:1` CTA contrast across every Open Hop palette.',
                createdAt: mins(10),
                reactions: { '✨': ['u-kai'] },
              },
            ],
          },
        ],
        links: [
          { id: 'lnk-r1', from: 'thr-res-hub', to: 'thr-res-tactile', label: 'hardware bridge' },
          { id: 'lnk-r2', from: 'thr-res-hub', to: 'thr-res-consent', label: 'consent gate' },
          { id: 'lnk-r3', from: 'thr-res-hub', to: 'thr-res-motion', label: '60fps + AA' },
        ],
        pins: [],
      };
      return this.save(next);
    }

    if (templateId === 'sprint-crit') {
      const next = {
        ...base,
        threads: [
          {
            id: 'thr-crit-center',
            laneId: 'lane-crit',
            x: 540,
            y: 255,
            title: 'Open Hop Launch Surface · Visual Crit',
            summary: 'Reviewing card warmth, dot-grid contrast, and 3D scroll pacing before studio release.',
            contextUrl: 'https://openhop.studio',
            specimenId: 'lamp-hero',
            state: 'OPEN',
            pinned: true,
            starredBy: ['u-lumi'],
            resolutionId: null,
            author: { id: 'u-lumi', handle: 'robotic-discipline', role: 'Designer', color: '#b82914' },
            createdAt: mins(60),
            lastReplyAt: mins(5),
            messages: [
              {
                id: 'msg-c1',
                author: { id: 'u-lumi', handle: 'robotic-discipline', role: 'Designer', color: '#b82914' },
                body: 'Use **Design Overlay** (`⌘.`) to test cobalt blueprint and sage calm themes live against this hero.',
                createdAt: mins(5),
                reactions: { '✨': ['u-lumi'] },
              },
            ],
          },
          {
            id: 'thr-crit-tokens',
            laneId: 'lane-shipped',
            x: 75,
            y: 255,
            title: 'Pop Art × Clay Swatch Audit',
            summary: 'Verify `#b82914` crimson, `#1254a1` cobalt, and `#2b7a57` sage hold AA across desktop and mobile.',
            contextUrl: 'https://openhop.studio/#lab',
            specimenId: 'token-sheet',
            state: 'RESOLVED',
            pinned: false,
            starredBy: [],
            resolutionId: 'msg-c2',
            author: { id: 'u-mira', handle: 'mira-ux', role: 'Designer', color: '#2b7a57' },
            createdAt: mins(45),
            lastReplyAt: mins(20),
            messages: [
              {
                id: 'msg-c2',
                author: { id: 'u-mira', handle: 'mira-ux', role: 'Designer', color: '#2b7a57' },
                body: 'All swatches verified >= 4.6:1 on bright clay `#fffdf6`.',
                createdAt: mins(20),
                reactions: { '👏': ['u-lumi'] },
              },
            ],
          },
          {
            id: 'thr-crit-flow',
            laneId: 'lane-browser',
            x: 1005,
            y: 255,
            title: 'Side-by-Side Split Sheet Ergonomics',
            summary: 'Confirm pin legend, inline code pills, and reply box stay unobstructed on narrow viewports.',
            contextUrl: 'https://openhop.studio/#pad',
            specimenId: 'browser-rail',
            state: 'OPEN',
            pinned: false,
            starredBy: [],
            resolutionId: null,
            author: { id: 'u-kai', handle: 'kai-builds', role: 'Builder', color: '#1254a1' },
            createdAt: mins(30),
            lastReplyAt: mins(12),
            messages: [
              {
                id: 'msg-c3',
                author: { id: 'u-kai', handle: 'kai-builds', role: 'Builder', color: '#1254a1' },
                body: 'Pin legend syncs with thread highlights and keyboard `Esc` closes smoothly.',
                createdAt: mins(12),
                reactions: { '👀': ['u-lumi'] },
              },
            ],
          },
        ],
        links: [
          { id: 'lnk-c1', from: 'thr-crit-center', to: 'thr-crit-tokens', label: 'contrast pass' },
          { id: 'lnk-c2', from: 'thr-crit-center', to: 'thr-crit-flow', label: 'split UX' },
        ],
        pins: [],
      };
      return this.save(next);
    }

    return null;
  }
}
