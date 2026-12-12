import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import {
  DEFAULT_PERMISSIONS,
  OPENBOT_HARNESSES,
  createDefaultControl,
  createDefaultFiles,
  validateRelativePath,
  fetchLiveBrowserPage,
  runSandboxedShell,
  checkActionPermission,
  planAgentToolCalls,
  createAuditEntry,
  maskSensitivePreview,
} from './computer-runtime.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const IS_SERVERLESS = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
const DATA_DIR = IS_SERVERLESS ? os.tmpdir() : path.resolve(__dirname, '../data');
const STATE_PATH = path.join(DATA_DIR, 'open-hop-board-state.json');

export const MAX_COMPUTERS_PER_PAD = 20;
export const SHARED_MAX_BOARDS = 3;
export const SHARED_MAX_PANES = 6;

export function createDefaultSkills(now = Date.now()) {
  return [
    {
      id: 'skill-site-audit',
      name: 'Live Site Snapshot & Notes',
      description: 'Navigates the computer browser to a URL, extracts DOM refs, and appends findings to notes.md.',
      author: 'lumi-studio',
      createdAt: now,
      steps: [
        { action: 'snapshot', input: {} },
        { action: 'files_list', input: { path: '' } },
      ],
    },
    {
      id: 'skill-workspace-check',
      name: 'Workspace Inventory Check',
      description: 'Lists workspace files and inspects policy.json inside the selected computer.',
      author: 'kai-builds',
      createdAt: now,
      steps: [
        { action: 'files_list', input: { path: '' } },
        { action: 'files_read', input: { path: 'policy.json' } },
      ],
    },
  ];
}

function normalizeComputer(t, idx = 0) {
  const computerId = t.computerId || `VM-${String(idx + 1).padStart(2, '0')}`;
  const defaultBrowserUrl = t.contextUrl || 'https://lampbunnyold.vercel.app';
  return {
    ...t,
    computerId,
    harnessId: t.harnessId || (idx === 0 ? 'langgraph-ts' : idx === 1 ? 'claude-sdk' : idx === 2 ? 'google-adk' : 'open-hop-native'),
    engineLabel: t.engineLabel || 'Browser Engine · OpenBot VM',
    computerState: t.computerState || 'running',
    agentStatus: t.agentStatus || (t.state === 'RESOLVED' ? 'ready' : 'running'),
    capabilities: Array.isArray(t.capabilities)
      ? t.capabilities
      : ['Browser Engine', 'Workspace Files', 'Policy Gate'],
    lastAction: t.lastAction || 'Browser engine interface active on Open Hop harness',
    permissions: { ...DEFAULT_PERMISSIONS, ...(t.permissions || {}) },
    control: { ...createDefaultControl(), ...(t.control || {}) },
    browser: {
      url: defaultBrowserUrl,
      title: t.title || computerId,
      description: t.summary || '',
      snapshotId: 1,
      fetchedAt: t.lastReplyAt || Date.now(),
      textPreview: t.summary || 'Use the live URL bar or Agent Command Bar to browse real pages.',
      refs: [
        { ref: 'r1', role: 'heading', label: t.title || computerId },
        ...(defaultBrowserUrl.startsWith('http')
          ? [{ ref: 'r2', role: 'link', label: defaultBrowserUrl, href: defaultBrowserUrl }]
          : []),
      ],
      statusCode: 200,
      engine: 'open-hop-http-dom',
      ...(t.browser || {}),
    },
    files: t.files && typeof t.files === 'object' ? t.files : createDefaultFiles(computerId, t.title),
    x: Number.isFinite(t.x) ? t.x : 140 + (idx % 3) * 380,
    y: Number.isFinite(t.y) ? t.y : 140 + Math.floor(idx / 3) * 280,
  };
}

export function createDefaultRoom(now = Date.now()) {
  return {
    id: 'pad-studio-alpha',
    name: 'Open Hop · Group Desk',
    liveViewingCount: 0,
    members: [
      { id: 'u-maya', handle: 'maya', role: 'Designer', color: '#2563eb', status: 'Example profile', isSample: true, x: 540, y: 175 },
      { id: 'u-devon', handle: 'devon', role: 'Builder', color: '#15803d', status: 'Example profile', isSample: true, x: 960, y: 195 },
      { id: 'u-aria', handle: 'aria', role: 'Creator', color: '#7c3aed', status: 'Example profile', isSample: true, x: 190, y: 420 },
    ],
    activeBeacon: null,
    activePoll: {
      id: 'poll-studio-1',
      question: 'What should we do next on this pad?',
      createdBy: 'open-hop',
      createdAt: now,
      options: [
        { id: 'opt-1', label: 'Watch YouTube + chat in Free Voice', votes: [] },
        { id: 'opt-2', label: 'Try Stranger Mode (3+3 boards)', votes: [] },
        { id: 'opt-3', label: 'Order lunch with the group lunch picker', votes: [] },
      ],
    },
  };
}

export function createPromptEngineerComputer(now = Date.now()) {
  const mins = (m) => now - m * 60 * 1000;
  return {
    id: 'thr-prompt-engineer',
    computerId: 'PROMPT',
    engineLabel: 'Prompt Engineer Map',
    agentStatus: 'ready',
    capabilities: ['Seed Map', 'Heat + Blend', 'Open as Doc'],
    lastAction: 'Type a seed · Stretch covers VIDEO/FOOD · pull family boards across the paper',
    laneId: 'lane-open',
    x: 1185,
    y: 120,
    w: 318,
    h: 266,
    title: 'Prompt Engineer · Seed Map',
    summary: 'A particular board on the Pad. Stretch puts Tone, Audience, Format on the paper over VIDEO and FOOD. Pull those boards across the field.',
    contextUrl: 'hop://prompts?q=love',
    specimenId: 'prompt-engineer',
    state: 'OPEN',
    pinned: false,
    starredBy: [],
    resolutionId: null,
    author: { id: 'u-open-hop', handle: 'open-hop', role: 'Guide', color: '#c82e23' },
    createdAt: mins(20),
    lastReplyAt: mins(2),
    messages: [
      {
        id: 'msg-pe1',
        author: { id: 'u-open-hop', handle: 'open-hop', role: 'Guide', color: '#c82e23' },
        body: 'This is the Prompt Engineer. Type a seed, drag Tone / Audience / Format / Constraints / Wild / Length (add Stakes and Voice with **8**), then **Copy** or **Open as doc**.',
        createdAt: mins(2),
        reactions: {},
      },
    ],
  };
}

