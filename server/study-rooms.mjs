import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { detectConfiguredProvider } from './env.mjs';
import { runOrchestratedTask } from './ai-orchestrator.mjs';
import { queryLocalKiwix, LOCAL_LIBRARY_VIDEOS } from './local-library.mjs';
import { createRoomDocStore } from './room-persistence.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_ROOMS_FILE = process.env.VERCEL
  ? path.join(os.tmpdir(), 'open-hop-study-rooms.json')
  : path.resolve(__dirname, '..', 'data', 'study-rooms.json');

const MEMBER_COLORS = ['#c82e23', '#2563eb', '#15803d', '#7c3aed', '#0e7490', '#be185d'];

export const STARTER_STUDY_VIDEOS = [
  {
    id: 'yt-atp-crashcourse',
    youtubeId: '00jbG_cfGuQ',
    title: 'ATP & Respiration — CrashCourse Biology #7 (Captioned)',
    url: 'https://www.youtube.com/watch?v=00jbG_cfGuQ',
    channel: 'CrashCourse',
    captionsAvailable: true,
    transcript: [
      { start: 0, label: '0:00', text: 'Cellular respiration is how we derive energy from the food we eat—specifically glucose—and convert it into ATP.' },
      { start: 48, label: '0:48', text: 'ATP (adenosine triphosphate) has three phosphate groups; breaking one off into ADP releases usable energy for the cell.' },
      { start: 135, label: '2:15', text: 'Through glycolysis, the Krebs cycle, and the electron transport chain, one glucose molecule yields up to ~38 ATP.' },
      { start: 210, label: '3:30', text: 'Glycolysis happens in the cytoplasm without oxygen, splitting a 6-carbon glucose into two 3-carbon pyruvate molecules.' },
    ],
  },
  {
    id: 'yt-study-recall',
    youtubeId: 'ukLnPbIffxE',
    title: 'How to Study Effectively with Active Recall & Spaced Repetition (Captioned)',
    url: 'https://www.youtube.com/watch?v=ukLnPbIffxE',
    channel: 'Ali Abdaal · Study Science',
    captionsAvailable: true,
    transcript: [
      { start: 0, label: '0:00', text: 'Re-reading and highlighting create an illusion of competence without strengthening retrieval pathways.' },
      { start: 55, label: '0:55', text: 'Active recall means testing yourself from memory before looking back at the source material.' },
      { start: 140, label: '2:20', text: 'Spaced repetition schedules reviews right as you are about to forget, flattening the forgetting curve.' },
    ],
  },
  {
    id: 'yt-photosynthesis',
    youtubeId: 'sQK3Yr4Sc_k',
    title: 'Photosynthesis — Light Reactions & Calvin Cycle (Captioned)',
    url: 'https://www.youtube.com/watch?v=sQK3Yr4Sc_k',
    channel: 'CrashCourse',
    captionsAvailable: true,
    transcript: [
      { start: 0, label: '0:00', text: 'Photosynthesis captures photons in chloroplast thylakoids to split water and generate ATP and NADPH.' },
      { start: 95, label: '1:35', text: 'In the Calvin cycle, RuBisCO fixes carbon dioxide into 3-carbon sugar precursors that build glucose.' },
    ],
  },
];

const SAMPLE_SEARCH_FALLBACK = [
  {
    id: 'sample-atp-wiki',
    title: 'Adenosine triphosphate (ATP) — Biochemical Energy Transfer',
    url: 'https://en.wikipedia.org/wiki/Adenosine_triphosphate',
    source: 'Sample Study Pack (Fallback)',
    integrationStatus: 'sample',
    snippet:
      'ATP transports chemical energy within cells for metabolism. Hydrolysis of ATP to ADP and inorganic phosphate releases 30.5 kJ/mol to power enzymes, ion pumps, and synthesis.',
  },
  {
    id: 'sample-active-recall',
    title: 'Testing Effect & Retrieval Practice — Roediger & Karpicke',
    url: 'https://en.wikipedia.org/wiki/Testing_effect',
    source: 'Sample Study Pack (Fallback)',
    integrationStatus: 'sample',
    snippet:
      'Practicing active retrieval from memory produces markedly higher 1-week retention than repeated passive re-reading of the same textbook passage.',
  },
  {
    id: 'sample-calvin-cycle',
    title: 'Calvin Cycle & Carbon Fixation Overview',
    url: 'https://en.wikipedia.org/wiki/Calvin_cycle',
    source: 'Sample Study Pack (Fallback)',
    integrationStatus: 'sample',
    snippet:
      'Light-independent reactions in the chloroplast stroma use ATP and NADPH from the light reactions to fix CO2 into glyceraldehyde-3-phosphate (G3P).',
  },
];

const TRIVIA_DECK = [
  {
    id: 'q1',
    prompt: 'Which step of cellular respiration occurs in the cytoplasm and does NOT require oxygen?',
    options: ['Krebs Cycle', 'Glycolysis', 'Electron Transport Chain', 'Calvin Cycle'],
    correctIndex: 1,
    explanation: 'Glycolysis splits glucose into two pyruvates in the cytosol anaerobically, netting 2 ATP and 2 NADH.',
  },
  {
    id: 'q2',
    prompt: 'According to cognitive psychology (Roediger & Karpicke), which study habit yields the strongest 1-week retention?',
    options: ['Highlighting key sentences', 'Re-reading notes 4 times', 'Active retrieval practice / self-testing', 'Copying slides word-for-word'],
    correctIndex: 2,
    explanation: 'Active recall (the testing effect) strengthens retrieval cues and outperforms passive restudying.',
  },
  {
    id: 'q3',
    prompt: 'When ATP powers cellular work, which chemical change releases usable free energy?',
    options: ['Hydrolysis of the terminal phosphate to form ADP + Pi', 'Oxidation of adenine into guanine', 'Polymerization into DNA strands', 'Freezing water in mitochondria'],
    correctIndex: 0,
    explanation: 'Cleaving the terminal phosphoanhydride bond (ATP + H2O → ADP + Pi) releases ~30.5 kJ/mol.',
  },
];

function sha256(val) {
  return crypto.createHash('sha256').update(String(val)).digest('hex');
}

function randomId(prefix, bytes = 5) {
  return `${prefix}-${crypto.randomBytes(bytes).toString('hex')}`;
}

function createInitialGameState() {
  return {
    mode: 'connect4', // 'connect4' | 'trivia'
    // 6 rows x 7 cols Connect-4 ("Study Four-in-a-Row") + 3-question Co-op Study Blitz
    board: Array.from({ length: 6 }, () => Array(7).fill(null)),
    turnSlot: 0, // 0 or 1 (indexes players array, or solo self-play/practice until friend joins)
    players: [], // [{ memberId, handle, color, symbol }]
    winner: null, // handle | 'draw' | null
    winningCells: [],
    movesCount: 0,
    scores: {},
    trivia: {
      roundIndex: 0,
      answersByRound: {}, // { [roundIndex]: { [handle]: choiceIdx } }
      completed: false,
    },
    updatedAt: Date.now(),
  };
}

