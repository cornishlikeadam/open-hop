import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '../data');
const STATE_PATH = path.join(DATA_DIR, 'board-state.json');

export const MAX_COMPUTERS_PER_PAD = 20;

export function createDefaultRoom(now = Date.now()) {
  return {
    id: 'pad-studio-alpha',
    name: 'Robotic Discipline · Group Pad',
    liveViewingCount: 3,
    members: [
      { id: 'u-lumi', handle: 'lumi-studio', role: 'Designer', color: '#b82914', status: 'Co-piloting VM-01', x: 640, y: 245 },
      { id: 'u-kai', handle: 'kai-builds', role: 'Builder', color: '#1254a1', status: 'Live in VM-02', x: 1055, y: 185 },
      { id: 'u-mira', handle: 'mira-ux', role: 'Designer', color: '#2b7a57', status: 'Reviewing VM-03', x: 255, y: 215 },
    ],
    activeBeacon: null,
    activePoll: {
      id: 'poll-studio-1',
      question: 'Next multiplayer co-hop sprint?',
      createdBy: 'lumi-studio',
      createdAt: now,
      options: [
        { id: 'opt-1', label: 'Spawn Figma + Code agent pair', votes: ['u-lumi', 'u-kai'] },
        { id: 'opt-2', label: 'Live 2700K Lamp Bunny demo', votes: ['u-mira'] },
        { id: 'opt-3', label: 'Multiplayer mini-canvas jam', votes: [] },
      ],
    },
  };
}

