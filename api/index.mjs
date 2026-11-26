import { createRequestHandler } from '../server/index.mjs';
import { BoardStore } from '../server/store.mjs';
import { StudyRoomManager } from '../server/study-rooms.mjs';

// Reuse singleton stores across warm Vercel Serverless invocations
const store = globalThis.__openHopStore || (globalThis.__openHopStore = new BoardStore());
const roomManager = globalThis.__openHopRooms || (globalThis.__openHopRooms = new StudyRoomManager());
const handler = createRequestHandler({ store, roomManager });

export default async function vercelHandler(req, res) {
  return handler(req, res);
}