export function createSeedState() {
  const now = Date.now();
  const mins = (m) => now - m * 60 * 1000;

  return {
    version: 3,
    maxComputers: MAX_COMPUTERS_PER_PAD,
    runs: [],
    room: createDefaultRoom(now),
    lanes: [
      {
        id: 'lane-open',
        title: 'Everyday Desk',
        eyebrow: '01 · START HERE',
        description: 'Tutorial + everyday live tabs anyone can open, play, and ask AI about.',
        accent: '#fbf3cc',
      },
      {
        id: 'lane-crit',
        title: 'Watch & Inspo',
        eyebrow: '02 · MEDIA & IDEAS',
        description: 'Live YouTube videos, moodboards, and creative inspiration cards.',
        accent: '#e4f2f9',
      },
      {
        id: 'lane-browser',
        title: 'Hangout & Utilities',
        eyebrow: '03 · MULTIPLAYER',
        description: 'Voice, Stranger 3+3, group lunch orders, and study helpers.',
        accent: '#dcf4e8',
      },
      {
        id: 'lane-shipped',
        title: 'Build & AI Crew',
        eyebrow: '04 · REAL TOOLS',
        description: 'Real interactive terminal and open-source free AI workers.',
        accent: '#eadbc0',
      },
    ],
    threads: [
      {
        id: 'thr-lamp-hero',
        computerId: 'GUIDE',
        engineLabel: 'Easy 3-Step Guide',
        agentStatus: 'ready',
        capabilities: ['Easy Guide', 'Click Any Card', 'Ask AI'],
        lastAction: 'Ready — tap any demo card on your desk to try it!',
        laneId: 'lane-open',
        x: 90,
        y: 120,
        title: 'Start Here · How Open Hop Works',
        summary: '1. Tap any box to open it. 2. Ask AI anything inside a box. 3. Use Voice, Stranger 3+3, or Profile at the top!',
        contextUrl: 'hop://tutorial-guide',
        specimenId: 'tutorial-guide',
        state: 'OPEN',
        pinned: true,
        starredBy: [],
        resolutionId: null,
        author: { id: 'u-open-hop', handle: 'open-hop', role: 'Guide', color: '#c82e23' },
        createdAt: mins(95),
        lastReplyAt: mins(8),
        messages: [
          {
            id: 'msg-1',
            author: { id: 'u-open-hop', handle: 'open-hop', role: 'Guide', color: '#c82e23' },
            body: 'Welcome to **Open Hop**! Every box on this desk is a live mini-computer you can share with friends. Click **YouTube**, **Hangout**, **Prompts**, **Terminal**, or **DoorDash** to try them right now!',
            createdAt: mins(95),
            reactions: {},
          },
          {
            id: 'msg-2',
            author: { id: 'u-open-hop', handle: 'open-hop', role: 'Guide', color: '#c82e23' },
            body: 'Tip: open **Profiles** at the top to see public and friends-only libraries.',
            createdAt: mins(8),
            reactions: {},
          },
        ],
      },
      {
        id: 'thr-youtube-demo',
        computerId: 'VIDEO',
        engineLabel: 'Live YouTube Player',
        agentStatus: 'running',
        capabilities: ['Live Video', 'Ask AI About Video'],
        lastAction: 'Playing live YouTube embed · ask AI for a breakdown',
        laneId: 'lane-crit',
        x: 455,
        y: 120,
        title: 'YouTube · ATP & Respiration (CrashCourse, captioned)',
        summary: 'Click this box to watch the real YouTube stream right inside Open Hop and ask the screen-aware AI about it.',
        contextUrl: 'https://www.youtube.com/watch?v=00jbG_cfGuQ',
        specimenId: 'youtube-live',
        state: 'OPEN',
        pinned: false,
        starredBy: [],
        resolutionId: null,
        author: { id: 'u-open-hop', handle: 'open-hop', role: 'Guide', color: '#c82e23' },
        createdAt: mins(65),
        lastReplyAt: mins(14),
        messages: [
          {
            id: 'msg-yt1',
            author: { id: 'u-open-hop', handle: 'open-hop', role: 'Guide', color: '#c82e23' },
            body: 'Dropped my favorite build & study stream here! Open it to hit Play or type a question in **Ask AI** below the video.',
            createdAt: mins(14),
            reactions: {},
          },
        ],
      },
      {
        id: 'thr-browser-rail',
        computerId: 'HANGOUT',
        engineLabel: 'Voice + Stranger 3+3',
        agentStatus: 'co-pilot',
        capabilities: ['Free Voice', 'Stranger 3+3'],
        lastAction: 'Voice ready',
        laneId: 'lane-browser',
        x: 820,
        y: 120,
        title: 'Hangout · Voice & Stranger 3+3',
        summary: 'Talk with voice, or meet another Pad in Stranger 3+3 and show three boxes each.',
        contextUrl: 'hop://hangout-demo',
        specimenId: 'hangout-demo',
        state: 'OPEN',
        pinned: false,
        starredBy: [],
        resolutionId: null,
        author: { id: 'u-open-hop', handle: 'open-hop', role: 'Guide', color: '#c82e23' },
        createdAt: mins(50),
        lastReplyAt: mins(5),
        messages: [
          {
            id: 'msg-3',
            author: { id: 'u-open-hop', handle: 'open-hop', role: 'Guide', color: '#c82e23' },
            body: 'Hit **Voice (Free)** at the top to talk live, or **Stranger 3+3** to share 3 of your boards with someone new (6 boards side-by-side)!',
            createdAt: mins(5),
            reactions: {},
          },
        ],
      },
      {
        id: 'thr-terminal-demo',
        computerId: 'SHELL',
        engineLabel: 'Interactive Terminal',
        agentStatus: 'running',
        capabilities: ['Real xterm.js', 'WebContainer', 'AI Code Helper'],
        lastAction: 'Terminal booted · type help, ls, or node -v',
        laneId: 'lane-shipped',
        x: 90,
        y: 425,
        title: 'Live Terminal · Real Interactive Shell',
        summary: 'Open this box to type real terminal commands in xterm.js and ask AI to explain or fix any output.',
        contextUrl: 'terminal://open-hop-shell',
        specimenId: 'terminal-tab',
        state: 'OPEN',
        pinned: false,
        starredBy: [],
        resolutionId: null,
        author: { id: 'u-open-hop', handle: 'open-hop', role: 'Guide', color: '#c82e23' },
        createdAt: mins(42),
        lastReplyAt: mins(9),
        messages: [
          {
            id: 'msg-term1',
            author: { id: 'u-open-hop', handle: 'open-hop', role: 'Guide', color: '#c82e23' },
            body: 'Real interactive terminal ready! Open this card and jump to the **Shell** tab to run commands live.',
            createdAt: mins(9),
            reactions: {},
          },
        ],
      },
      {
        id: 'thr-memory-gate',
        computerId: 'FOOD',
        engineLabel: 'Everyday Utility Demo',
        agentStatus: 'ready',
        capabilities: ['Group Cart', 'Split Cost', 'AI Budget Picker'],
        lastAction: '3 items in group cart · $24.50 split 2 ways',
        laneId: 'lane-browser',
        x: 455,
        y: 425,
        title: 'Group lunch picker (example prices)',
        summary: 'Pick food with friends right on the pad, toggle items in the cart, and ask AI to keep the order under $20.',
        contextUrl: 'hop://doordash-utility',
        specimenId: 'doordash-utility',
        state: 'OPEN',
        pinned: false,
        starredBy: [],
        resolutionId: null,
        author: { id: 'u-open-hop', handle: 'open-hop', role: 'Guide', color: '#c82e23' },
        createdAt: mins(32),
        lastReplyAt: mins(11),
        messages: [
          {
            id: 'msg-5',
            author: { id: 'u-open-hop', handle: 'open-hop', role: 'Guide', color: '#c82e23' },
            body: 'Example cart: Ramen, Crispy Tacos and Brown Sugar Boba. Click **Ask AI** to split the bill or pick something under $20.',
            createdAt: mins(11),
            reactions: {},
          },
        ],
      },
      {
        id: 'thr-tokens-v1',
        computerId: 'INSPO',
        engineLabel: 'Visual Moodboard',
        agentStatus: 'ready',
        capabilities: ['90s Clay & Arcade', 'Save to Library', 'Color Swatches'],
        lastAction: 'Clay Light & Arcade Dark color kit ready',
        laneId: 'lane-crit',
        x: 820,
        y: 425,
        title: '90s Clay & Arcade Moodboard',
        summary: 'Collect colors, retro hardware inspo, and save your favorite boards into Public or Friends-Only Profile Libraries.',
        contextUrl: 'hop://inspo-board',
        specimenId: 'inspo-board',
        state: 'OPEN',
        pinned: false,
        starredBy: [],
        resolutionId: null,
        author: { id: 'u-open-hop', handle: 'open-hop', role: 'Guide', color: '#c82e23' },
        createdAt: mins(25),
        lastReplyAt: mins(4),
        messages: [
          {
            id: 'msg-6',
            author: { id: 'u-open-hop', handle: 'open-hop', role: 'Guide', color: '#c82e23' },
            body: 'Try flipping **Arcade Dark / Clay Light** at the top right to see both themes live!',
            createdAt: mins(4),
            reactions: {},
          },
        ],
      },
      createPromptEngineerComputer(now),
    ],
    links: [
      { id: 'lnk-1', from: 'thr-lamp-hero', to: 'thr-youtube-demo', label: 'watch' },
      { id: 'lnk-2', from: 'thr-lamp-hero', to: 'thr-browser-rail', label: 'hangout' },
      { id: 'lnk-3', from: 'thr-lamp-hero', to: 'thr-terminal-demo', label: 'build' },
      { id: 'lnk-4', from: 'thr-youtube-demo', to: 'thr-memory-gate', label: 'lunch' },
      { id: 'lnk-5', from: 'thr-browser-rail', to: 'thr-tokens-v1', label: 'inspo' },
      { id: 'lnk-6', from: 'thr-lamp-hero', to: 'thr-prompt-engineer', label: 'prompts' },
    ],
    pins: [
      {
        id: 'pin-1',
        threadId: 'thr-lamp-hero',
        x: 24,
        y: 83,
        selector: '[data-inspect="hero-cta"]',
        label: 'Start Here button',
        note: 'Super clear first step for new visitors.',
        authorHandle: 'open-hop',
        createdAt: mins(90),
      },
    ],
  };
}