export function createSeedState() {
  const now = Date.now();
  const mins = (m) => now - m * 60 * 1000;

  return {
    version: 2,
    maxComputers: MAX_COMPUTERS_PER_PAD,
    room: createDefaultRoom(now),
    lanes: [
      {
        id: 'lane-open',
        title: 'Open Desk',
        eyebrow: '01 · OPEN HARNESS',
        description: 'Live agentic computers anyone in the group pad can inspect or co-pilot.',
        accent: '#fbf3cc',
      },
      {
        id: 'lane-crit',
        title: 'Design Crit',
        eyebrow: '02 · OVERLAY PINS',
        description: 'Shared browser engine viewports with live spatial pins and AA audits.',
        accent: '#e4f2f9',
      },
      {
        id: 'lane-browser',
        title: 'Group Co-Pilot',
        eyebrow: '03 · LIVE MULTIPLAYER',
        description: 'See the exact same agentic computer screen together and hand off tasks live.',
        accent: '#dcf4e8',
      },
      {
        id: 'lane-shipped',
        title: 'Verified Runs',
        eyebrow: '04 · SHIPPED',
        description: 'Completed computer runs and tokens ready for Lamp Bunny Mini.',
        accent: '#eadbc0',
      },
    ],
    threads: [
      {
        id: 'thr-lamp-hero',
        computerId: 'VM-01',
        engineLabel: 'Browser Engine · Full OS',
        agentStatus: 'co-pilot',
        capabilities: ['Browser Engine', 'Shell + Files', '2700K Sync'],
        lastAction: 'Rendered Lamp Bunny hero & passed WCAG 2.1 AA (6.1:1)',
        laneId: 'lane-crit',
        x: 540,
        y: 265,
        title: '2700K Desk Lamp hero computer & AA harness',
        summary: 'Agentic computer running the live Lamp Bunny Mini studio preview — teammates can inspect, pin, and trigger builds together.',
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
            body: 'Booted **VM-01** on the Open Hop harness with a live browser engine viewport. Try running a command in the computer bar or toggle **Design Overlay** (`⌘.` / `Ctrl+.`) to audit contrast live.',
            createdAt: mins(95),
            reactions: { '✨': ['u-lumi', 'u-kai'], '👀': ['u-kai'] },
            pinRef: { x: 24, y: 83, label: 'Primary CTA' },
          },
          {
            id: 'msg-2',
            author: { id: 'u-kai', handle: 'kai-builds', role: 'Builder', color: '#1254a1' },
            body: '@lumi-studio watching **VM-01** live in the group pad — `#b82914` crimson holds 6.1:1 on `#fffdf6`. Ready to hand off to Lamp Bunny Mini.',
            createdAt: mins(12),
            reactions: { '👏': ['u-lumi'] },
          },
        ],
      },
      {
        id: 'thr-browser-rail',
        computerId: 'VM-02',
        engineLabel: 'Browser Engine · Co-Pilot',
        agentStatus: 'running',
        capabilities: ['Browser Engine', 'Live Co-View', 'Web Apps'],
        lastAction: 'Synced live viewport with 3 teammates in Group Pad',
        laneId: 'lane-browser',
        x: 1005,
        y: 110,
        title: 'Shared group computer + multiplayer co-pilot view',
        summary: 'Every node is an agentic computer surfaced through a browser engine — up to 20 per pad, all visible live to your group.',
        contextUrl: 'https://openhop.studio/vm-02',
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
            body: 'Up to **20 agentic computers** can run side-by-side on one Open Hop pad, each using a browser engine as its universal interface for apps, terminals, docs, or multiplayer fun.',
            createdAt: mins(70),
            reactions: { '🔥': ['u-lumi'] },
          },
          {
            id: 'msg-4',
            author: { id: 'u-lumi', handle: 'lumi-studio', role: 'Designer', color: '#b82914' },
            body: 'Everyone in the group pad sees the exact same computer state live — drop spatial pins `(x%, y%)` or fire a **Ping Group** beacon so teammates hop right to your frame.',
            createdAt: mins(24),
            reactions: { '✨': ['u-kai'] },
          },
        ],
      },
      {
        id: 'thr-memory-gate',
        computerId: 'VM-03',
        engineLabel: 'Browser Engine · Consent Gate',
        agentStatus: 'ready',
        capabilities: ['Browser Engine', 'Consent Gate', 'Local Memory'],
        lastAction: 'Awaiting group approval before writing studio memory',
        laneId: 'lane-open',
        x: 75,
        y: 115,
        title: 'Consent-first agent harness & Lamp Bunny gate',
        summary: 'Agentic computers ask before mutating shared state — and pulse Lamp Bunny Mini when a teammate requests approval.',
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
            body: 'Each computer stays sandboxed inside the Open Hop harness until you click **Approve** — sage pills mark verified actions synced to your group pad.',
            createdAt: mins(50),
            reactions: { '👏': ['u-lumi'] },
          },
        ],
      },
      {
        id: 'thr-tokens-v1',
        computerId: 'VM-04',
        engineLabel: 'Browser Engine · Design Build',
        agentStatus: 'ready',
        capabilities: ['Browser Engine', 'CSS Audit', 'WCAG AA'],
        lastAction: 'Verified Pop Art × Clay palette across 4 viewports',
        laneId: 'lane-shipped',
        x: 1005,
        y: 470,
        title: 'Pop Art × Clay token parity computer (WCAG AA)',
        summary: 'Automated visual-QA computer verifying cream `#f4e9cf`, ink `#090406`, crimson `#b82914`, cobalt `#1254a1`, and sage `#2b7a57`.',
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
      { id: 'lnk-1', from: 'thr-lamp-hero', to: 'thr-memory-gate', label: 'consent gate' },
      { id: 'lnk-2', from: 'thr-lamp-hero', to: 'thr-browser-rail', label: 'live co-view' },
      { id: 'lnk-3', from: 'thr-lamp-hero', to: 'thr-tokens-v1', label: 'AA audit' },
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
        parsed.maxComputers = MAX_COMPUTERS_PER_PAD;
        if (!parsed.room) parsed.room = createDefaultRoom();
        parsed.threads = (parsed.threads || []).map((t, idx) => ({
          ...t,
          computerId: t.computerId || `VM-${String(idx + 1).padStart(2, '0')}`,
          engineLabel: t.engineLabel || 'Browser Engine · Full OS',
          agentStatus: t.agentStatus || (t.state === 'RESOLVED' ? 'ready' : 'running'),
          capabilities: Array.isArray(t.capabilities)
            ? t.capabilities
            : ['Browser Engine', 'Agent Harness', 'Live Co-View'],
          lastAction: t.lastAction || 'Browser engine interface active on Open Hop harness',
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
      description: String(description || 'Open lane for collaborative agentic computers.').trim().slice(0, 140),
      accent: accent || '#fbf3cc',
    };
    this.state.lanes.push(lane);
    this.save();
    return lane;
  }

  createThread({
    laneId,
    title,
    body,
    contextUrl,
    specimenId,
    author,
    pinRef,
    x,
    y,
    connectToId,
    linkLabel,
    capabilities,
  }) {
    if (this.state.threads.length >= MAX_COMPUTERS_PER_PAD) {
      const err = new Error(`Pad limit reached: max ${MAX_COMPUTERS_PER_PAD} live agentic computers per Open Hop pad.`);
      err.statusCode = 400;
      throw err;
    }
    const lane = this.state.lanes.find((l) => l.id === laneId) || this.state.lanes[0];
    const now = Date.now();
    const firstMsgId = `msg-${crypto.randomUUID().slice(0, 8)}`;
    const count = this.state.threads.length;
    const defaultX = Math.round(240 + ((count * 173) % 720));
    const defaultY = Math.round(140 + ((count * 127) % 360));
    const nextNum = String(count + 1).padStart(2, '0');
    const thread = {
      id: `thr-${crypto.randomUUID().slice(0, 8)}`,
      computerId: `VM-${nextNum}`,
      engineLabel: 'Browser Engine · Full OS',
      agentStatus: 'running',
      capabilities: Array.isArray(capabilities) && capabilities.length
        ? capabilities.slice(0, 3)
        : ['Browser Engine', 'Agent Harness', 'Live Co-View'],
      lastAction: `Booted VM-${nextNum} via Open Hop harness`,
      laneId: lane.id,
      x: Number.isFinite(Number(x)) ? Math.round(Number(x)) : defaultX,
      y: Number.isFinite(Number(y)) ? Math.round(Number(y)) : defaultY,
      title: String(title || '').trim().slice(0, 120),
      summary: String(body || '').trim().slice(0, 180),
      contextUrl: String(contextUrl || '').trim().slice(0, 400),
      specimenId: specimenId || 'custom-note',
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
        label: String(linkLabel || 'bus link').trim().slice(0, 32),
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

  runComputerTask(threadId, { command, author }) {
    const thread = this.state.threads.find((t) => t.id === threadId);
    if (!thread) return null;
    const cleanCmd = String(command || '').trim().slice(0, 260);
    if (!cleanCmd) return null;
    const now = Date.now();
    thread.agentStatus = 'co-pilot';
    thread.lastAction = `${thread.computerId || 'VM'} ran: ${cleanCmd}`;
    thread.lastReplyAt = now;
    const message = {
      id: `msg-${crypto.randomUUID().slice(0, 8)}`,
      author: {
        id: 'agent-harness',
        handle: `${(thread.computerId || 'vm-01').toLowerCase()}-agent`,
        role: 'Agentic Computer',
        color: '#1254a1',
      },
      body: `**@${author.handle}** → \`${cleanCmd}\` — executed live inside the **${thread.computerId || 'VM'}** browser engine harness and synced to the group pad.`,
      createdAt: now,
      reactions: { '⚡': [author.id] },
    };
    thread.messages.push(message);
    this.save();
    return { thread, message };
  }

  triggerBeacon({ x, y, threadId, note, author }) {
    if (!this.state.room) this.state.room = createDefaultRoom();
    const beacon = {
      id: `bcn-${crypto.randomUUID().slice(0, 8)}`,
      x: Math.round(Number(x) || 640),
      y: Math.round(Number(y) || 320),
      threadId: threadId || null,
      note: String(note || 'Hop to my view!').trim().slice(0, 80),
      by: author?.handle || 'guest',
      color: author?.color || '#b82914',
      createdAt: Date.now(),
    };
    this.state.room.activeBeacon = beacon;
    this.save();
    return beacon;
  }

  votePoll(optionId, voterKey) {
    if (!this.state.room) this.state.room = createDefaultRoom();
    const poll = this.state.room.activePoll;
    if (!poll) return null;
    const target = poll.options.find((o) => o.id === optionId);
    if (!target) return null;
    const key = String(voterKey || 'guest').slice(0, 64);
    const already = target.votes.includes(key);
    for (const opt of poll.options) {
      opt.votes = opt.votes.filter((v) => v !== key);
    }
    if (!already) {
      target.votes.push(key);
    }
    this.save();
    return poll;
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
        room: {
          ...createDefaultRoom(now),
          name: 'Robotic Discipline · Co-Build Swarm',
        },
        threads: [
          {
            id: 'thr-res-hub',
            computerId: 'VM-01',
            engineLabel: 'Browser Engine · Swarm Hub',
            agentStatus: 'co-pilot',
            capabilities: ['Browser Engine', 'Shell + Git', 'Live Co-View'],
            lastAction: 'Orchestrating 4 linked agentic computers live',
            laneId: 'lane-open',
            x: 540,
            y: 255,
            title: 'Robotic Discipline · Group Agent Swarm Hub',
            summary: 'Central agentic computer coordinating research, code, and live browser previews across your group pad.',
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
                body: 'Spawn up to **20 agentic computers** around this hub — every group member watches the same browser engine interfaces live.',
                createdAt: mins(40),
                reactions: { '✨': ['u-lumi'] },
              },
            ],
          },
          {
            id: 'thr-res-tactile',
            computerId: 'VM-02',
            engineLabel: 'Browser Engine · Hardware Bridge',
            agentStatus: 'running',
            capabilities: ['Browser Engine', 'Lamp Bunny 2700K', '4-DOF Ears'],
            lastAction: 'Streaming 2700K completion cues to Lamp Bunny Mini',
            laneId: 'lane-crit',
            x: 75,
            y: 120,
            title: 'Lamp Bunny Mini × Physical Desk Cues VM',
            summary: 'Dedicated agentic computer bridging browser events into 2700K desk glow and 4-DOF ear gestures.',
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
                body: 'When any computer in the group finishes a run, Lamp Bunny Mini gives a quiet 2700K brow glow instead of noisy notifications.',
                createdAt: mins(18),
                reactions: { '👏': ['u-lumi'] },
              },
            ],
          },
          {
            id: 'thr-res-consent',
            computerId: 'VM-03',
            engineLabel: 'Browser Engine · Consent Gate',
            agentStatus: 'ready',
            capabilities: ['Browser Engine', 'Consent Gate', 'Signed Cookie'],
            lastAction: 'Holding sandboxed writes for explicit group approval',
            laneId: 'lane-open',
            x: 1005,
            y: 120,
            title: 'Consent-First Harness & Group Auth VM',
            summary: 'Zero dark patterns: sandboxed agent actions pause at a crisp approval pill before syncing to the shared pad.',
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
                body: 'Signed `HttpOnly` handle cookies + CSRF double-submit let teammates join a group pad in two seconds.',
                createdAt: mins(14),
                reactions: { '🔥': ['u-lumi'] },
              },
            ],
          },
          {
            id: 'thr-res-motion',
            computerId: 'VM-04',
            engineLabel: 'Browser Engine · QA Runner',
            agentStatus: 'ready',
            capabilities: ['Browser Engine', '60fps Check', 'WCAG AA'],
            lastAction: 'Passed 60fps GPU & WCAG 2.1 AA contrast check',
            laneId: 'lane-shipped',
            x: 1005,
            y: 465,
            title: '60fps GPU Motion & WCAG 2.1 AA Verifier VM',
            summary: 'Dedicated QA computer checking every surface stays on `transform`, `opacity`, and `clip-path` with AA contrast.',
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
          { id: 'lnk-r1', from: 'thr-res-hub', to: 'thr-res-tactile', label: 'hardware bus' },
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
        room: {
          ...createDefaultRoom(now),
          name: 'Open Hop · Multiplayer Play & Utility Pad',
          activePoll: {
            id: 'poll-play-1',
            question: 'Group multiplayer activity right now?',
            createdBy: 'kai-builds',
            createdAt: now,
            options: [
              { id: 'opt-1', label: 'Co-design a 3-screen jam in VM-01', votes: ['u-lumi'] },
              { id: 'opt-2', label: 'Live browser music + canvas synth', votes: ['u-kai', 'u-mira'] },
              { id: 'opt-3', label: 'Speed-run WCAG contrast audit', votes: [] },
            ],
          },
        },
        threads: [
          {
            id: 'thr-crit-center',
            computerId: 'VM-01',
            engineLabel: 'Browser Engine · Live Stage',
            agentStatus: 'co-pilot',
            capabilities: ['Browser Engine', 'Group Stage', 'Live Sync'],
            lastAction: 'Shared live stage open for all group cursors',
            laneId: 'lane-crit',
            x: 540,
            y: 255,
            title: 'Multiplayer Live Stage & Co-Creation Computer',
            summary: 'Everyone in the group sees the same live viewport simultaneously — drop pins, vote in Group Pulse, or run shared prompts.',
            contextUrl: 'https://openhop.studio/live-stage',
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
                body: 'Click **Ping Group** on the bottom bar to pull every teammate into this live computer viewport, or vote in **Group Pulse**!',
                createdAt: mins(5),
                reactions: { '✨': ['u-lumi'] },
              },
            ],
          },
          {
            id: 'thr-crit-tokens',
            computerId: 'VM-02',
            engineLabel: 'Browser Engine · Palette Toy',
            agentStatus: 'ready',
            capabilities: ['Browser Engine', 'Live Tokens', 'WCAG AA'],
            lastAction: 'Sharing live Pop-Clay palette swatches with group',
            laneId: 'lane-shipped',
            x: 75,
            y: 255,
            title: 'Shared Pop Art × Clay Swatch Synth Computer',
            summary: 'Multiplayer design utility where anyone can press `⌘.` to remix palettes while the harness keeps WCAG AA intact.',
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
            computerId: 'VM-03',
            engineLabel: 'Browser Engine · Co-Pilot Split',
            agentStatus: 'running',
            capabilities: ['Browser Engine', 'Co-Pilot Chat', 'Live Pins'],
            lastAction: 'Ready for multi-user task handoff',
            laneId: 'lane-browser',
            x: 1005,
            y: 255,
            title: 'Co-Pilot Split Computer & Group Queue',
            summary: 'Watch the agent execute inside the browser engine on the left while teammates drop prompts and pins on the right.',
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
                body: 'Open two browser tabs of Open Hop side-by-side to watch live cursors, beacons, and group votes sync in real time.',
                createdAt: mins(12),
                reactions: { '👀': ['u-lumi'] },
              },
            ],
          },
        ],
        links: [
          { id: 'lnk-c1', from: 'thr-crit-center', to: 'thr-crit-tokens', label: 'live remix' },
          { id: 'lnk-c2', from: 'thr-crit-center', to: 'thr-crit-flow', label: 'co-pilot bus' },
        ],
        pins: [],
      };
      return this.save(next);
    }

    return null;
  }
}
