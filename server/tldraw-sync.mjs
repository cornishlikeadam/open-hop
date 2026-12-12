import { randomUUID } from 'node:crypto';
import { WebSocketServer } from 'ws';
import { TLSocketRoom } from '@tldraw/sync-core';
import { createTLSchema, defaultShapeSchemas } from '@tldraw/tlschema';
import { T } from '@tldraw/validate';

/**
 * TLSync server for the tldraw Canvas tab: one room per logical pad.
 * Rooms live in memory (per-process); restart = clean rooms, clients
 * re-seed from the Pad board. Durable hosting (Cloudflare Durable
 * Objects) can swap InMemorySyncStorage later without protocol changes.
 * Vercel serverless functions cannot hold websockets — this only runs
 * on the standalone Node server (server/index.mjs createAppServer).
 */
const schema = createTLSchema({
  shapes: {
    ...defaultShapeSchemas,
    board: {
      props: {
        w: T.number,
        h: T.number,
        title: T.string,
        boardType: T.string,
        content: T.optional(T.string),
        meta: T.optional(T.object),
      },
    },
    room: {
      props: {
        w: T.number,
        h: T.number,
        building: T.string,
        unitNumber: T.string,
        status: T.string,
        beds: T.optional(T.number),
        notes: T.optional(T.string),
      },
    },
  },
});

export function parseTldrawRoomId(url) {
  try {
    const match = new URL(url, 'http://localhost').pathname.match(/^\/tldraw\/([^/]+)\/?$/);
    return match ? decodeURIComponent(match[1]) : null;
  } catch {
    return null;
  }
}

export function attachTldrawSync(server, { maxRooms = 100 } = {}) {
  const rooms = new Map();
  const wss = new WebSocketServer({ noServer: true });

  const roomFor = (roomId) => {
    let room = rooms.get(roomId);
    if (!room) {
      if (rooms.size >= maxRooms) {
        const oldest = rooms.keys().next().value;
        rooms.delete(oldest);
      }
      room = new TLSocketRoom({ schema });
      rooms.set(roomId, room);
    }
    return room;
  };

  server.on('upgrade', (req, socket, head) => {
    const roomId = parseTldrawRoomId(req.url || '');
    if (!roomId) {
      socket.destroy();
      return;
    }
    wss.handleUpgrade(req, socket, head, (ws) => {
      roomFor(roomId).handleSocketConnect({ sessionId: randomUUID(), socket: ws });
    });
  });

  return { rooms, close: () => wss.close() };
}
