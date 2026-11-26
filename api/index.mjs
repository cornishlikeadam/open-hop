import { createRequestHandler } from '../server/index.mjs';
import { BoardStore } from '../server/store.mjs';
import { StudyRoomManager } from '../server/study-rooms.mjs';
import { PadRegistry } from '../server/pad-registry.mjs';

// Reuse singleton stores across warm Vercel Serverless invocations
const store = globalThis.__openHopStore || (globalThis.__openHopStore = new BoardStore());
const roomManager = globalThis.__openHopRooms || (globalThis.__openHopRooms = new StudyRoomManager());
const pads = globalThis.__openHopPads || (globalThis.__openHopPads = new PadRegistry());
const handler = createRequestHandler({ store, roomManager, pads });

export default async function vercelHandler(req, res) {
  await handler(req, res);
  // A write's Pad save finishes before the response does; wait for it here too.
  if (res.padSave) await res.padSave;
}
