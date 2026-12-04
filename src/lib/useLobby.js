import { useCallback, useEffect, useRef, useState } from 'react';
import { joinRoomRealtime } from './supabase';
import { createVoiceMesh } from './voiceRtc';

/**
 * The lobby: who is online, friend calls, board invites, and random video
 * matching (1:1, or two friends matched with another pair as a duo).
 *
 * Everyone online joins one realtime channel. Only people who switch
 * "Video match" on are matched with strangers. Friends can call each other
 * directly. One camera connection (the mesh) lives here, so the call dock and
 * a video pane can both show the same streams.
 */
const LOBBY = 'open-hop-lobby';
const HERE_EVERY_MS = 8000;
const SEEK_EVERY_MS = 4000;

const leaderOf = (group) => group.map((m) => m.clientId).sort()[0];

export function useLobby({ clientId, user, friends = [] }) {
  const [online, setOnline] = useState({});
  const [matchOn, setMatchOn] = useState(false);
  const [incoming, setIncoming] = useState(null);
  const [outgoing, setOutgoing] = useState(null);
  const [call, setCall] = useState(null); // { via, peers: [{clientId, handle, color}], shared }
  const [search, setSearch] = useState('idle'); // idle | searching | matched
  const [localStream, setLocalStream] = useState(null);
  const [remoteStreams, setRemoteStreams] = useState({});
  const [videoError, setVideoError] = useState('');
  const [joining, setJoining] = useState(false);
  const rtRef = useRef(null);
  const meshRef = useRef(null);
  const stateRef = useRef({});
  const me = { clientId, handle: user?.handle || 'guest', color: user?.color || '#e03c31' };
  stateRef.current = { matchOn, call, search, outgoing, me };

  const send = useCallback((packet) => rtRef.current?.sendStranger({ ...packet, handle: me.handle, color: me.color }), [me.handle, me.color]);

  const stopVideo = useCallback(() => {
    meshRef.current?.stop();
    meshRef.current = null;
    setLocalStream(null);
    setRemoteStreams({});
    setJoining(false);
  }, []);

  // The group I search with: just me, or me plus the friend I am already with.
  const myGroup = () => {
    const { call: c } = stateRef.current;
    if (c && (c.via === 'friend' || c.via === 'board') && c.peers.length === 1) return [me, c.peers[0]];
    return [me];
  };

  const seek = useCallback(() => {
    const group = myGroup();
    if (leaderOf(group) !== clientId) return; // only the pair's leader advertises
    send({ kind: 'seek', group: group.map(({ clientId: id, handle, color }) => ({ clientId: id, handle, color })) });
  }, [clientId, send]);

  useEffect(() => {
    if (!clientId) return undefined;
    const rt = joinRoomRealtime({
      roomId: LOBBY,
      clientId,
      user,
      onSignal: (sig) => {
        if (sig.scope === 'call-video') meshRef.current?.handleSignal(sig);
      },
      onStrangerPacket: (pkt) => {
        const st = stateRef.current;
        const from = { clientId: pkt.clientId, handle: pkt.handle || 'guest', color: pkt.color || '#2563eb' };
        if (pkt.kind === 'here') {
          setOnline((prev) => ({ ...prev, [from.handle]: { ...from, matchOn: Boolean(pkt.matchOn), inCall: Boolean(pkt.inCall), at: Date.now() } }));
        } else if (pkt.kind === 'bye') {
          setOnline((prev) => {
            const next = { ...prev };
            if (next[from.handle]?.clientId === from.clientId) delete next[from.handle];
            return next;
          });
          if (st.call?.peers.some((p) => p.clientId === from.clientId)) {
            setCall((c) => {
              if (!c) return c;
              const peers = c.peers.filter((p) => p.clientId !== from.clientId);
              return peers.length ? { ...c, peers } : null;
            });
          }
        } else if (pkt.kind === 'invite' && pkt.toHandle === st.me.handle) {
          setIncoming({ id: pkt.inviteId, from, shared: pkt.shared || null });
        } else if (pkt.kind === 'invite-reply' && pkt.to === clientId && st.outgoing?.id === pkt.inviteId) {
          setOutgoing(null);
          if (pkt.accept) {
            setCall({ via: st.outgoing.shared ? 'board' : 'friend', peers: [from], shared: st.outgoing.shared || null });
          } else {
            setVideoError(`@${from.handle} declined.`);
          }
        } else if (pkt.kind === 'seek' && st.search === 'searching') {
          const theirs = pkt.group || [];
          const mine = myGroup();
          if (theirs.length !== mine.length || theirs.some((m) => mine.some((x) => x.clientId === m.clientId))) return;
          if (leaderOf(mine) !== clientId || clientId > leaderOf(theirs)) return; // lower leader proposes
          const everyone = [...mine, ...theirs].map(({ clientId: id, handle, color }) => ({ clientId: id, handle, color }));
          send({ kind: 'match', to: everyone.map((m) => m.clientId), everyone });
          setCall({ via: 'match', peers: everyone.filter((m) => m.clientId !== clientId), shared: st.call?.shared || null });
          setSearch('matched');
        } else if (pkt.kind === 'match' && (pkt.to || []).includes(clientId) && st.search === 'searching') {
          setCall({ via: 'match', peers: (pkt.everyone || []).filter((m) => m.clientId !== clientId), shared: st.call?.shared || null });
          setSearch('matched');
        } else if (pkt.kind === 'duo-search' && pkt.to === clientId) {
          setSearch('searching');
        } else if (pkt.kind === 'hangup' && (pkt.to || []).includes(clientId)) {
          setCall((c) => {
            if (!c) return c;
            const peers = c.peers.filter((p) => p.clientId !== from.clientId);
            return peers.length ? { ...c, peers } : null;
          });
        }
      },
    });
    rtRef.current = rt;
    const bye = () => rt.sendStranger({ kind: 'bye', handle: me.handle });
    window.addEventListener('pagehide', bye);
    return () => {
      window.removeEventListener('pagehide', bye);
      bye();
      rt.leave();
      rtRef.current = null;
    };
  }, [clientId, user?.handle]); // eslint-disable-line react-hooks/exhaustive-deps

  // Say "I'm here" on a timer; drop people who went quiet.
  useEffect(() => {
    const tick = () => {
      send({ kind: 'here', matchOn: stateRef.current.matchOn, inCall: Boolean(stateRef.current.call) });
      setOnline((prev) => {
        const cutoff = Date.now() - HERE_EVERY_MS * 3;
        const next = {};
        for (const [k, v] of Object.entries(prev)) if (v.at > cutoff) next[k] = v;
        return next;
      });
    };
    tick();
    const t = setInterval(tick, HERE_EVERY_MS);
    return () => clearInterval(t);
  }, [send, matchOn, call]);

  // While searching, re-advertise so people who arrive later still match.
  useEffect(() => {
    if (search !== 'searching') return undefined;
    seek();
    const t = setInterval(seek, SEEK_EVERY_MS);
    return () => clearInterval(t);
  }, [search, seek]);

  // A call that loses everyone ends the video too.
  useEffect(() => {
    if (!call) {
      stopVideo();
      if (search === 'matched') setSearch(matchOn ? 'searching' : 'idle');
    }
  }, [call]); // eslint-disable-line react-hooks/exhaustive-deps

  // Restart the camera mesh when the people in the call change.
  const peerKey = (call?.peers || []).map((p) => p.clientId).sort().join(',');
  useEffect(() => {
    if (meshRef.current) {
      stopVideo();
      if (peerKey) joinVideo(); // eslint-disable-line no-use-before-define
    }
  }, [peerKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const joinVideo = useCallback(async () => {
    const peers = stateRef.current.call?.peers || [];
    if (!peers.length || meshRef.current) return;
    setVideoError('');
    setJoining(true);
    const mesh = createVoiceMesh({
      clientId,
      peerIds: peers.map((p) => p.clientId),
      video: true,
      sendSignal: (signal) => rtRef.current?.sendSignal({ ...signal, scope: 'call-video' }),
      onPeerVideo: (stream, remoteId) =>
        setRemoteStreams((prev) => {
          const next = { ...prev };
          if (stream) next[remoteId] = stream;
          else delete next[remoteId];
          return next;
        }),
    });
    meshRef.current = mesh;
    try {
      const stream = await mesh.start();
      if (meshRef.current === mesh) setLocalStream(stream);
    } catch (err) {
      if (meshRef.current === mesh) {
        stopVideo();
        setVideoError(err.message || 'Camera or microphone access failed.');
      }
    } finally {
      if (meshRef.current === mesh) setJoining(false);
    }
  }, [clientId, stopVideo]);

  const inviteFriend = useCallback((handle, shared = null) => {
    const id = `${clientId}-${Date.now().toString(36)}`;
    setOutgoing({ id, toHandle: handle, shared });
    setVideoError('');
    send({ kind: 'invite', toHandle: handle, inviteId: id, shared });
  }, [clientId, send]);

  const answerInvite = useCallback((accept) => {
    const inv = incoming;
    if (!inv) return null;
    send({ kind: 'invite-reply', to: inv.from.clientId, inviteId: inv.id, accept });
    setIncoming(null);
    if (accept) setCall({ via: inv.shared ? 'board' : 'friend', peers: [inv.from], shared: inv.shared });
    return accept ? inv : null;
  }, [incoming, send]);

  const toggleMatch = useCallback(() => {
    setMatchOn((on) => {
      const next = !on;
      if (next && !stateRef.current.call) setSearch('searching');
      if (!next && stateRef.current.search === 'searching') setSearch('idle');
      return next;
    });
  }, []);

  // Two friends in a call look for another pair together.
  const matchAsDuo = useCallback(() => {
    const c = stateRef.current.call;
    if (!c || c.peers.length !== 1) return;
    send({ kind: 'duo-search', to: c.peers[0].clientId });
    setSearch('searching');
  }, [send]);

  const nextMatch = useCallback(() => {
    const c = stateRef.current.call;
    if (c?.via === 'match') {
      send({ kind: 'hangup', to: c.peers.map((p) => p.clientId) });
      setCall(null);
    }
    setSearch('searching');
  }, [send]);

  const hangUp = useCallback(() => {
    const c = stateRef.current.call;
    if (c) send({ kind: 'hangup', to: c.peers.map((p) => p.clientId) });
    setCall(null);
    setSearch(stateRef.current.matchOn ? 'searching' : 'idle');
  }, [send]);

  const friendsOnline = friends
    .map((h) => online[String(h).replace(/^@/, '')])
    .filter(Boolean);

  return {
    online,
    friendsOnline,
    matchOn,
    search,
    incoming,
    outgoing,
    call,
    localStream,
    remoteStreams,
    joining,
    videoError,
    toggleMatch,
    inviteFriend,
    answerInvite,
    joinVideo,
    leaveVideo: stopVideo,
    matchAsDuo,
    nextMatch,
    hangUp,
    cancelInvite: () => setOutgoing(null),
  };
}
