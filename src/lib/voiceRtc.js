import { fetchCallIceServers } from './api.js';

let ICE_SERVERS = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  { urls: 'stun:stun.cloudflare.com:3478' },
];

// Reuse credentials briefly and retry on later calls if the relay is offline.
let iceLoad = null;
let refreshIceAt = 0;
let iceStatus = { ready: false, hasRelay: false, source: 'stun-default', checkedAt: 0 };

export function getIceStatus() {
  return { ...iceStatus };
}

export function loadIceServers() {
  if (Date.now() < refreshIceAt) return Promise.resolve();
  iceLoad ||= fetchCallIceServers()
    .then(({ iceServers }) => {
      if (!Array.isArray(iceServers) || !iceServers.length) {
        iceStatus = { ready: true, hasRelay: false, source: 'stun-default', checkedAt: Date.now() };
        return;
      }
      ICE_SERVERS = iceServers;
      const hasRelay = iceServers.some(({ urls }) => [].concat(urls).some((url) => /^turns?:/.test(String(url))));
      iceStatus = { ready: true, hasRelay, source: hasRelay ? 'turn+stun' : 'stun-only', checkedAt: Date.now() };
      refreshIceAt = Date.now() + (hasRelay ? 15 * 60_000 : 30_000);
    })
    .catch(() => {
      iceStatus = { ready: true, hasRelay: false, source: 'stun-default', checkedAt: Date.now() };
    })
    .finally(() => { iceLoad = null; });
  return iceLoad;
}

/**
 * Open-source peer-to-peer WebRTC voice room manager (Free tier: live avatars + voice).
 * Uses native RTCPeerConnection + public STUN + Supabase Realtime signaling (zero paid SaaS).
 */
