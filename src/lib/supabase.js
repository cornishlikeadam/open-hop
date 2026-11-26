import { createClient } from '@supabase/supabase-js';

let cachedClient = null;
let cachedConfigKey = '';

export function getSupabaseConfig() {
  const envUrl = import.meta.env?.VITE_SUPABASE_URL || '';
  const envKey = import.meta.env?.VITE_SUPABASE_ANON_KEY || '';
  if (envUrl && envKey) {
    return { url: envUrl, anonKey: envKey, source: 'env' };
  }
  try {
    const raw = window.localStorage.getItem('openhop_supabase_cfg');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.url && parsed?.anonKey) {
        return { url: parsed.url, anonKey: parsed.anonKey, source: 'local' };
      }
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

export function isSupabaseLive() {
  return Boolean(getSupabaseConfig());
}

export function getSupabaseClient() {
  const cfg = getSupabaseConfig();
  if (!cfg) return null;
  const key = `${cfg.url}|${cfg.anonKey}`;
  if (cachedClient && cachedConfigKey === key) return cachedClient;
  cachedClient = createClient(cfg.url, cfg.anonKey, {
    realtime: { params: { eventsPerSecond: 15 } },
  });
  cachedConfigKey = key;
  return cachedClient;
}

export async function upsertSupabaseProfile(profile) {
  const sb = getSupabaseClient();
  if (!sb || !profile?.handle) return null;
  const { data, error } = await sb
    .from('profiles')
    .upsert(
      {
        handle: profile.handle.toLowerCase(),
        display_name: profile.displayName || profile.handle,
        role: profile.role || 'Builder',
        bio: profile.bio || '',
        vibe: profile.vibe || '',
        avatar_color: profile.color || '#2563eb',
        plan: profile.plan || 'free',
        lamp_bunny_paired: Boolean(profile.lampBunnyPaired),
        last_seen_at: new Date().toISOString(),
      },
      { onConflict: 'handle' }
    )
    .select()
    .maybeSingle();
  if (error) return null;
  return data;
}

export async function fetchSupabaseProfile(handle) {
  const sb = getSupabaseClient();
  if (!sb || !handle) return null;
  const clean = String(handle).replace(/^@+/, '').toLowerCase();
  const { data, error } = await sb
    .from('profiles')
    .select('*')
    .eq('handle', clean)
    .maybeSingle();
  if (error || !data) return null;
  return {
    handle: data.handle,
    displayName: data.display_name || data.handle,
    role: data.role || 'Builder',
    bio: data.bio || '',
    vibe: data.vibe || '',
    color: data.avatar_color || '#2563eb',
    plan: data.plan || 'free',
    lampBunnyPaired: Boolean(data.lamp_bunny_paired),
    lastSeenAt: data.last_seen_at,
  };
}

/**
 * Joins a live Open Hop realtime channel (Supabase Realtime if configured, with
 * cross-tab BroadcastChannel mirror so local/unconfigured testing also works live).
 */
export function joinRoomRealtime({
  roomId = 'open-hop-main',
  clientId,
  user,
  onCursor,
  onPing,
  onPoll,
  onSignal,
  onPresence,
  onStrangerPacket,
}) {
  const sb = getSupabaseClient();
  const localBc =
    typeof BroadcastChannel !== 'undefined'
      ? new BroadcastChannel(`openhop-rt-${roomId}`)
      : null;

  const handlePacket = (event, payload) => {
    if (!payload || payload.clientId === clientId) return;
    if (event === 'cursor') onCursor?.(payload);
    else if (event === 'ping') onPing?.(payload);
    else if (event === 'poll') onPoll?.(payload);
    else if (event === 'rtc-signal') onSignal?.(payload);
    else if (event === 'stranger') onStrangerPacket?.(payload);
  };

  if (localBc) {
    localBc.onmessage = (ev) => {
      const msg = ev.data;
      if (msg?.event) handlePacket(msg.event, msg.payload);
    };
  }

  let sbChannel = null;
  if (sb) {
    sbChannel = sb.channel(`room:${roomId}`, {
      config: { presence: { key: clientId } },
    });

    sbChannel
      .on('broadcast', { event: 'cursor' }, ({ payload }) => handlePacket('cursor', payload))
      .on('broadcast', { event: 'ping' }, ({ payload }) => handlePacket('ping', payload))
      .on('broadcast', { event: 'poll' }, ({ payload }) => handlePacket('poll', payload))
      .on('broadcast', { event: 'rtc-signal' }, ({ payload }) => handlePacket('rtc-signal', payload))
      .on('broadcast', { event: 'stranger' }, ({ payload }) => handlePacket('stranger', payload))
      .on('presence', { event: 'sync' }, () => {
        const state = sbChannel.presenceState();
        const peers = [];
        for (const [key, list] of Object.entries(state)) {
          if (key === clientId) continue;
          const latest = list?.[list.length - 1];
          if (latest) peers.push({ clientId: key, ...latest });
        }
        onPresence?.(peers);
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await sbChannel.track({
            handle: user?.handle || 'guest',
            displayName: user?.displayName || user?.handle || 'Guest',
            color: user?.color || '#2563eb',
            voiceOn: false,
            at: Date.now(),
          });
        }
      });
  }

  const send = (event, payload) => {
    const full = { ...payload, clientId, at: Date.now() };
    try {
      localBc?.postMessage({ event, payload: full });
    } catch {
      // ignore
    }
    if (sbChannel) {
      sbChannel.send({ type: 'broadcast', event, payload: full }).catch(() => {});
    }
  };

  const trackState = (patch) => {
    if (!sbChannel) return;
    sbChannel
      .track({
        handle: user?.handle || 'guest',
        displayName: user?.displayName || user?.handle || 'Guest',
        color: user?.color || '#2563eb',
        ...patch,
        at: Date.now(),
      })
      .catch(() => {});
  };

  return {
    isSupabase: Boolean(sbChannel),
    sendCursor: (x, y) =>
      send('cursor', {
        handle: user?.handle || 'guest',
        color: user?.color || '#2563eb',
        x,
        y,
      }),
    sendPing: (beacon) => send('ping', beacon),
    sendPoll: (poll) => send('poll', poll),
    sendSignal: (signal) => send('rtc-signal', signal),
    sendStranger: (packet) => send('stranger', packet),
    trackState,
    leave: () => {
      try {
        localBc?.close();
      } catch {
        // ignore
      }
      if (sbChannel && sb) {
        sb.removeChannel(sbChannel).catch(() => {});
      }
    },
  };
}