export class BoardStore {
  constructor(filePath = STATE_PATH) {
    this.filePath = filePath;
    this.state = this.load();
  }

  hydrateState(rawState) {
    const parsed = { ...rawState };
    if (!Array.isArray(parsed.links)) parsed.links = [];
    if (!Array.isArray(parsed.pins)) parsed.pins = [];
    if (!Array.isArray(parsed.approvals)) parsed.approvals = [];
    if (!Array.isArray(parsed.audit)) parsed.audit = [];
    if (!Array.isArray(parsed.skills)) parsed.skills = createDefaultSkills();
    parsed.maxComputers = parsed.shared ? SHARED_MAX_PANES : MAX_COMPUTERS_PER_PAD;
    if (!parsed.room) parsed.room = createDefaultRoom();
    if (!parsed.room.livePeers || typeof parsed.room.livePeers !== 'object') {
      parsed.room.livePeers = {};
    }
    parsed.threads = (parsed.threads || []).map((t, idx) => normalizeComputer(t, idx));
    if (
      !parsed.shared &&
      parsed.threads.length < MAX_COMPUTERS_PER_PAD &&
      !parsed.threads.some((t) => t.specimenId === 'prompt-engineer')
    ) {
      parsed.threads.push(normalizeComputer(createPromptEngineerComputer(), parsed.threads.length));
      const hasGuide = parsed.threads.some((t) => t.id === 'thr-lamp-hero');
      const hasLink = parsed.links.some((l) => l.to === 'thr-prompt-engineer');
      if (hasGuide && !hasLink) {
        parsed.links.push({ id: 'lnk-6', from: 'thr-lamp-hero', to: 'thr-prompt-engineer', label: 'prompts' });
      }
    }
    return parsed;
  }

  load() {
    try {
      if (fs.existsSync(this.filePath)) {
        const raw = fs.readFileSync(this.filePath, 'utf8');
        const parsed = JSON.parse(raw);
        if ((parsed.version || 0) >= 3) {
          return this.hydrateState(parsed);
        }
      }
    } catch {
      // fall through to fresh seed
    }
    const seed = this.hydrateState(createSeedState());
    seed.audit = [
      createAuditEntry({
        computerId: 'PAD',
        action: 'pad.boot',
        actor: 'system',
        outcome: 'succeeded',
        detail: `Booted Open Hop harness (${seed.threads.length}/${MAX_COMPUTERS_PER_PAD} live computers)`,
      }),
    ];
    this.save(seed);
    return seed;
  }

