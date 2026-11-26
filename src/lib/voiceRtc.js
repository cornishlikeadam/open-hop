const ICE_SERVERS = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  { urls: 'stun:stun.cloudflare.com:3478' },
];

/**
 * Open-source peer-to-peer WebRTC voice room manager (Free tier: live avatars + voice).
 * Uses native RTCPeerConnection + public STUN + Supabase Realtime signaling (zero paid SaaS).
 */
export function createVoiceMesh({ clientId, sendSignal, onPeerAudio, onSpeakingChange, onPeersChange }) {
  let localStream = null;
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
    const entry = { pc, audioEl: null };
    peers.set(remoteId, entry);
    notifyPeers();

    if (localStream) {
      for (const track of localStream.getTracks()) {
        pc.addTrack(track, localStream);
      }
    }

    pc.onicecandidate = (ev) => {
      if (ev.candidate) {
        sendSignal({ to: remoteId, kind: 'ice', candidate: ev.candidate });
      }
    };

    pc.ontrack = (ev) => {
      const stream = ev.streams?.[0];
      if (!stream) return;
      if (!entry.audioEl) {
        const audio = document.createElement('audio');
        audio.autoplay = true;
        audio.playsInline = true;
        audio.srcObject = stream;
        entry.audioEl = audio;
        onPeerAudio?.(remoteId, stream);
      }
    };

    pc.onconnectionstatechange = () => {
      if (['failed', 'closed', 'disconnected'].includes(pc.connectionState)) {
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
      if (entry.audioEl) entry.audioEl.srcObject = null;
    } catch {
      // ignore
    }
    peers.delete(remoteId);
    notifyPeers();
  }

  async function start() {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error('Microphone access is unavailable in this browser.');
    }
    localStream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      video: false,
    });
    startSpeakingMeter(localStream);
    // Announce presence to any active voice peers so they initiate/respond
    sendSignal({ kind: 'voice-hello' });
    return localStream;
  }

  async function handleSignal(payload) {
    const from = payload.clientId;
    if (!from || from === clientId) return;
    if (payload.to && payload.to !== clientId) return;
    if (!localStream) return;

    if (payload.kind === 'voice-hello') {
      const { pc } = ensurePeer(from);
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      sendSignal({ to: from, kind: 'offer', sdp: pc.localDescription });
      return;
    }

    if (payload.kind === 'offer' && payload.sdp) {
      const { pc } = ensurePeer(from);
      await pc.setRemoteDescription(new RTCSessionDescription(payload.sdp));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      sendSignal({ to: from, kind: 'answer', sdp: pc.localDescription });
      return;
    }

    if (payload.kind === 'answer' && payload.sdp) {
      const entry = peers.get(from);
      if (entry) {
        await entry.pc.setRemoteDescription(new RTCSessionDescription(payload.sdp));
      }
      return;
    }

    if (payload.kind === 'ice' && payload.candidate) {
      const entry = peers.get(from);
      if (entry) {
        await entry.pc.addIceCandidate(new RTCIceCandidate(payload.candidate)).catch(() => {});
      }
      return;
    }

    if (payload.kind === 'voice-bye') {
      closePeer(from);
    }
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
