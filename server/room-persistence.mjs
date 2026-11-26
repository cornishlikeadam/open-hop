// Durable Study Room storage shared by every server instance.
//
// On Vercel each function instance has its own memory and /tmp, so a room made
// on one instance was "not found" on the next. When SUPABASE_SERVICE_ROLE_KEY
// is set, each room is kept as one private JSON object in Supabase Storage
// (bucket `study-rooms`, never public). The service key stays on the server.
// Without the key the manager keeps its local JSON file, as before.


export function createRoomDocStore(opts = {}) {
  return createDocStore({ ...opts, bucket: 'study-rooms' });
}

// Personal Pads use the same mechanism in their own private bucket.
export function createPadDocStore(opts = {}) {
  return createDocStore({ ...opts, bucket: 'pads' });
}

export function createDocStore({ env = process.env, fetchImpl = globalThis.fetch, bucket: BUCKET = 'study-rooms' } = {}) {
  const url = (env.SUPABASE_URL || env.VITE_SUPABASE_URL || '').replace(/\/+$/, '');
  const key = env.SUPABASE_SERVICE_ROLE_KEY || '';
  if (!url || !key || typeof fetchImpl !== 'function') return null;

  const headers = { Authorization: `Bearer ${key}`, apikey: key };
  const objectPath = (roomId) => `${BUCKET}/${encodeURIComponent(roomId)}.json`;
  let bucketReady = null;

  function ensureBucket() {
    bucketReady ||= fetchImpl(`${url}/storage/v1/bucket`, {
      method: 'POST',
      headers: { ...headers, 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: BUCKET, name: BUCKET, public: false }),
    })
      .then(async (res) => {
        // 200 created; 400/409 already exists. Anything else is a real failure.
        if (res.ok || res.status === 400 || res.status === 409) return true;
        bucketReady = null;
        throw new Error(`study-rooms bucket unavailable (${res.status})`);
      })
      .catch((err) => {
        bucketReady = null;
        throw err;
      });
    return bucketReady;
  }

  return {
    kind: 'supabase-storage',

    async load(roomId) {
      // Supabase serves Storage through a CDN that can answer a plain URL with an
      // older copy for a while after an update. A unique query string always reaches
      // the origin, so every instance reads the room as it is right now.
      const fresh = `v=${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
      const res = await fetchImpl(`${url}/storage/v1/object/authenticated/${objectPath(roomId)}?${fresh}`, {
        headers: { ...headers, 'Cache-Control': 'no-cache' },
      });
      if (res.status === 404 || res.status === 400) return null;
      if (!res.ok) throw new Error(`room load failed (${res.status})`);
      return res.json();
    },

    async save(room) {
      const put = () =>
        fetchImpl(`${url}/storage/v1/object/${objectPath(room.id)}`, {
          method: 'POST',
          headers: { ...headers, 'Content-Type': 'application/json', 'x-upsert': 'true', 'Cache-Control': 'no-cache' },
          body: JSON.stringify(room),
        });
      // Save first; only a missing bucket costs the extra round trip to create it.
      let res = await put();
      if (res.status === 400 || res.status === 404) {
        await ensureBucket();
        res = await put();
      }
      if (!res.ok) throw new Error(`room save failed (${res.status})`);
    },
  };
}
