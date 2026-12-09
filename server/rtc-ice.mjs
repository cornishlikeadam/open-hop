// ICE servers for video calls. STUN alone connects most home networks; a TURN
// relay is needed when either side is behind a strict NAT (phones on cellular,
// school or office Wi-Fi). Free options:
//   Cloudflare Realtime TURN: CLOUDFLARE_TURN_KEY_ID + CLOUDFLARE_TURN_API_TOKEN (1,000 GB/month free)
//   Any TURN service:         TURN_URLS (comma separated) + TURN_USERNAME + TURN_CREDENTIAL
const RELAY_TTL_SECONDS = 4 * 60 * 60;
const STUN = [{ urls: ['stun:stun.cloudflare.com:3478', 'stun:stun.l.google.com:19302'] }];

let cached = null;

export async function iceServers({ env = process.env, fetchImpl = fetch } = {}) {
  if (env.CLOUDFLARE_TURN_KEY_ID && env.CLOUDFLARE_TURN_API_TOKEN) {
    if (cached && cached.until > Date.now()) return cached.servers;
    try {
      const res = await fetchImpl(
        `https://rtc.live.cloudflare.com/v1/turn/keys/${env.CLOUDFLARE_TURN_KEY_ID}/credentials/generate-ice-servers`,
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${env.CLOUDFLARE_TURN_API_TOKEN}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ ttl: RELAY_TTL_SECONDS }),
          signal: AbortSignal.timeout(5000),
        }
      );
      if (res.ok) {
        const data = await res.json();
        const servers = [].concat(data.iceServers || []);
        cached = { servers, until: Date.now() + 30 * 60_000 };
        return servers;
      }
    } catch {
      // fall back to STUN
    }
  }
  if (env.TURN_URLS && env.TURN_USERNAME && env.TURN_CREDENTIAL) {
    return [...STUN, { urls: env.TURN_URLS.split(',').map((u) => u.trim()), username: env.TURN_USERNAME, credential: env.TURN_CREDENTIAL }];
  }
  return STUN;
}