function checkConnect4Winner(grid) {
  const rows = 6;
  const cols = 7;
  const dirs = [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, -1],
  ];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cell = grid[r][c];
      if (!cell) continue;
      for (const [dr, dc] of dirs) {
        const line = [[r, c]];
        for (let step = 1; step < 4; step++) {
          const nr = r + dr * step;
          const nc = c + dc * step;
          if (nr < 0 || nr >= rows || nc < 0 || nc >= cols || grid[nr][nc] !== cell) break;
          line.push([nr, nc]);
        }
        if (line.length === 4) {
          return { winner: cell, cells: line };
        }
      }
    }
  }
  const full = grid.every((row) => row.every((cell) => cell !== null));
  if (full) return { winner: 'draw', cells: [] };
  return null;
}

export class StudyRoomManager {
  constructor({
    filePath = DEFAULT_ROOMS_FILE,
    persist = true,
    docStore = createRoomDocStore(),
    aiRateLimitMax = Number(process.env.AI_RATE_LIMIT_MAX || 12),
    aiRateLimitWindowMs = Number(process.env.AI_RATE_LIMIT_WINDOW_MS || 60_000),
  } = {}) {
    this.filePath = filePath;
    this.persist = persist;
    // Shared durable store (Supabase Storage) when configured; null keeps the local file only.
    this.docStore = persist ? docStore : null;
    this.lastSynced = new Map(); // roomId -> JSON last loaded from or written to docStore
    this.pendingSync = Promise.resolve();
    // Only rooms an in-flight write request is changing are pushed to the shared store.
    // Reads also touch rooms (lastSeenAt), and an instance's copy of a room it only
    // read can be stale; saving it would overwrite newer writes from other instances.
    // Counted per room so overlapping requests on one instance don't release each other.
    this.writableRooms = new Map(); // roomId -> number of in-flight write requests
    this.aiRateLimitMax = aiRateLimitMax;
    this.aiRateLimitWindowMs = aiRateLimitWindowMs;
    this.rateBuckets = new Map(); // key -> number[] timestamps
    this.rooms = new Map();
    this.#load();
  }