  save(nextState = this.state) {
    this.state = this.hydrateState(nextState);
    try {
      fs.mkdirSync(path.dirname(this.filePath), { recursive: true });
      const tmp = `${this.filePath}.${crypto.randomBytes(4).toString('hex')}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify(this.state, null, 2), 'utf8');
      fs.renameSync(tmp, this.filePath);
    } catch {
      // Serverless / read-only FS fallback: keep authoritative state in warm memory
    }
    return this.state;
  }

  getBoard() {
    // Prune stale multiplayer remote peers older than 20s
    if (this.state.room?.livePeers) {
      const now = Date.now();
      for (const [key, peer] of Object.entries(this.state.room.livePeers)) {
        if (!peer || now - (peer.at || 0) > 20000) {
          delete this.state.room.livePeers[key];
        }
      }
    }
    return this.state;
  }

  // Turn a fresh Pad into an empty board two people share.
  makeShared({ title, by }) {
    if (this.state.shared) return this.state.shared;
    this.state.threads = [];
    this.state.links = [];
    this.state.pins = [];
    this.state.shared = {
      title: String(title || 'Shared board').trim().slice(0, 80),
      createdBy: by || null,
      createdAt: Date.now(),
      maxBoards: SHARED_MAX_BOARDS,
      maxPanes: SHARED_MAX_PANES,
    };
    this.state.maxComputers = SHARED_MAX_PANES;
    this.save();
    return this.state.shared;
  }

  recordAudit({ computerId, threadId, action, actor, outcome = 'succeeded', detail = '' }) {
    if (!Array.isArray(this.state.audit)) this.state.audit = [];
    const entry = createAuditEntry({ computerId, threadId, action, actor, outcome, detail });
    this.state.audit.unshift(entry);
    if (this.state.audit.length > 200) this.state.audit.length = 200;
    return entry;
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
    harnessId,
    paneOf,
    paneRole,
    paneIndex,
  }) {
    if (this.state.shared) {
      const sharedErr = (msg) => Object.assign(new Error(msg), { statusCode: 400 });
      if (this.state.threads.length >= SHARED_MAX_PANES) throw sharedErr(`A shared board holds ${SHARED_MAX_PANES} panes in total.`);
      if (!paneOf && this.state.threads.filter((t) => !t.paneOf).length >= SHARED_MAX_BOARDS) {
        throw sharedErr(`A shared board holds ${SHARED_MAX_BOARDS} boards. Split one of them instead.`);
      }
    }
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
    const cleanTitle = String(title || '').trim().slice(0, 120);
    const cleanUrl = String(contextUrl || '').trim().slice(0, 400);
    const thread = normalizeComputer(
      {
        id: `thr-${crypto.randomUUID().slice(0, 8)}`,
        computerId: `VM-${nextNum}`,
        harnessId: harnessId || 'open-hop-native',
        engineLabel: 'Browser Engine · OpenBot VM',
        computerState: 'running',
        agentStatus: 'running',
        capabilities:
          Array.isArray(capabilities) && capabilities.length
            ? capabilities.slice(0, 3)
            : ['Browser Engine', 'Workspace Files', 'Policy Gate'],
        lastAction: `Booted VM-${nextNum} via Open Hop harness`,
        laneId: lane.id,
        x: Number.isFinite(Number(x)) ? Math.round(Number(x)) : defaultX,
        y: Number.isFinite(Number(y)) ? Math.round(Number(y)) : defaultY,
        title: cleanTitle,
        summary: String(body || '').trim().slice(0, 180),
        contextUrl: cleanUrl,
        specimenId: specimenId || 'custom-note',
        ...(paneOf && this.state.threads.some((t) => t.id === paneOf)
          ? {
              paneOf: String(paneOf),
              paneRole: String(paneRole || 'browser').slice(0, 24),
              paneIndex: Number.isFinite(Number(paneIndex)) ? Number(paneIndex) : 0,
            }
          : {}),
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
      },
      count
    );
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
    this.recordAudit({
      computerId: thread.computerId,
      threadId: thread.id,
      action: 'computer.spawn',
      actor: author?.handle || 'guest',
      detail: `Spawned ${thread.computerId} (${thread.harnessId}): ${cleanTitle}`,
    });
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
    if (Number.isFinite(Number(patch.w))) {
      thread.w = Math.round(Number(patch.w));
    }
    if (Number.isFinite(Number(patch.h))) {
      thread.h = Math.round(Number(patch.h));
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
    thread.v = (Number(thread.v) || 0) + 1;
    thread.updatedAt = new Date().toISOString();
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

  // Remove one split pane (never a root board) and everything attached to it.
  removePane(threadId) {
    const thread = this.state.threads.find((t) => t.id === threadId);
    if (!thread || !thread.paneOf) return false;
    this.state.threads = this.state.threads.filter((t) => t.id !== threadId);
    this.state.links = (this.state.links || []).filter((l) => l.from !== threadId && l.to !== threadId);
    this.state.pins = (this.state.pins || []).filter((p) => p.threadId !== threadId);
    this.save();
    return true;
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

    // Deleting the last message removes the empty thread, so no ghost threads stay behind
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

  getComputerStatus(threadId) {
    const thread = this.state.threads.find((t) => t.id === threadId);
    if (!thread) return null;
    const computerAudit = (this.state.audit || [])
      .filter((a) => a.threadId === thread.id || a.computerId === thread.computerId)
      .slice(0, 30);
    const pendingApprovals = (this.state.approvals || []).filter(
      (a) => a.threadId === thread.id && a.status === 'waiting'
    );
    return {
      configured: true,
      id: thread.id,
      computerId: thread.computerId,
      harnessId: thread.harnessId || 'open-hop-native',
      state: thread.computerState || 'running',
      permissions: { ...DEFAULT_PERMISSIONS, ...(thread.permissions || {}) },
      control: { ...createDefaultControl(), ...(thread.control || {}) },
      browser: thread.browser,
      files: Object.keys(thread.files || {}).sort(),
      pendingApprovals,
      audit: computerAudit,
    };
  }

  setComputerState(threadId, mode, actorHandle = 'owner') {
    const thread = this.state.threads.find((t) => t.id === threadId);
    if (!thread) return null;
    if (mode === 'start') {
      thread.computerState = 'running';
      thread.agentStatus = 'ready';
      thread.lastAction = `${thread.computerId} started by @${actorHandle}`;
    } else if (mode === 'stop') {
      thread.computerState = 'stopped';
      thread.agentStatus = 'ready';
      thread.lastAction = `${thread.computerId} stopped by @${actorHandle}`;
    } else if (mode === 'reset') {
      thread.computerState = 'running';
      thread.control = createDefaultControl();
      thread.files = createDefaultFiles(thread.computerId, thread.title);
      thread.browser = {
        url: thread.contextUrl || 'https://lampbunnyold.vercel.app',
        title: thread.title,
        description: 'Browser profile reset — clean session ready.',
        snapshotId: 1,
        fetchedAt: Date.now(),
        textPreview: 'Clean browser profile initialized after computer reset.',
        refs: [],
        statusCode: 200,
        engine: 'open-hop-http-dom',
      };
      thread.lastAction = `${thread.computerId} profile & workspace reset by @${actorHandle}`;
    } else {
      throw Object.assign(new Error('Unknown lifecycle command.'), { status: 400 });
    }
    this.recordAudit({
      computerId: thread.computerId,
      threadId: thread.id,
      action: `computer.${mode}`,
      actor: actorHandle,
      detail: thread.lastAction,
    });
    this.save();
    return this.getComputerStatus(thread.id);
  }

  updateComputerPermissions(threadId, patch = {}, actorHandle = 'owner') {
    const thread = this.state.threads.find((t) => t.id === threadId);
    if (!thread) return null;
    const prev = { ...DEFAULT_PERMISSIONS, ...(thread.permissions || {}) };
    const next = {
      enabled: typeof patch.enabled === 'boolean' ? patch.enabled : prev.enabled,
      browser: typeof patch.browser === 'boolean' ? patch.browser : prev.browser,
      files: typeof patch.files === 'boolean' ? patch.files : prev.files,
      shell: typeof patch.shell === 'boolean' ? patch.shell : prev.shell,
      requireApprovalForShell:
        typeof patch.requireApprovalForShell === 'boolean'
          ? patch.requireApprovalForShell
          : prev.requireApprovalForShell,
    };
    thread.permissions = next;
    if (typeof patch.harnessId === 'string' && OPENBOT_HARNESSES.some((h) => h.id === patch.harnessId)) {
      thread.harnessId = patch.harnessId;
    }
    thread.lastAction = `Updated ${thread.computerId} policy (${thread.harnessId})`;
    this.recordAudit({
      computerId: thread.computerId,
      threadId: thread.id,
      action: 'computer.permissions',
      actor: actorHandle,
      detail: `enabled=${next.enabled} browser=${next.browser} files=${next.files} shell=${next.shell} gate=${next.requireApprovalForShell} harness=${thread.harnessId}`,
    });
    this.save();
    return this.getComputerStatus(thread.id);
  }

  controlComputer(threadId, mode, actor = { handle: 'owner' }) {
    const thread = this.state.threads.find((t) => t.id === threadId);
    if (!thread) return null;
    if (!thread.control) thread.control = createDefaultControl();
    const nowIso = new Date().toISOString();
    if (mode === 'take') {
      thread.control = {
        ...thread.control,
        holder: 'human',
        heldBy: actor.handle || 'owner',
        requested: false,
        reason: 'Manual human takeover',
        since: nowIso,
        transitioning: false,
        resumeSnapshotRequired: true,
      };
      thread.agentStatus = 'co-pilot';
      thread.lastAction = `@${actor.handle || 'owner'} took wheel of ${thread.computerId}`;
    } else if (mode === 'release') {
      thread.control = {
        ...thread.control,
        holder: 'bot',
        heldBy: null,
        requested: false,
        reason: '',
        since: nowIso,
        transitioning: false,
        resumeSnapshotRequired: false,
      };
      thread.agentStatus = 'running';
      thread.lastAction = `@${actor.handle || 'owner'} released ${thread.computerId} back to agent`;
    } else {
      throw Object.assign(new Error('Unknown control mode.'), { status: 400 });
    }
    this.recordAudit({
      computerId: thread.computerId,
      threadId: thread.id,
      action: `control.${mode}`,
      actor: actor.handle || 'owner',
      detail: thread.lastAction,
    });
    this.save();
    return this.getComputerStatus(thread.id);
  }

  async executeComputerAction(
    threadId,
    { action, input = {}, actor = 'owner', actorHandle = 'owner', bypassApproval = false, fetchImpl = fetch }
  ) {
    const thread = this.state.threads.find((t) => t.id === threadId);
    if (!thread) return null;

    if (action === 'files_write') {
      thread.lastWritePath = input?.path || '';
    }
    const policy = checkActionPermission(thread, action, actor);

    if (policy.requiresApproval && !bypassApproval) {
      const approval = {
        id: `apr-${crypto.randomUUID().slice(0, 8)}`,
        threadId: thread.id,
        computerId: thread.computerId,
        action,
        input,
        argsPreview: maskSensitivePreview(input),
        reason: policy.reason,
        requestedBy: actorHandle,
        status: 'waiting',
        decision: null,
        decidedBy: null,
        createdAt: Date.now(),
        decidedAt: null,
      };
      if (!Array.isArray(this.state.approvals)) this.state.approvals = [];
      this.state.approvals.unshift(approval);
      thread.agentStatus = 'ready';
      thread.lastAction = `Waiting for human approval: ${action} (${approval.argsPreview.slice(0, 48)})`;
      this.recordAudit({
        computerId: thread.computerId,
        threadId: thread.id,
        action: `approval.requested:${action}`,
        actor: actorHandle,
        outcome: 'pending',
        detail: approval.reason,
      });
      this.save();
      return { waiting: true, approval, status: this.getComputerStatus(thread.id) };
    }

    let result;
    const now = Date.now();

    if (action === 'navigate') {
      const url = String(input.url || '').trim();
      const snap = await fetchLiveBrowserPage(url, thread.browser?.snapshotId || 0, { fetchImpl });
      thread.browser = snap;
      thread.contextUrl = snap.url;
      thread.lastAction = `Navigated to ${snap.title} (HTTP ${snap.statusCode})`;
      result = {
        url: snap.url,
        title: snap.title,
        statusCode: snap.statusCode,
        snapshotId: snap.snapshotId,
        refsCount: snap.refs.length,
        textPreview: snap.textPreview.slice(0, 1200),
        refs: snap.refs.slice(0, 16),
      };
    } else if (action === 'snapshot' || action === 'read') {
      // If we have an http URL and haven't fetched live DOM yet, fetch it now!
      if (
        thread.browser?.url?.startsWith('http') &&
        (!thread.browser.refs || thread.browser.refs.length <= 2)
      ) {
        try {
          const liveSnap = await fetchLiveBrowserPage(thread.browser.url, thread.browser.snapshotId || 0, {
            fetchImpl,
          });
          thread.browser = liveSnap;
        } catch {
          // keep existing snapshot cleanly if offline/blocked
        }
      }
      thread.browser.snapshotId = (thread.browser.snapshotId || 0) + 1;
      thread.browser.fetchedAt = now;
      thread.lastAction = `Captured ${action} #${thread.browser.snapshotId} on ${thread.browser.title}`;
      result = {
        url: thread.browser.url,
        title: thread.browser.title,
        snapshotId: thread.browser.snapshotId,
        textPreview: thread.browser.textPreview,
        refs: thread.browser.refs || [],
      };
    } else if (action === 'click') {
      const refId = String(input.ref || '').trim();
      const target = (thread.browser?.refs || []).find((r) => r.ref === refId);
      if (!target) {
        throw Object.assign(new Error(`Ref "${refId}" not found in snapshot #${thread.browser?.snapshotId || 1}.`), {
          status: 400,
        });
      }
      if (target.href && target.href.startsWith('http')) {
        const snap = await fetchLiveBrowserPage(target.href, thread.browser?.snapshotId || 0, { fetchImpl });
        thread.browser = snap;
        thread.contextUrl = snap.url;
        thread.lastAction = `Clicked [${refId}] "${target.label}" → ${snap.title}`;
        result = { clicked: target, navigatedTo: snap.url, title: snap.title, snapshotId: snap.snapshotId };
      } else {
        thread.lastAction = `Clicked [${refId}] "${target.label}"`;
        result = { clicked: target, snapshotId: thread.browser?.snapshotId || 1 };
      }
    } else if (action === 'type') {
      const text = String(input.text || '').slice(0, 2000);
      const refId = String(input.ref || 'input');
      thread.lastAction = `Typed into [${refId}] (${text.length} chars)`;
      result = { ref: refId, typedLength: text.length, submit: Boolean(input.submit) };
    } else if (action === 'scroll') {
      const deltaY = Number(input.deltaY || 0);
      thread.lastAction = `Scrolled viewport by ${deltaY}px`;
      result = { deltaY };
    } else if (action === 'files_list') {
      const prefix = validateRelativePath(input.path || '', { allowEmpty: true });
      const files = thread.files || {};
      const entries = Object.keys(files)
        .filter((k) => !prefix || k.startsWith(prefix))
        .sort()
        .map((name) => ({ path: name, bytes: files[name].length }));
      thread.lastAction = `Listed ${entries.length} workspace file(s)`;
      result = { path: prefix, entries };
    } else if (action === 'files_read') {
      const p = validateRelativePath(input.path);
      const files = thread.files || {};
      if (!(p in files)) {
        throw Object.assign(new Error(`Workspace file "${p}" not found.`), { status: 404 });
      }
      thread.lastAction = `Read ${p} (${files[p].length} B)`;
      result = { path: p, contents: files[p] };
    } else if (action === 'files_write') {
      const p = validateRelativePath(input.path);
      const contents = String(input.contents ?? '').slice(0, 100_000);
      if (!thread.files) thread.files = {};
      thread.files[p] = input.append && thread.files[p] ? `${thread.files[p]}${contents}` : contents;
      thread.lastAction = `${input.append ? 'Appended' : 'Saved'} ${p} (${thread.files[p].length} B)`;
      result = { path: p, bytes: thread.files[p].length, append: Boolean(input.append) };
    } else if (action === 'exec') {
      const shellRes = runSandboxedShell(input.command, thread);
      thread.lastAction = `Shell: ${String(input.command || '').slice(0, 60)}`;
      result = shellRes;
    } else {
      throw Object.assign(new Error('Unknown computer action.'), { status: 400 });
    }

    thread.lastReplyAt = now;
    this.recordAudit({
      computerId: thread.computerId,
      threadId: thread.id,
      action: `computer.${action}`,
      actor: actorHandle,
      outcome: 'succeeded',
      detail: maskSensitivePreview({ input, summary: thread.lastAction }),
    });
    this.save();
    return {
      waiting: false,
      action,
      result,
      finishedAt: new Date(now).toISOString(),
      status: this.getComputerStatus(thread.id),
    };
  }

