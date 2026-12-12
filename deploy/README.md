# Deploying the Open Hop tldraw sync server

The Canvas tab syncs via TLSync websockets (`/tldraw/<roomId>`, one room per
pad). Vercel serverless functions cannot hold websockets, so production sync
needs this Node server on a long-lived host. The same process also serves the
snapshot persistence API.

## Fly.io (template included)

```bash
fly auth login
fly apps create open-hop-sync
fly deploy --config deploy/fly.toml
```

Then point the production client at it (build-time env, then redeploy):

```bash
# Vercel dashboard: VITE_TLDRAW_SYNC_URL=wss://open-hop-sync.fly.dev/tldraw
vercel env add VITE_TLDRAW_SYNC_URL production
vercel --prod
```

## Any VPS / Docker host

```bash
docker build -f deploy/Dockerfile -t open-hop-server .
docker run -d -p 8789:8789 -e HOST=0.0.0.0 --restart unless-stopped open-hop-server
# behind your reverse proxy (TLS termination), then:
# VITE_TLDRAW_SYNC_URL=wss://your-host.example/tldraw
```

## Notes

- Rooms are in-memory: a restart clears live rooms; clients re-seed from
  their server/local snapshots. Swap `InMemorySyncStorage` for the sync-core
  SQLite/Durable Object wrappers when durability matters.
- Without `VITE_TLDRAW_SYNC_URL`, a standalone deployment still auto-enables
  sync same-origin (the server advertises `tldrawSync: true` in `/api/health`).
- Set `OPENHOP_SECRET` on the host so sessions aren't signed with the dev secret.