export function createVoiceMesh({ clientId, sendSignal, onPeerAudio, onPeerVideo, onSpeakingChange, onPeersChange, video = false, peerId, peerIds }) {
  const allowed = peerIds?.length ? new Set(peerIds) : peerId ? new Set([peerId]) : null;
  let localStream = null;
  let stopped = false;
  let muted = false;
  let audioCtx = null;
  let meterTimer = null;
  const peers = new Map(); // remoteClientId -> { pc, audioEl }

  function notifyPeers() {
    onPeersChange?.(Array.from(peers.keys()));
  }

  function startSpeakingMeter(stream) {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      audioCtx = new Ctx();
      const src = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      src.connect(analyser);
      const buf = new Uint8Array(analyser.frequencyBinCount);
      meterTimer = window.setInterval(() => {
        if (muted) {
          onSpeakingChange?.(false);
          return;
        }
        analyser.getByteFrequencyData(buf);
        let sum = 0;
        for (let i = 0; i < buf.length; i++) sum += buf[i];
        const avg = sum / buf.length;
        onSpeakingChange?.(avg > 14);
      }, 150);
    } catch {
      // AudioContext optional
    }
  }

  function ensurePeer(remoteId) {
    if (peers.has(remoteId)) return peers.get(remoteId);
    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
    const entry = { pc, audioEl: null, pendingIce: [] };
    peers.set(remoteId, entry);
    notifyPeers();

    if (localStream) {
      for (const track of localStream.getTracks()) {
        pc.addTrack(track, localStream);
      }
    }

    pc.onicecandidate = (ev) => {
      if (ev.candidate) {
        sendSignal({ to: remoteId, kind: 'ice', candidate: ev.candidate.toJSON() });
      }
    };

    pc.ontrack = (ev) => {
      const stream = ev.streams?.[0];
      if (!stream) return;
      if (video) {
        onPeerVideo?.(stream, remoteId);
        return;
      }
      if (!entry.audioEl) {
        // Detached <audio> elements are not reliably played by browsers, so the
        // element is mounted (visually hidden) and played explicitly.
        const audio = document.createElement('audio');
        audio.autoplay = true;
        audio.playsInline = true;
        audio.dataset.openhopVoicePeer = remoteId;
        audio.style.display = 'none';
        audio.srcObject = stream;
        document.body.appendChild(audio);
        entry.audioEl = audio;
        audio.play().catch(() => {});
        onPeerAudio?.(remoteId, stream);
      }
    };

    pc.onconnectionstatechange = () => {
      // 'disconnected' is often transient (network blip) and recovers on its own.
      if (['failed', 'closed'].includes(pc.connectionState)) {
        closePeer(remoteId);
      }
    };

    return entry;
  }

  function closePeer(remoteId) {
    const entry = peers.get(remoteId);
    if (!entry) return;
    try {
      entry.pc.close();
      if (entry.audioEl) {
        entry.audioEl.srcObject = null;
        entry.audioEl.remove();
      }
    } catch {
      // ignore
    }
    peers.delete(remoteId);
    if (video) onPeerVideo?.(null, remoteId);
    notifyPeers();
  }

  async function start() {
    await loadIceServers();
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error(video ? 'Camera access is unavailable in this browser.' : 'Microphone access is unavailable in this browser.');
    }
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      video,
    });
    if (stopped) {
      for (const track of stream.getTracks()) track.stop();
      return null;
    }
    localStream = stream;
    if (!video) startSpeakingMeter(localStream);
    // Announce presence to any active voice peers so they initiate/respond
    sendSignal({ kind: 'voice-hello' });
    return localStream;
  }

  async function flushPendingIce(entry) {
    const queued = entry.pendingIce.splice(0);
    for (const candidate of queued) {
      await entry.pc.addIceCandidate(new RTCIceCandidate(candidate)).catch(() => {});
    }
  }

  async function processSignal(payload) {
    const from = payload.clientId;
    if (!from || from === clientId || (allowed && !allowed.has(from))) return;
    if (payload.to && payload.to !== clientId) return;
    if (!localStream) return;

    if (payload.kind === 'voice-hello') {
      const entry = ensurePeer(from);
      if (entry.pc.signalingState !== 'stable') return;
      const offer = await entry.pc.createOffer();
      await entry.pc.setLocalDescription(offer);
      sendSignal({ to: from, kind: 'offer', sdp: entry.pc.localDescription.toJSON() });
      return;
    }

    if (payload.kind === 'offer' && payload.sdp) {
      const entry = ensurePeer(from);
      if (entry.pc.signalingState !== 'stable') {
        // Both sides offered at once. The lower id keeps its own offer; the
        // other side drops its offer and answers instead.
        if (clientId < from) return;
        await entry.pc.setLocalDescription({ type: 'rollback' }).catch(() => {});
      }
      await entry.pc.setRemoteDescription(new RTCSessionDescription(payload.sdp));
      await flushPendingIce(entry);
      const answer = await entry.pc.createAnswer();
      await entry.pc.setLocalDescription(answer);
      sendSignal({ to: from, kind: 'answer', sdp: entry.pc.localDescription.toJSON() });
      return;
    }

    if (payload.kind === 'answer' && payload.sdp) {
      const entry = peers.get(from);
      if (entry && entry.pc.signalingState === 'have-local-offer') {
        await entry.pc.setRemoteDescription(new RTCSessionDescription(payload.sdp));
        await flushPendingIce(entry);
      }
      return;
    }

    if (payload.kind === 'ice' && payload.candidate) {
      const entry = peers.get(from);
      if (!entry) return;
      // Candidates that arrive before the remote description would be rejected,
      // so they wait until the offer/answer has been applied.
      if (!entry.pc.remoteDescription) {
        entry.pendingIce.push(payload.candidate);
        return;
      }
      await entry.pc.addIceCandidate(new RTCIceCandidate(payload.candidate)).catch(() => {});
      return;
    }

    if (payload.kind === 'voice-bye') {
      closePeer(from);
    }
  }

  // Signals are handled strictly in arrival order; overlapping async handlers
  // would otherwise apply ICE before the offer it belongs to.
  let signalQueue = Promise.resolve();
  function handleSignal(payload) {
    signalQueue = signalQueue.then(() => processSignal(payload)).catch(() => {});
    return signalQueue;
  }

  function setMuted(nextMuted) {
    muted = Boolean(nextMuted);
    if (localStream) {
      for (const track of localStream.getAudioTracks()) {
        track.enabled = !muted;
      }
    }
    if (muted) onSpeakingChange?.(false);
  }

  function stop() {
    stopped = true;
    sendSignal({ kind: 'voice-bye' });
    if (meterTimer) {
      window.clearInterval(meterTimer);
      meterTimer = null;
    }
    if (audioCtx) {
      audioCtx.close().catch(() => {});
      audioCtx = null;
    }
    for (const remoteId of Array.from(peers.keys())) {
      closePeer(remoteId);
    }
    if (localStream) {
      for (const track of localStream.getTracks()) track.stop();
      localStream = null;
    }
    onSpeakingChange?.(false);
  }

  return { start, stop, setMuted, handleSignal };
}