  async decideApproval(approvalId, decision, actor = { handle: 'owner' }, { fetchImpl = fetch } = {}) {
    const valid = new Set(['allow_once', 'allow_conversation', 'deny', 'done_by_human']);
    if (!valid.has(decision)) {
      throw Object.assign(new Error('Invalid approval decision.'), { status: 400 });
    }
    const approval = (this.state.approvals || []).find((a) => a.id === approvalId);
    if (!approval) return null;
    if (approval.status !== 'waiting') {
      throw Object.assign(new Error('This approval has already been decided.'), { status: 409 });
    }

    approval.status = decision === 'deny' ? 'denied' : 'approved';
    approval.decision = decision;
    approval.decidedBy = actor.handle || 'owner';
    approval.decidedAt = Date.now();

    const thread = this.state.threads.find((t) => t.id === approval.threadId);
    if (decision === 'allow_conversation' && thread?.permissions) {
      thread.permissions.requireApprovalForShell = false;
    }

    this.recordAudit({
      computerId: approval.computerId,
      threadId: approval.threadId,
      action: `approval.${decision}`,
      actor: actor.handle || 'owner',
      outcome: decision === 'deny' ? 'failed' : 'succeeded',
      detail: `${approval.action}: ${approval.argsPreview}`,
    });

    let execution = null;
    if ((decision === 'allow_once' || decision === 'allow_conversation') && thread) {
      execution = await this.executeComputerAction(thread.id, {
        action: approval.action,
        input: approval.input,
        actor: 'agent',
        actorHandle: `${thread.computerId.toLowerCase()}-agent`,
        bypassApproval: true,
        fetchImpl,
      });
      thread.messages.push({
        id: `msg-${crypto.randomUUID().slice(0, 8)}`,
        author: {
          id: 'agent-harness',
          handle: `${thread.computerId.toLowerCase()}-agent`,
          role: 'Agentic Computer',
          color: '#2b7a57',
        },
        body: `Approved (**${decision}**) by **@${actor.handle}** → executed \`${approval.action}\`:\n\`\`\`\n${String(
          execution?.result?.stdout || JSON.stringify(execution?.result || {})
        ).slice(0, 500)}\n\`\`\``,
        createdAt: Date.now(),
        reactions: { '✅': [actor.id || 'owner'] },
      });
    } else if (thread) {
      thread.lastAction = `Approval ${decision} by @${actor.handle} for ${approval.action}`;
      thread.messages.push({
        id: `msg-${crypto.randomUUID().slice(0, 8)}`,
        author: {
          id: 'policy-gate',
          handle: 'policy-gate',
          role: 'OpenBot Policy',
          color: '#b82914',
        },
        body: `**@${actor.handle}** marked \`${approval.action}\` as **${decision}**.`,
        createdAt: Date.now(),
        reactions: {},
      });
    }

    this.save();
    return { approval, execution };
  }

