import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const IS_SERVERLESS = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
const DATA_DIR = IS_SERVERLESS ? os.tmpdir() : path.resolve(path.dirname(new URL(import.meta.url).pathname), '../data');
const SNAPSHOT_PATH = path.join(DATA_DIR, 'open-hop-canvas-snapshots.json');

export const ROOM_ID_RE = /^[a-zA-Z0-9_-]{1,64}$/;

export function isValidRoomId(roomId) {
  return ROOM_ID_RE.test(String(roomId || ''));
}

/**
 * Durable tldraw snapshots per room: memory cache + one JSON file.
 * Survives reloads and restarts on long-lived hosts; on Vercel the file
 * lives in /tmp (same caveat as the rest of the local store) — the
 * client keeps a localStorage copy and last-write-wins by savedAt.
 */
export class CanvasSnapshotStore {
  constructor(filePath = SNAPSHOT_PATH) {
    this.filePath = filePath;
    this.rooms = new Map();
    try {
      const raw = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      for (const [roomId, entry] of Object.entries(raw?.rooms || {})) {
        if (entry && typeof entry === 'object') this.rooms.set(roomId, entry);
      }
    } catch {
      // First boot or unreadable file: start empty.
    }
  }

  get(roomId) {
    return this.rooms.get(roomId) || null;
  }

  put(roomId, snapshot) {
    const entry = { snapshot, savedAt: new Date().toISOString() };
    this.rooms.set(roomId, entry);
    try {
      fs.mkdirSync(path.dirname(this.filePath), { recursive: true });
      const tmp = `${this.filePath}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify({ rooms: Object.fromEntries(this.rooms) }), 'utf8');
      fs.renameSync(tmp, this.filePath);
    } catch {
      // Warm-memory copy stays authoritative for this process.
    }
    return entry;
  }
}
