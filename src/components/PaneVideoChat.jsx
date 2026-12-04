import React, { useEffect, useRef, useState } from 'react';
import { createVoiceMesh } from '../lib/voiceRtc';

function VideoFeed({ stream, local, label }) {
  const ref = useRef(null);
  useEffect(() => {
    if (ref.current) ref.current.srcObject = stream;
  }, [stream]);
  return <video ref={ref} autoPlay playsInline muted={local} aria-label={label} />;
}

export default function PaneVideoChat({ clientId, peer, status, onFind, onNext, sendSignal, signalRef }) {
  const [local, setLocal] = useState(null);
  const [remote, setRemote] = useState(null);
  const [error, setError] = useState('');
  const [joining, setJoining] = useState(false);
  const mesh = useRef(null);
  const peerId = peer?.clientId;
  const leave = () => {
    mesh.current?.stop();
    mesh.current = null;
    signalRef.current = null;
    setLocal(null);
    setRemote(null);
    setJoining(false);
  };

  useEffect(() => () => {
    mesh.current?.stop();
    if (mesh.current) signalRef.current = null;
    mesh.current = null;
  }, [peerId, signalRef]);

  useEffect(() => {
    setLocal(null);
    setRemote(null);
    setJoining(false);
    setError('');
  }, [peerId]);

  const join = async () => {
    if (!peerId || mesh.current) return;
    setError('');
    setJoining(true);
    const connection = createVoiceMesh({
      clientId,
      peerId,
      video: true,
      sendSignal: (signal) => sendSignal({ ...signal, to: peerId, scope: 'stranger-video' }),
      onPeerVideo: setRemote,
    });
    mesh.current = connection;
    signalRef.current = connection.handleSignal;
    try {
      const stream = await connection.start();
      if (mesh.current === connection) setLocal(stream);
    } catch (err) {
      if (mesh.current === connection) {
        leave();
        setError(err.message || 'Camera or microphone access failed.');
      }
    } finally {
      if (mesh.current === connection) setJoining(false);
    }
  };

  return (
    <section className="pane-video">
      <strong>{peer ? `Matched with @${peer.handle}` : 'Stranger video chat'}</strong>
      <p role="status">
        {remote ? 'Connected' : local ? 'Waiting for your match to join video…' : peer ? 'Both people choose Join video to connect.' : 'Find a match, then choose whether to turn on your camera.'}
      </p>
      {(local || remote) && <div className="pane-video__feeds">
        {remote && <VideoFeed stream={remote} label="Partner camera" />}
        {local && <VideoFeed stream={local} label="Your camera" local />}
      </div>}
      <div className="pane-video__actions">
        {!peer ? (
          <button type="button" className="btn btn-sm btn-primary" onClick={onFind} disabled={status === 'searching'}>
            {status === 'searching' ? 'Finding a match…' : 'Find a match'}
          </button>
        ) : (
          <>
            <button type="button" className="btn btn-sm btn-primary" onClick={local ? leave : join} disabled={joining}>
              {joining ? 'Opening camera…' : local ? 'End video' : 'Join video'}
            </button>
            <button type="button" className="btn btn-sm" onClick={() => { leave(); onNext(); }}>Next match</button>
          </>
        )}
      </div>
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