  async runComputerTask(threadId, { command, author, fetchImpl = fetch }) {
    const thread = this.state.threads.find((t) => t.id === threadId);
    if (!thread) return null;
    const cleanCmd = String(command || '').trim().slice(0, 400);
    if (!cleanCmd) return null;

    const peerComputers = this.state.threads.filter((t) => t.id !== thread.id);
    const plan = await planAgentToolCalls({ command: cleanCmd, thread, peerComputers, fetchImpl });

    // Durable run record: every step keeps a truthful status the UI can show.
    const run = {
      id: `run-${crypto.randomUUID().slice(0, 8)}`,
      threadId,
      threadTitle: thread.title || thread.computerId || 'Computer',
      command: cleanCmd,
      engine: plan.engine,
      status: 'running',
      startedAt: Date.now(),
      endedAt: null,
      requestedBy: author?.handle || 'owner',
      steps: plan.steps.map((s) => ({ action: s.action, status: 'pending', detail: '' })),
      cancelled: false,
    };
    this.recordRun(run);

    const stepOutputs = [];
    let waitingApproval = null;

    for (const [i, step] of plan.steps.entries()) {
      if (run.cancelled) {
        run.steps[i].status = 'skipped';
        stepOutputs.push(`⏹ \`${step.action}\` skipped — stopped by a person`);
        continue;
      }
      run.steps[i].status = 'running';
      try {
        const out = await this.executeComputerAction(thread.id, {
          action: step.action,
          input: step.input || {},
          actor: 'agent',
          actorHandle: `${(thread.computerId || 'vm-01').toLowerCase()}-agent`,
          fetchImpl,
        });
        if (out?.waiting) {
          waitingApproval = out.approval;
          run.steps[i].status = 'waiting';
          run.steps[i].detail = `Approval required (${out.approval.argsPreview})`;
          stepOutputs.push(`⏸ **Approval required** for \`${step.action}\` (${out.approval.argsPreview})`);
          break;
        }
        const summaryText =
          step.action === 'navigate'
            ? `Opened **${out.result.title}** (${out.result.url}) · ${out.result.refsCount} DOM refs`
            : step.action === 'files_list'
              ? `Files: ${out.result.entries.map((e) => e.path).join(', ') || '(empty)'}`
              : step.action === 'files_read'
                ? `Read \`${out.result.path}\`:\n${String(out.result.contents).slice(0, 260)}`
                : step.action === 'files_write'
                  ? `Saved \`${out.result.path}\` (${out.result.bytes} B)`
                  : step.action === 'exec'
                    ? `Shell output:\n${String(out.result.stdout).slice(0, 320)}`
                    : `Snapshot #${out.result.snapshotId} on **${out.result.title}** (${(out.result.refs || []).length} refs)`;
        if (step.action === 'exec' && Number(out.result?.exitCode) !== 0) {
          // A command the sandbox could not run is not a finished step.
          run.steps[i].status = 'blocked';
          run.steps[i].detail = String(out.result?.stdout || 'Command failed.').slice(0, 400);
          stepOutputs.push(`⚠ \`exec\` blocked: ${run.steps[i].detail}`);
        } else {
          run.steps[i].status = 'done';
          run.steps[i].detail = summaryText;
          stepOutputs.push(`✓ \`${step.action}\` — ${summaryText}`);
        }
      } catch (err) {
        run.steps[i].status = 'blocked';
        run.steps[i].detail = err.message;
        stepOutputs.push(`⚠ \`${step.action}\` blocked: ${err.message}`);
      }
    }

    if (!plan.steps.length) {
      stepOutputs.push(
        '⚠ Nothing safe matched this request, so nothing ran. Try a shell command this workspace knows (`help` lists them), a URL to open, a file to read or write, or connect a free AI key for free-form tasks.'
      );
    }

    run.status = run.cancelled
      ? 'stopped'
      : waitingApproval
        ? 'waiting'
        : !plan.steps.length || run.steps.some((s) => s.status === 'blocked')
          ? 'blocked'
          : 'done';
    run.endedAt = Date.now();
    this.save();

    const now = Date.now();
    thread.agentStatus = 'co-pilot';
    thread.lastAction = `${thread.computerId || 'VM'} ran: ${cleanCmd}`;
    thread.lastReplyAt = now;

    const message = {
      id: `msg-${crypto.randomUUID().slice(0, 8)}`,
      author: {
        id: 'agent-harness',
        handle: `${(thread.computerId || 'vm-01').toLowerCase()}-agent`,
        role: `${thread.harnessId || 'open-hop-native'} · Agent`,
        color: '#1254a1',
      },
      body: `**@${author.handle}** → \`${cleanCmd}\` (${plan.engine})\n${stepOutputs.join('\n')}`,
      createdAt: now,
      reactions: { '⚡': [author.id] },
    };
    thread.messages.push(message);
    this.save();
    return { thread, message, planEngine: plan.engine, waitingApproval, run };
  }