  #load() {
    if (!this.persist) return;
    try {
      if (fs.existsSync(this.filePath)) {
        const parsed = JSON.parse(fs.readFileSync(this.filePath, 'utf8'));
        if (Array.isArray(parsed?.rooms)) {
          for (const r of parsed.rooms) {
            this.rooms.set(r.id, r);
          }
        }
      }
    } catch {
      // start fresh on corrupt state
    }
  }

  /**
   * Pull the latest copy of a room from the shared store so every instance
   * sees the same room. No-op without a doc store.
   */
  async hydrate(roomId) {
    if (!this.docStore || !roomId) return;
    const doc = await this.docStore.load(roomId);
    if (doc?.id === roomId) {
      this.rooms.set(roomId, doc);
      this.lastSynced.set(roomId, JSON.stringify(doc));
    }
  }

  /** Called by the router before a write request on this room. */
  beginWrite(roomId) {
    if (roomId) this.writableRooms.set(roomId, (this.writableRooms.get(roomId) || 0) + 1);
  }

  /** Called by the router once a write request's changes are stored. */
  endWrite(roomId) {
    const n = (this.writableRooms.get(roomId) || 0) - 1;
    if (n > 0) this.writableRooms.set(roomId, n);
    else this.writableRooms.delete(roomId);
  }

  /** Resolves once every change made so far has reached the shared store. */
  async settle() {
    await this.pendingSync;
  }

  #queueRemoteSync() {
    if (!this.docStore) return;
    const changed = [];
    for (const roomId of this.writableRooms.keys()) {
      const room = this.rooms.get(roomId);
      if (!room) continue;
      const json = JSON.stringify(room);
      if (this.lastSynced.get(room.id) !== json) {
        this.lastSynced.set(room.id, json);
        changed.push(room);
      }
    }
    if (!changed.length) return;
    const prev = this.pendingSync;
    this.pendingSync = prev
      .catch(() => {})
      .then(() => Promise.all(changed.map((room) => this.docStore.save(room))))
      .catch((err) => {
        for (const room of changed) this.lastSynced.delete(room.id);
        throw err;
      });
  }

  #save() {
    this.#queueRemoteSync();
    if (!this.persist) return;
    try {
      fs.mkdirSync(path.dirname(this.filePath), { recursive: true });
      const tmp = `${this.filePath}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify({ rooms: Array.from(this.rooms.values()) }, null, 2));
      fs.renameSync(tmp, this.filePath);
    } catch {
      // ignore read-only fs errors
    }
  }

  checkAiRateLimit(bucketKey) {
    const now = Date.now();
    const windowStart = now - this.aiRateLimitWindowMs;
    const prev = (this.rateBuckets.get(bucketKey) || []).filter((ts) => ts > windowStart);
    if (prev.length >= this.aiRateLimitMax) {
      const oldest = prev[0];
      const retryAfterSec = Math.max(1, Math.ceil((oldest + this.aiRateLimitWindowMs - now) / 1000));
      return {
        allowed: false,
        limit: this.aiRateLimitMax,
        remaining: 0,
        retryAfterSec,
      };
    }
    prev.push(now);
    this.rateBuckets.set(bucketKey, prev);
    return {
      allowed: true,
      limit: this.aiRateLimitMax,
      remaining: Math.max(0, this.aiRateLimitMax - prev.length),
      retryAfterSec: 0,
    };
  }

  createRoom({ title, actor, guestName } = {}) {
    const roomId = randomId('study', 4);
    const realtimeSecret = crypto.randomBytes(8).toString('hex');
    const memberToken = `rmt_${crypto.randomBytes(18).toString('hex')}`;
    const inviteToken = `inv_${crypto.randomBytes(14).toString('hex')}`;

    const cleanHandle = actor?.signedIn
      ? actor.handle
      : String(guestName || `scholar-${roomId.slice(-4)}`)
          .toLowerCase()
          .replace(/[^a-z0-9_-]/g, '')
          .slice(0, 20) || `scholar-${roomId.slice(-4)}`;

    const displayName = actor?.signedIn
      ? actor.displayName || actor.handle
      : String(guestName || `Guest (${cleanHandle})`).trim().slice(0, 32);

    const member = {
      id: randomId('mem', 4),
      handle: cleanHandle,
      displayName,
      color: actor?.signedIn ? actor.color : MEMBER_COLORS[0],
      role: 'host',
      isSample: false,
      inCall: false,
      cameraOn: false,
      micOn: false,
      activity: 'Watching & mapping study sources',
      memberTokenHash: sha256(memberToken),
      joinedAt: Date.now(),
      lastSeenAt: Date.now(),
    };

    const starterVideo = STARTER_STUDY_VIDEOS[0];
    const starterNodeId = randomId('node', 4);
    const now = Date.now();

    const invite = {
      id: randomId('invrec', 4),
      tokenHash: sha256(inviteToken),
      createdByMemberId: member.id,
      createdAt: now,
      expiresAt: now + 24 * 60 * 60 * 1000, // 24h default TTL
      revokedAt: null,
      maxUses: 12,
      usesCount: 0,
    };

    const room = {
      id: roomId,
      title: String(title || 'Shared Study Room · Cellular Energy & Active Recall').trim().slice(0, 90),
      realtimeTopic: `study-room:${roomId}:${realtimeSecret}`,
      jitsiRoomName: `OpenHopStudy_${roomId.replace(/[^a-zA-Z0-9]/g, '')}_${realtimeSecret.slice(0, 8)}`,
      localLibraryEnabled: false,
      activeVideo: starterVideo,
      members: [member],
      invites: [invite],
      nodes: [
        {
          id: starterNodeId,
          kind: 'video',
          // Ships with the room, so it is never counted as the viewer's work.
          isStarter: true,
          title: starterVideo.title,
          body: 'Captioned starter video. Play captions in Watch, search a topic, pin a source here, then ask AI and save a linked study note.',
          sourceUrl: starterVideo.url,
          sourceMeta: {
            provider: 'YouTube Official IFrame API',
            integrationStatus: 'live',
            youtubeId: starterVideo.youtubeId,
            captionsAvailable: true,
          },
          x: 96,
          y: 120,
          orderIndex: 0,
          createdByHandle: member.handle,
          createdAt: now,
          updatedAt: now,
        },
      ],
      links: [],
      messages: [
        {
          id: randomId('chat', 4),
          memberId: member.id,
          authorHandle: member.handle,
          authorName: member.displayName,
          authorColor: member.color,
          body: 'Study room ready! Pin a source to the mind map or share a private invite link to study with a partner.',
          isSystem: true,
          createdAt: now,
        },
      ],
      callState: {
        provider: 'jitsi',
        activeMemberIds: [],
        updatedAt: now,
      },
      gameState: {
        ...createInitialGameState(),
        players: [{ memberId: member.id, handle: member.handle, displayName: member.displayName, color: member.color }],
        scores: { [member.handle]: 0 },
      },
      createdAt: now,
      updatedAt: now,
    };

    this.rooms.set(roomId, room);
    this.beginWrite(roomId);
    this.#save();

    return {
      room: this.projectRoom(room, member),
      member: this.#publicMember(member),
      memberToken,
      inviteToken,
      inviteExpiresAt: invite.expiresAt,
    };
  }

  verifyMember(roomId, rawToken) {
    const room = this.rooms.get(roomId);
    if (!room) return { ok: false, status: 404, code: 'ROOM_NOT_FOUND', error: 'Study room not found.' };
    if (!rawToken) {
      return {
        ok: false,
        status: 403,
        code: 'ROOM_FORBIDDEN',
        error: 'Private study room: membership or a valid private invite link is required to view or edit this room.',
      };
    }
    const hash = sha256(rawToken);
    const member = room.members.find((m) => m.memberTokenHash === hash);
    if (!member) {
      return {
        ok: false,
        status: 403,
        code: 'ROOM_FORBIDDEN',
        error: 'Access denied: your session is not a member of this private study room.',
      };
    }
    member.lastSeenAt = Date.now();
    return { ok: true, room, member };
  }

  createInvite(roomId, memberToken, { ttlSeconds = 86400, maxUses = 10 } = {}) {
    const auth = this.verifyMember(roomId, memberToken);
    if (!auth.ok) return auth;
    const rawInvite = `inv_${crypto.randomBytes(14).toString('hex')}`;
    const now = Date.now();
    // Allow negative/tiny ttlSeconds so automated tests & demo recovery UI can verify expired-invite handling!
    const ttlMs = Number(ttlSeconds) * 1000;
    const invite = {
      id: randomId('invrec', 4),
      tokenHash: sha256(rawInvite),
      createdByMemberId: auth.member.id,
      createdAt: now,
      expiresAt: now + ttlMs,
      revokedAt: null,
      maxUses: Math.max(1, Math.min(50, Number(maxUses) || 10)),
      usesCount: 0,
    };
    auth.room.invites.push(invite);
    auth.room.updatedAt = now;
    this.#save();
    return {
      ok: true,
      inviteToken: rawInvite,
      expiresAt: invite.expiresAt,
      roomId,
    };
  }

  joinByInvite(roomId, { inviteToken, existingMemberToken, actor, guestName } = {}) {
    const room = this.rooms.get(roomId);
    if (!room) {
      return { ok: false, status: 404, code: 'ROOM_NOT_FOUND', error: 'Study room not found.' };
    }

    // If caller already holds a valid member token for this room, reconnect idempotently!
    if (existingMemberToken) {
      const existing = this.verifyMember(roomId, existingMemberToken);
      if (existing.ok) {
        return {
          ok: true,
          reconnected: true,
          room: this.projectRoom(room, existing.member),
          member: this.#publicMember(existing.member),
          memberToken: existingMemberToken,
        };
      }
    }

    if (!inviteToken) {
      return {
        ok: false,
        status: 403,
        code: 'INVITE_REQUIRED',
        error: 'A private invite token is required to join this study room.',
      };
    }

    const tokenHash = sha256(inviteToken);
    const invite = room.invites.find((inv) => inv.tokenHash === tokenHash);
    if (!invite || invite.revokedAt) {
      return {
        ok: false,
        status: 403,
        code: 'INVITE_INVALID',
        error: 'This invite link is invalid or was revoked. Ask a room member to generate a new invite link.',
      };
    }

    if (Date.now() > invite.expiresAt || invite.usesCount >= invite.maxUses) {
      return {
        ok: false,
        status: 410,
        code: 'INVITE_EXPIRED',
        error: 'This private invite link has expired. Ask your study partner for a fresh link or start a new study room.',
      };
    }

    invite.usesCount += 1;
    const memberIndex = room.members.filter((m) => !m.isSample).length;
    const baseHandle = actor?.signedIn
      ? actor.handle
      : String(guestName || `partner-${memberIndex + 1}-${crypto.randomBytes(2).toString('hex')}`)
          .toLowerCase()
          .replace(/[^a-z0-9_-]/g, '')
          .slice(0, 20) || `partner-${memberIndex + 1}`;

    let finalHandle = baseHandle;
    if (room.members.some((m) => m.handle === finalHandle)) {
      finalHandle = `${baseHandle}-${memberIndex + 1}`;
    }

    const newMemberToken = `rmt_${crypto.randomBytes(18).toString('hex')}`;
    const member = {
      id: randomId('mem', 4),
      handle: finalHandle,
      displayName: actor?.signedIn
        ? actor.displayName || actor.handle
        : String(guestName || `Study Partner (${finalHandle})`).trim().slice(0, 32),
      color: actor?.signedIn ? actor.color : MEMBER_COLORS[memberIndex % MEMBER_COLORS.length],
      role: 'member',
      isSample: false,
      inCall: false,
      cameraOn: false,
      micOn: false,
      activity: 'Joined shared study room',
      memberTokenHash: sha256(newMemberToken),
      joinedAt: Date.now(),
      lastSeenAt: Date.now(),
    };

    room.members.push(member);

    if (room.gameState.players.length < 2 && !room.gameState.players.some((p) => p.handle === member.handle)) {
      room.gameState.players.push({
        memberId: member.id,
        handle: member.handle,
        displayName: member.displayName,
        color: member.color,
      });
      room.gameState.scores[member.handle] = room.gameState.scores[member.handle] || 0;
    }

    room.messages.push({
      id: randomId('chat', 4),
      memberId: member.id,
      authorHandle: member.handle,
      authorName: member.displayName,
      authorColor: member.color,
      body: `@${member.handle} joined via private invite.`,
      isSystem: true,
      createdAt: Date.now(),
    });
    room.updatedAt = Date.now();
    this.#save();

    return {
      ok: true,
      reconnected: false,
      room: this.projectRoom(room, member),
      member: this.#publicMember(member),
      memberToken: newMemberToken,
    };
  }

  memberById(roomId, memberId) {
    const room = this.rooms.get(roomId);
    if (!room) return { ok: false, status: 404, code: 'ROOM_NOT_FOUND', error: 'Study room not found.' };
    const member = room.members.find((m) => m.id === memberId);
    if (!member) {
      return { ok: false, status: 403, code: 'ROOM_FORBIDDEN', error: 'That person is no longer in this room.' };
    }
    member.lastSeenAt = Date.now();
    return { ok: true, room, member };
  }

  addNode(roomId, memberToken, payload = {}) {
    const auth = this.verifyMember(roomId, memberToken);
    if (!auth.ok) return auth;
    return this.#placeNode(auth.room, auth.member, payload);
  }

  // Same as addNode, but the caller already checked the member and only has their id.
  // Coach tools use this so a member token is not kept for the life of the run.
  addNodeForMember(roomId, memberId, payload = {}) {
    const auth = this.memberById(roomId, memberId);
    if (!auth.ok) return auth;
    return this.#placeNode(auth.room, auth.member, payload);
  }

  #placeNode(room, member, payload = {}) {
    const title = String(payload.title || '').trim().slice(0, 120);
    if (!title) {
      return { ok: false, status: 400, error: 'Node title is required.' };
    }
    const kind = ['video', 'source', 'ai-note', 'note'].includes(payload.kind) ? payload.kind : 'note';
    const count = room.nodes.length;
    const defaultX = 110 + (count % 3) * 360;
    const defaultY = 120 + Math.floor(count / 3) * 265;
    const now = Date.now();

    const node = {
      id: randomId('node', 4),
      kind,
      title,
      body: String(payload.body || '').trim().slice(0, 4000),
      sourceUrl: payload.sourceUrl ? String(payload.sourceUrl).trim().slice(0, 600) : null,
      sourceMeta: payload.sourceMeta && typeof payload.sourceMeta === 'object' ? payload.sourceMeta : {},
      x: Number.isFinite(Number(payload.x)) ? Math.round(Number(payload.x)) : defaultX,
      y: Number.isFinite(Number(payload.y)) ? Math.round(Number(payload.y)) : defaultY,
      orderIndex: count,
      createdByHandle: member.handle,
      createdAt: now,
      updatedAt: now,
    };

    room.nodes.push(node);

    let createdLink = null;
    if (payload.parentNodeId && room.nodes.some((n) => n.id === payload.parentNodeId && n.id !== node.id)) {
      createdLink = {
        id: randomId('rlink', 4),
        from: String(payload.parentNodeId),
        to: node.id,
        label: String(payload.linkLabel || (kind === 'ai-note' ? 'AI note' : 'pinned source')).slice(0, 32),
        createdAt: now,
      };
      room.links.push(createdLink);
    }

    member.activity =
      kind === 'source'
        ? `Pinned source: ${title.slice(0, 36)}`
        : kind === 'ai-note'
          ? `Saved linked AI note: ${title.slice(0, 36)}`
          : `Added note: ${title.slice(0, 36)}`;
    room.updatedAt = now;
    this.#save();

    return {
      ok: true,
      node,
      link: createdLink,
      room: this.projectRoom(room, member),
    };
  }

  updateNode(roomId, memberToken, nodeId, patch = {}) {
    const auth = this.verifyMember(roomId, memberToken);
    if (!auth.ok) return auth;
    const { room, member } = auth;
    const idx = room.nodes.findIndex((n) => n.id === nodeId);
    if (idx === -1) return { ok: false, status: 404, error: 'Node not found in this study room.' };
    const node = room.nodes[idx];

    if (typeof patch.title === 'string' && patch.title.trim()) {
      node.title = patch.title.trim().slice(0, 120);
    }
    if (typeof patch.body === 'string') {
      node.body = patch.body.trim().slice(0, 4000);
    }
    if (Number.isFinite(Number(patch.x))) node.x = Math.round(Number(patch.x));
    if (Number.isFinite(Number(patch.y))) node.y = Math.round(Number(patch.y));

    // Keyboard outline reordering ('up' | 'down')
    if (patch.reorderDirection === 'up' || patch.reorderDirection === 'down') {
      const sorted = [...room.nodes].sort((a, b) => a.orderIndex - b.orderIndex);
      const pos = sorted.findIndex((n) => n.id === nodeId);
      const swapPos = patch.reorderDirection === 'up' ? pos - 1 : pos + 1;
      if (pos >= 0 && swapPos >= 0 && swapPos < sorted.length) {
        const tmp = sorted[pos];
        sorted[pos] = sorted[swapPos];
        sorted[swapPos] = tmp;
        sorted.forEach((n, i) => {
          n.orderIndex = i;
        });
      }
    }

    node.updatedAt = Date.now();
    room.updatedAt = node.updatedAt;
    this.#save();
    return { ok: true, node, room: this.projectRoom(room, member) };
  }

  deleteNode(roomId, memberToken, nodeId) {
    const auth = this.verifyMember(roomId, memberToken);
    if (!auth.ok) return auth;
    const { room, member } = auth;
    const before = room.nodes.length;
    room.nodes = room.nodes.filter((n) => n.id !== nodeId);
    if (room.nodes.length === before) {
      return { ok: false, status: 404, error: 'Node not found.' };
    }
    room.links = room.links.filter((l) => l.from !== nodeId && l.to !== nodeId);
    room.updatedAt = Date.now();
    this.#save();
    return { ok: true, room: this.projectRoom(room, member) };
  }

  addLink(roomId, memberToken, { from, to, label = 'linked' } = {}) {
    const auth = this.verifyMember(roomId, memberToken);
    if (!auth.ok) return auth;
    const { room, member } = auth;
    if (!from || !to || from === to) {
      return { ok: false, status: 400, error: 'Choose two distinct mind-map nodes to connect.' };
    }
    const hasFrom = room.nodes.some((n) => n.id === from);
    const hasTo = room.nodes.some((n) => n.id === to);
    if (!hasFrom || !hasTo) {
      return { ok: false, status: 404, error: 'One or both mind-map nodes were not found.' };
    }
    const dup = room.links.find((l) => (l.from === from && l.to === to) || (l.from === to && l.to === from));
    if (dup) {
      return { ok: true, link: dup, room: this.projectRoom(room, member) };
    }
    const link = {
      id: randomId('rlink', 4),
      from,
      to,
      label: String(label || 'linked').trim().slice(0, 32),
      createdAt: Date.now(),
    };
    room.links.push(link);
    room.updatedAt = Date.now();
    this.#save();
    return { ok: true, link, room: this.projectRoom(room, member) };
  }

  deleteLink(roomId, memberToken, linkId) {
    const auth = this.verifyMember(roomId, memberToken);
    if (!auth.ok) return auth;
    const { room, member } = auth;
    room.links = room.links.filter((l) => l.id !== linkId);
    room.updatedAt = Date.now();
    this.#save();
    return { ok: true, room: this.projectRoom(room, member) };
  }

  postChat(roomId, memberToken, { body } = {}) {
    const auth = this.verifyMember(roomId, memberToken);
    if (!auth.ok) return auth;
    const { room, member } = auth;
    const text = String(body || '').trim().slice(0, 1200);
    if (!text) return { ok: false, status: 400, error: 'Chat message cannot be empty.' };
    const message = {
      id: randomId('chat', 4),
      memberId: member.id,
      authorHandle: member.handle,
      authorName: member.displayName,
      authorColor: member.color,
      body: text,
      isSystem: false,
      createdAt: Date.now(),
    };
    room.messages.push(message);
    if (room.messages.length > 200) {
      room.messages = room.messages.slice(-200);
    }
    member.activity = 'Chatting in study room';
    room.updatedAt = Date.now();
    this.#save();
    return { ok: true, message, room: this.projectRoom(room, member) };
  }

  updateCallState(roomId, memberToken, { action, provider, cameraOn, micOn } = {}) {
    const auth = this.verifyMember(roomId, memberToken);
    if (!auth.ok) return auth;
    const { room, member } = auth;
    if (provider && ['jitsi', 'webrtc'].includes(provider)) {
      room.callState.provider = provider;
    }
    const activeSet = new Set(room.callState.activeMemberIds || []);
    if (action === 'join') {
      activeSet.add(member.id);
      member.inCall = true;
      member.cameraOn = Boolean(cameraOn);
      member.micOn = micOn !== false;
      member.activity = 'In live video/voice call';
    } else if (action === 'leave') {
      activeSet.delete(member.id);
      member.inCall = false;
      member.cameraOn = false;
      member.micOn = false;
      member.activity = 'Studying in room';
    } else if (action === 'update-media') {
      if (cameraOn !== undefined) member.cameraOn = Boolean(cameraOn);
      if (micOn !== undefined) member.micOn = Boolean(micOn);
    }
    room.callState.activeMemberIds = Array.from(activeSet);
    room.callState.updatedAt = Date.now();
    room.updatedAt = Date.now();
    this.#save();
    return { ok: true, callState: room.callState, room: this.projectRoom(room, member) };
  }

  updateRoomSettings(roomId, memberToken, patch = {}) {
    const auth = this.verifyMember(roomId, memberToken);
    if (!auth.ok) return auth;
    const { room, member } = auth;
    if (typeof patch.title === 'string' && patch.title.trim()) {
      room.title = patch.title.trim().slice(0, 90);
    }
    if (typeof patch.localLibraryEnabled === 'boolean') {
      room.localLibraryEnabled = patch.localLibraryEnabled;
    }
    if (patch.activeVideo && typeof patch.activeVideo === 'object') {
      room.activeVideo = patch.activeVideo;
    }
    room.updatedAt = Date.now();
    this.#save();
    return { ok: true, room: this.projectRoom(room, member) };
  }

  playGameAction(roomId, memberToken, payload = {}) {
    const auth = this.verifyMember(roomId, memberToken);
    if (!auth.ok) return auth;
    const { room, member } = auth;
    const gs = room.gameState;

    // Ensure caller is registered as one of the players if room has a free slot
    if (!gs.players.some((p) => p.handle === member.handle) && gs.players.length < 2) {
      gs.players.push({
        memberId: member.id,
        handle: member.handle,
        displayName: member.displayName,
        color: member.color,
      });
      gs.scores[member.handle] = gs.scores[member.handle] || 0;
    }

    const action = String(payload.action || '');

    if (action === 'switch-mode') {
      if (['connect4', 'trivia'].includes(payload.mode)) {
        gs.mode = payload.mode;
      }
      gs.updatedAt = Date.now();
      this.#save();
      return { ok: true, gameState: this.#projectGame(gs), room: this.projectRoom(room, member) };
    }

    if (action === 'reset') {
      const preservedPlayers = gs.players;
      const preservedScores = gs.scores;
      const preservedMode = gs.mode;
      room.gameState = {
        ...createInitialGameState(),
        mode: preservedMode,
        players: preservedPlayers,
        scores: preservedScores,
      };
      this.#save();
      return { ok: true, gameState: this.#projectGame(room.gameState), room: this.projectRoom(room, member) };
    }

    if (action === 'drop-disc') {
      if (gs.winner) {
        return { ok: false, status: 400, error: 'Round finished — click Rematch to start a fresh board.' };
      }
      const col = Number(payload.col);
      if (!Number.isInteger(col) || col < 0 || col >= 7) {
        return { ok: false, status: 400, error: 'Pick a column from 1 to 7.' };
      }

      // When 2 real players are in the game, enforce turn order; when solo, allow practicing both colors
      let discOwner = member.handle;
      if (gs.players.length >= 2) {
        const expected = gs.players[gs.turnSlot % 2];
        if (expected && expected.handle !== member.handle) {
          return {
            ok: false,
            status: 409,
            error: `Waiting for @${expected.handle}'s turn.`,
          };
        }
        discOwner = expected.handle;
      } else {
        discOwner = gs.turnSlot % 2 === 0 ? member.handle : `${member.handle}-solo-2`;
      }

      let placedRow = -1;
      for (let r = 5; r >= 0; r--) {
        if (gs.board[r][col] === null) {
          gs.board[r][col] = discOwner;
          placedRow = r;
          break;
        }
      }
      if (placedRow === -1) {
        return { ok: false, status: 400, error: 'That column is full — try another column.' };
      }

      gs.movesCount += 1;
      const outcome = checkConnect4Winner(gs.board);
      if (outcome) {
        gs.winner = outcome.winner;
        gs.winningCells = outcome.cells;
        if (outcome.winner !== 'draw') {
          gs.scores[outcome.winner] = (gs.scores[outcome.winner] || 0) + 1;
        }
      } else {
        gs.turnSlot = (gs.turnSlot + 1) % 2;
      }
      gs.updatedAt = Date.now();
      member.activity = 'Playing Study 4-in-a-Row';
      room.updatedAt = Date.now();
      this.#save();
      return { ok: true, gameState: this.#projectGame(gs), room: this.projectRoom(room, member) };
    }

    if (action === 'answer-trivia') {
      const choiceIndex = Number(payload.choiceIndex);
      const roundIdx = gs.trivia.roundIndex;
      const card = TRIVIA_DECK[roundIdx];
      if (!card || !Number.isInteger(choiceIndex) || choiceIndex < 0 || choiceIndex >= card.options.length) {
        return { ok: false, status: 400, error: 'Invalid trivia answer choice.' };
      }
      if (!gs.trivia.answersByRound[roundIdx]) {
        gs.trivia.answersByRound[roundIdx] = {};
      }
      if (gs.trivia.answersByRound[roundIdx][member.handle] === undefined) {
        gs.trivia.answersByRound[roundIdx][member.handle] = choiceIndex;
        if (choiceIndex === card.correctIndex) {
          gs.scores[member.handle] = (gs.scores[member.handle] || 0) + 1;
        }
      }
      gs.updatedAt = Date.now();
      member.activity = 'Playing Co-op Study Trivia Blitz';
      this.#save();
      return { ok: true, gameState: this.#projectGame(gs), room: this.projectRoom(room, member) };
    }

    if (action === 'next-trivia') {
      if (gs.trivia.roundIndex < TRIVIA_DECK.length - 1) {
        gs.trivia.roundIndex += 1;
      } else {
        gs.trivia.completed = true;
      }
      gs.updatedAt = Date.now();
      this.#save();
      return { ok: true, gameState: this.#projectGame(gs), room: this.projectRoom(room, member) };
    }

    return { ok: false, status: 400, error: 'Unsupported game action.' };
  }

  // Every coach engine starts here, so all of them share one membership check,
  // one source choice and one rate-limit token per question.
  prepareStudyQuestion(roomId, memberToken, { sourceNodeId, question } = {}) {
    const auth = this.verifyMember(roomId, memberToken);
    if (!auth.ok) return auth;
    const { room, member } = auth;

    const cleanQ = String(question || '').trim().slice(0, 1200);
    if (!cleanQ) {
      return { ok: false, status: 400, error: 'Enter a question about your study source or video.' };
    }

    const sourceNode =
      room.nodes.find((n) => n.id === sourceNodeId) ||
      room.nodes.find((n) => n.kind === 'source') ||
      room.nodes[0] ||
      null;
    // Check the source before taking a rate token, so a stale pick costs nothing.
    if (sourceNodeId && sourceNode?.id !== sourceNodeId) {
      return { ok: false, status: 404, code: 'SOURCE_NOT_FOUND', error: 'Select a source that is still on this map.' };
    }

    const rate = this.checkAiRateLimit(`${roomId}:${member.id}`);
    if (!rate.allowed) {
      return {
        ok: false,
        status: 429,
        code: 'AI_RATE_LIMITED',
        retryAfterSec: rate.retryAfterSec,
        rateLimit: rate,
        error: `AI study coach rate limit reached (${rate.limit}/min). Your question draft is safe — retry in ${rate.retryAfterSec}s.`,
      };
    }

    const source = {
      title: sourceNode?.title || room.title,
      url: sourceNode?.sourceUrl || '',
      body: sourceNode?.body || '',
    };
    if (sourceNode?.kind === 'video' && source.url === room.activeVideo?.url && Array.isArray(room.activeVideo.transcript)) {
      source.captions = room.activeVideo.transcript.slice(0, 40)
        .map((cue) => String(cue?.text || '').slice(0, 500)).join('\n').slice(0, 4000);
    }
    const meta = { sourceNodeId: sourceNode?.id || null, sourceTitle: source.title, rateLimit: rate };
    const local = Boolean(room.localLibraryEnabled);
    const fallback = () => ({
      ok: true,
      ...meta,
      answer: buildGroundedStudyAnswer({
        question: cleanQ, sourceNode, activeVideo: room.activeVideo, mode: local ? 'local-library' : 'fallback',
      }),
      integration: local
        ? { status: 'live', provider: 'lamp-bunny-local-synthesizer', label: 'Local study answer · Offline' }
        : { status: 'sample', provider: 'grounded-source-study-coach', label: 'Sample answer from your source' },
    });
    return {
      ok: true,
      room,
      member,
      memberId: member.id,
      sourceNode,
      question: cleanQ,
      cleanQ,
      rate,
      source,
      meta,
      local,
      fallback,
    };
  }

  async askSourceAi(roomId, memberToken, { sourceNodeId, question, byok, env = process.env, fetchImpl = fetch } = {}) {
    const request = this.prepareStudyQuestion(roomId, memberToken, { sourceNodeId, question });
    if (!request.ok) return request;
    return this.answerWithLegacyCoach(request, { byok, env, fetchImpl });
  }

  // The original coach: one call to the configured provider (or the member's own
  // key), with a grounded sample answer whenever that call gives nothing usable.
  async answerWithLegacyCoach(request, { byok, env = process.env, fetchImpl = fetch } = {}) {
    if (request.local) return request.fallback();
    const { room, sourceNode, source, meta, cleanQ } = request;
    const pageUrl = source.url || room.activeVideo?.url || '';
    const thread = {
      id: sourceNode?.id || room.id,
      computerId: 'STUDY-AI',
      title: source.title,
      contextUrl: pageUrl,
      summary: source.body,
      browser: {
        url: pageUrl,
        title: source.title,
        description: source.body,
        textPreview: [source.body, source.captions].filter(Boolean).join('\n'),
      },
    };
    const prompt = [
      `Study Room Source: "${source.title}" (${source.url || 'no url'}).`,
      `Source Snippet: ${source.body || 'N/A'}`,
      source.captions ? `Video Captions:\n${source.captions}` : null,
      '',
      `Student Question: ${cleanQ}`,
      '',
      'Provide a concise, accurate, student-friendly study answer with 2-3 bullet points and 1 self-test check question.',
    ].filter((line) => line !== null).join('\n');

    try {
      const orchestrated = await runOrchestratedTask({
        thread,
        question: prompt,
        byok: byok?.apiKey ? byok : null,
        env,
        fetchImpl,
      });
      // Live only when a provider really answered. An empty reply, the local
      // skill, or a provider error all get the grounded sample instead.
      const live = orchestrated?.mode === 'live' && !orchestrated.liveEmpty && Boolean(String(orchestrated.reply || '').trim());
      if (!live) return request.fallback();
      return {
        ok: true,
        ...meta,
        answer: orchestrated.reply,
        integration: {
          status: 'live',
          provider: orchestrated.provider,
          model: orchestrated.model,
          label: `Live · ${orchestrated.provider}`,
        },
      };
    } catch {
      return request.fallback();
    }
  }

  findRealMemberByHandle(handle) {
    const clean = String(handle || '').replace(/^@+/, '').toLowerCase();
    for (const room of this.rooms.values()) {
      const found = room.members.find((m) => m.handle.toLowerCase() === clean && !m.isSample);
      if (found) {
        return { member: found, room };
      }
    }
    return null;
  }

  #publicMember(m) {
    return {
      id: m.id,
      handle: m.handle,
      displayName: m.displayName,
      color: m.color,
      role: m.role,
      isSample: Boolean(m.isSample),
      integrationStatus: m.isSample ? 'sample' : 'live',
      inCall: Boolean(m.inCall),
      cameraOn: Boolean(m.cameraOn),
      micOn: Boolean(m.micOn),
      activity: m.activity || 'Studying in room',
      joinedAt: m.joinedAt,
      lastSeenAt: m.lastSeenAt,
    };
  }

  #projectGame(gs) {
    const currentCard = TRIVIA_DECK[gs.trivia?.roundIndex || 0] || TRIVIA_DECK[0];
    return {
      ...gs,
      triviaDeckLength: TRIVIA_DECK.length,
      currentTrivia: {
        id: currentCard.id,
        roundIndex: gs.trivia?.roundIndex || 0,
        prompt: currentCard.prompt,
        options: currentCard.options,
        correctIndex: currentCard.correctIndex,
        explanation: currentCard.explanation,
      },
    };
  }

  projectRoom(room, viewerMember) {
    const sortedNodes = [...room.nodes].sort((a, b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0));
    // Real room participants always come first and carry visual priority
    const realMembers = room.members.filter((m) => !m.isSample).map((m) => this.#publicMember(m));
    const sampleMembers = room.members.filter((m) => m.isSample).map((m) => this.#publicMember(m));

    const aiCfg = detectConfiguredProvider(process.env);
    const searchConfiguredUrl = process.env.SEARCH_API_URL || 'https://en.wikipedia.org/w/api.php';

    return {
      id: room.id,
      title: room.title,
      realtimeTopic: room.realtimeTopic,
      jitsiRoomName: room.jitsiRoomName,
      localLibraryEnabled: Boolean(room.localLibraryEnabled),
      activeVideo: room.activeVideo || STARTER_STUDY_VIDEOS[0],
      starterVideos: STARTER_STUDY_VIDEOS,
      localVideos: LOCAL_LIBRARY_VIDEOS,
      viewerMember: viewerMember ? this.#publicMember(viewerMember) : null,
      members: [...realMembers, ...sampleMembers],
      nodes: sortedNodes,
      links: room.links,
      messages: room.messages.slice(-100),
      callState: room.callState,
      gameState: this.#projectGame(room.gameState),
      integrations: {
        watch: room.localLibraryEnabled
          ? { status: 'live', label: 'LIVE · Local HTML5 Captioned Video' }
          : { status: 'live', label: 'LIVE · Official YouTube IFrame Player' },
        search: room.localLibraryEnabled
          ? { status: 'live', label: 'LIVE · Local Kiwix Pack (Offline)' }
          : { status: 'live', label: `LIVE · Configurable Search (${searchConfiguredUrl.includes('wikipedia') ? 'MediaWiki + OpenAlex' : 'Custom Endpoint'})` },
        ai: aiCfg
          ? { status: 'live', label: `LIVE · ${aiCfg.provider} (${aiCfg.model}) · Rate-Limited` }
          : { status: 'sample', label: 'SAMPLE · Grounded Study Synthesis · Rate-Limited' },
        call: { status: 'live', label: 'LIVE · Jitsi Meet + WebRTC Audio/Video (Opt-in Mic/Cam)' },
        play: { status: 'live', label: 'LIVE · 2-Player Room Sync Game' },
        food: { status: 'external', label: 'EXTERNAL · Group Order Handoff' },
        profiles: { status: 'live', label: 'LIVE · Real Participants Prioritized' },
      },
      createdAt: room.createdAt,
      updatedAt: room.updatedAt,
    };
  }
}

function buildGroundedStudyAnswer({ question, sourceNode, activeVideo, mode }) {
  const title = sourceNode?.title || activeVideo?.title || 'Pinned Study Source';
  const snippet = (sourceNode?.body || '').trim();
  const transcriptLine = activeVideo?.transcript?.[0]?.text || '';
  const coreFact =
    snippet.length > 20
      ? snippet.slice(0, 360)
      : transcriptLine || 'Active retrieval and connecting primary evidence into a concept map improves retention.';

  return [
    `**Study Synthesis (${title})**`,
    `- **Direct Answer to "${question.slice(0, 96)}":** ${coreFact}`,
    sourceNode?.sourceUrl ? `- **Cited Source:** ${sourceNode.sourceUrl}` : null,
    `- **Key Connection:** Link this note back to *${title}* on your mind map and explain the mechanism in your own words without looking.`,
    `- **Quick Self-Check:** Can you state the main input, mechanism, and output described in *${title}* in one sentence?`,
    mode === 'local-library' ? `_(Generated locally from Lamp Bunny Mini Kiwix/Video context with zero upstream internet.)_` : null,
  ]
    .filter(Boolean)
    .join('\n');
}

/**
 * Configurable server-side Search endpoint handler:
 * 1. If `localLibrary=1` is passed, searches Lamp Bunny Mini local Kiwix articles without touching WAN.
 * 2. If `SEARCH_API_URL` is configured (e.g. SearXNG JSON API `https://searx.example/search` or custom JSON endpoint),
 *    queries `SEARCH_API_URL?q=...&format=json`.
 * 3. Otherwise queries open-source MediaWiki (Wikipedia) Action API + OpenAlex scholarly API in parallel.
 * 4. If network/upstream is unreachable, returns honest `SAMPLE` fallback study results with recovery notice.
 */
export async function executeConfigurableSearch({
  query = '',
  localLibrary = false,
  env = process.env,
  fetchImpl = fetch,
} = {}) {
  const cleanQ = String(query || '').trim().slice(0, 140) || 'cellular respiration active recall';

  if (localLibrary) {
    const localRes = await queryLocalKiwix({ query: cleanQ, env, fetchImpl });
    return {
      query: cleanQ,
      integration: localRes.integration,
      results: (localRes.articles || []).map((a) => ({
        id: `kiwix-${a.slug}`,
        title: a.title,
        url: a.url,
        source: `Kiwix Local (${a.zimArchive})`,
        integrationStatus: 'live',
        snippet: `${a.summary} ${a.sections?.[0]?.body || ''}`.trim().slice(0, 340),
        kiwixSlug: a.slug,
      })),
    };
  }

  const customEndpoint = String(env.SEARCH_API_URL || '').trim();
  if (customEndpoint) {
    try {
      const u = new URL(customEndpoint);
      u.searchParams.set('q', cleanQ);
      if (!u.searchParams.has('format')) u.searchParams.set('format', 'json');
      const res = await fetchImpl(u.toString(), {
        headers: { Accept: 'application/json', 'User-Agent': 'OpenHopStudyRoom/1.0' },
        signal: AbortSignal.timeout(4500),
      });
      if (!res.ok) throw new Error(`Search upstream HTTP ${res.status}`);
      const data = await res.json();
      const rawList = Array.isArray(data.results) ? data.results : Array.isArray(data.items) ? data.items : [];
      const mapped = rawList.slice(0, 8).map((item, idx) => ({
        id: `custom-${idx}-${Date.now()}`,
        title: String(item.title || item.name || 'Search Result').slice(0, 120),
        url: String(item.url || item.link || ''),
        source: String(item.engine || item.source || 'Configured Search API'),
        integrationStatus: 'live',
        snippet: String(item.content || item.snippet || item.description || '').replace(/<[^>]+>/g, '').slice(0, 320),
      }));
      if (mapped.length > 0) {
        return {
          query: cleanQ,
          integration: {
            status: 'live',
            provider: 'custom-search-endpoint',
            endpoint: u.origin,
            label: `LIVE · Custom Search (${u.hostname})`,
          },
          results: mapped,
        };
      }
    } catch (err) {
      return {
        query: cleanQ,
        integration: {
          status: 'unavailable',
          provider: 'custom-search-endpoint',
          label: 'UNAVAILABLE · Configured Search Unreachable (Showing Sample Pack)',
          error: err.message,
        },
        results: SAMPLE_SEARCH_FALLBACK,
      };
    }
  }

  // Default open-source search: Wikipedia MediaWiki Action API + OpenAlex Works API
  try {
    const wikiUrl = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(cleanQ)}&utf8=1&format=json&srlimit=5`;
    const openAlexUrl = `https://api.openalex.org/works?search=${encodeURIComponent(cleanQ)}&per-page=3`;

    const [wikiRes, oaRes] = await Promise.allSettled([
      fetchImpl(wikiUrl, {
        headers: { 'User-Agent': 'OpenHopStudyDemo/1.0 (https://open-hop-ten.vercel.app)' },
        signal: AbortSignal.timeout(4500),
      }),
      fetchImpl(openAlexUrl, {
        headers: { 'User-Agent': 'OpenHopStudyDemo/1.0 (https://open-hop-ten.vercel.app)' },
        signal: AbortSignal.timeout(4500),
      }),
    ]);

    const combined = [];

    if (wikiRes.status === 'fulfilled' && wikiRes.value.ok) {
      const wikiJson = await wikiRes.value.json();
      const hits = wikiJson?.query?.search || [];
      for (const h of hits) {
        const cleanSnippet = String(h.snippet || '')
          .replace(/<[^>]+>/g, '')
          .replace(/&quot;/g, '"')
          .replace(/&#039;/g, "'")
          .replace(/&amp;/g, '&');
        combined.push({
          id: `wiki-${h.pageid}`,
          title: h.title,
          url: `https://en.wikipedia.org/wiki/${encodeURIComponent(String(h.title).replace(/\s+/g, '_'))}`,
          source: 'Wikipedia (MediaWiki Open API)',
          integrationStatus: 'live',
          snippet: cleanSnippet.slice(0, 320),
        });
      }
    }

    if (oaRes.status === 'fulfilled' && oaRes.value.ok) {
      const oaJson = await oaRes.value.json();
      const works = oaJson?.results || [];
      for (const w of works) {
        if (!w?.title) continue;
        const year = w.publication_year ? ` (${w.publication_year})` : '';
        const venue = w.primary_location?.source?.display_name || 'OpenAlex Scholarly Index';
        const link = w.doi || w.primary_location?.landing_page_url || w.id;
        combined.push({
          id: `oa-${String(w.id).split('/').pop()}`,
          title: `${w.title}${year}`,
          url: link,
          source: `${venue} · OpenAlex`,
          integrationStatus: 'live',
          snippet: `Peer-reviewed scholarly work (${w.cited_by_count ?? 0} citations). Pin to your study room mind map to analyze key findings with AI.`,
        });
      }
    }

    if (combined.length > 0) {
      return {
        query: cleanQ,
        integration: {
          status: 'live',
          provider: 'mediawiki-openalex',
          label: 'LIVE · Wikipedia + OpenAlex Search',
        },
        results: combined,
      };
    }

    throw new Error('Upstream search returned zero reachable results.');
  } catch (err) {
    const qLower = cleanQ.toLowerCase();
    const filtered = SAMPLE_SEARCH_FALLBACK.filter((item) =>
      `${item.title} ${item.snippet}`.toLowerCase().includes(qLower)
    );
    return {
      query: cleanQ,
      integration: {
        status: 'sample',
        provider: 'sample-fallback',
        label: 'SAMPLE · Offline Fallback Results (Upstream Network Unavailable)',
        error: err.message,
      },
      results: filtered.length > 0 ? filtered : SAMPLE_SEARCH_FALLBACK,
    };
  }
}
