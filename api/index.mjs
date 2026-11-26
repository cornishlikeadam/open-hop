import { createRequestHandler } from '../server/index.mjs';
import { BoardStore } from '../server/store.mjs';

// Reuse singleton store across warm Vercel Serverless invocations
const store = globalThis.__openHopStore || (globalThis.__openHopStore = new BoardStore());
const handler = createRequestHandler({ store });

export default async function vercelHandler(req, res) {
  return handler(req, res);
}