  /** Keep the most recent runs; a desk does not need an audit trail of everything. */
  recordRun(run) {
    if (!Array.isArray(this.state.runs)) this.state.runs = [];
    this.state.runs.unshift(run);
    if (this.state.runs.length > 50) this.state.runs.length = 50;
    this.save();
  }

  listRuns(limit = 20) {
    return (this.state.runs || []).slice(0, Math.max(1, Math.min(50, Number(limit) || 20)));
  }

  /** Stop a run: pending steps become skipped, the run ends as stopped. */
  stopRun(runId, { by = 'owner' } = {}) {
    const run = (this.state.runs || []).find((r) => r.id === runId);
    if (!run) return null;
    if (run.status !== 'running' && run.status !== 'waiting') return run;
    run.cancelled = true;
    run.status = 'stopped';
    run.endedAt = Date.now();
    run.stoppedBy = by;
    for (const step of run.steps) {
      if (step.status === 'pending' || step.status === 'waiting') {
        step.status = 'skipped';
        step.detail = step.detail ? `${step.detail} — stopped before it ran` : 'Stopped before it ran';
      }
    }
    this.save();
    return run;
  }

  handoffComputer(fromThreadId, toThreadId, { note, includeFiles = true, author }) {
    const from = this.state.threads.find((t) => t.id === fromThreadId);
    const to = this.state.threads.find((t) => t.id === toThreadId);
    if (!from || !to || from.id === to.id) return null;

    const cleanNote = String(note || `Handed off live context from ${from.computerId}`).trim().slice(0, 500);
    const copied = [];
    if (includeFiles && from.files) {
      if (!to.files) to.files = {};
      const handoffName = `handoff-from-${from.computerId.toLowerCase()}.md`;
      to.files[handoffName] = `# Handoff from ${from.computerId} (${from.title})\n\nURL: ${
        from.browser?.url || from.contextUrl
      }\nNote: ${cleanNote}\n\n## Browser Extract\n${String(from.browser?.textPreview || '').slice(0, 1400)}\n`;
      copied.push(handoffName);
    }

    // Wire visual branch link between the two computers if not already linked
    if (!Array.isArray(this.state.links)) this.state.links = [];
    const linked = this.state.links.some(
      (l) => (l.from === from.id && l.to === to.id) || (l.from === to.id && l.to === from.id)
    );
    if (!linked) {
      this.state.links.push({
        id: `lnk-${crypto.randomUUID().slice(0, 8)}`,
        from: from.id,
        to: to.id,
        label: 'handoff',
      });
    }

    const now = Date.now();
    to.agentStatus = 'co-pilot';
    to.lastAction = `Received handoff from ${from.computerId}: ${cleanNote.slice(0, 55)}`;
    to.lastReplyAt = now;
    to.messages.push({
      id: `msg-${crypto.randomUUID().slice(0, 8)}`,
      author: {
        id: 'handoff-bus',
        handle: `${from.computerId.toLowerCase()}-handoff`,
        role: 'Bot-to-Bot Handoff',
        color: '#2b7a57',
      },
      body: `**${from.computerId} → ${to.computerId}** (by **@${author?.handle || 'guest'}**): ${cleanNote}${
        copied.length ? ` · synced \`${copied.join(', ')}\`` : ''
      }`,
      createdAt: now,
      reactions: { '🤝': [author?.id || 'guest'] },
    });

    this.recordAudit({
      computerId: `${from.computerId}->${to.computerId}`,
      threadId: to.id,
      action: 'computer.handoff',
      actor: author?.handle || 'guest',
      detail: `${from.computerId} handed off to ${to.computerId}: ${cleanNote}`,
    });
    this.save();
    return { from, to, copied };
  }

  createSkill({ name, description, steps, author }) {
    const cleanName = String(name || '').trim().slice(0, 80);
    if (!cleanName) throw Object.assign(new Error('Skill name is required.'), { status: 400 });
    const safeSteps = Array.isArray(steps) && steps.length
      ? steps.slice(0, 6).map((s) => ({ action: String(s.action || 'snapshot'), input: s.input || {} }))
      : [{ action: 'snapshot', input: {} }];
    const skill = {
      id: `skill-${crypto.randomUUID().slice(0, 8)}`,
      name: cleanName,
      description: String(description || 'Reusable multi-step OpenBot skill').trim().slice(0, 200),
      author: author?.handle || 'guest',
      createdAt: Date.now(),
      steps: safeSteps,
    };
    if (!Array.isArray(this.state.skills)) this.state.skills = [];
    this.state.skills.unshift(skill);
    this.recordAudit({
      computerId: 'PAD',
      action: 'skill.create',
      actor: skill.author,
      detail: `Taught skill "${skill.name}" (${skill.steps.length} steps)`,
    });
    this.save();
    return skill;
  }

  async runSkill(threadId, skillId, author, { fetchImpl = fetch } = {}) {
    const thread = this.state.threads.find((t) => t.id === threadId);
    const skill = (this.state.skills || []).find((s) => s.id === skillId);
    if (!thread || !skill) return null;
    const results = [];
    for (const step of skill.steps) {
      const r = await this.executeComputerAction(thread.id, {
        action: step.action,
        input: step.input || {},
        actor: 'agent',
        actorHandle: `${thread.computerId.toLowerCase()}-skill`,
        fetchImpl,
      });
      results.push({ action: step.action, waiting: Boolean(r?.waiting), result: r?.result || null });
      if (r?.waiting) break;
    }
    thread.messages.push({
      id: `msg-${crypto.randomUUID().slice(0, 8)}`,
      author: {
        id: 'skill-runner',
        handle: `${thread.computerId.toLowerCase()}-agent`,
        role: 'Learned Skill',
        color: '#5b3a82',
      },
      body: `Ran skill **${skill.name}** (${results.length} step${results.length === 1 ? '' : 's'}) triggered by **@${
        author?.handle || 'guest'
      }**.`,
      createdAt: Date.now(),
      reactions: { '✨': [author?.id || 'guest'] },
    });
    this.save();
    return { skill, results, thread };
  }

  heartbeatPresence({ clientId, handle, color, x, y, activeThreadId }) {
    if (!this.state.room) this.state.room = createDefaultRoom();
    if (!this.state.room.livePeers) this.state.room.livePeers = {};
    const id = String(clientId || '').trim().slice(0, 64);
    if (!id) return this.state.room.livePeers;
    this.state.room.livePeers[id] = {
      id,
      handle: String(handle || 'hopper').slice(0, 28),
      color: String(color || '#1254a1').slice(0, 16),
      x: Math.round(Number(x) || 640),
      y: Math.round(Number(y) || 260),
      activeThreadId: activeThreadId || null,
      at: Date.now(),
    };
    return this.getBoard().room.livePeers;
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
