// One Pad per visitor.
//
// Every browser gets a random `hop_pad` cookie, and that id names its own Pad,
// which starts as the demo seed (Guide, YouTube, Hangout, Terminal, DoorDash, Inspo, Prompt Engineer). With SUPABASE_SERVICE_ROLE_KEY set, each
// Pad is a private JSON object in the `pads` Storage bucket, so it follows the
// visitor across server instances; without it, Pads are files under data/pads/.
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { BoardStore } from './store.mjs';
import { createPadDocStore } from './room-persistence.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const IS_SERVERLESS = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
const DEFAULT_DIR = IS_SERVERLESS ? path.join(os.tmpdir(), 'open-hop-pads') : path.resolve(__dirname, '../data/pads');

export const PAD_COOKIE = 'hop_pad';
const PAD_ID = /^[a-f0-9]{32}$/;

export function newPadId() {
  return crypto.randomBytes(16).toString('hex');
}

export function isPadId(value) {
  return PAD_ID.test(String(value || ''));
}

export class PadRegistry {
  constructor({ dir = DEFAULT_DIR, docStore = createPadDocStore(), cacheSize = 200 } = {}) {
    this.dir = dir;
    this.docStore = docStore;
    this.cacheSize = cacheSize;
    this.cache = new Map(); // padId -> BoardStore (most recent last)
  }

  #cached(padId) {
    let store = this.cache.get(padId);
    if (store) {
      this.cache.delete(padId);
    } else {
      // A missing file seeds the demo Pad, including Prompt Engineer.
      store = new BoardStore(path.join(this.dir, `${padId}.json`));
    }
    this.cache.set(padId, store);
    while (this.cache.size > this.cacheSize) this.cache.delete(this.cache.keys().next().value);
    return store;
  }

  /**
   * Opens a visitor's Pad for one request. With a shared store it reads the latest
   * copy first; `commit()` stores it again if the request changed it.
   */
  async open(padId) {
    const store = this.#cached(padId);
    if (this.docStore) {
      const doc = await this.docStore.load(padId);
      if (doc?.state) store.save(doc.state);
    }
    const before = JSON.stringify(store.state);
    return {
      store,
      commit: async () => {
        if (!this.docStore) return;
        const after = JSON.stringify(store.state);
        if (after === before) return;
        await this.docStore.save({ id: padId, state: store.state });
      },
    };
  }
}
