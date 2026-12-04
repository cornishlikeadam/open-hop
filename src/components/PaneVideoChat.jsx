import React, { useEffect, useRef } from 'react';

function VideoFeed({ stream, local, label }) {
  const ref = useRef(null);
  useEffect(() => {
    if (ref.current) ref.current.srcObject = stream;
  }, [stream]);
  return (
    <figure className={`call-feed ${local ? 'call-feed--me' : ''}`}>
      <video ref={ref} autoPlay playsInline muted={local} aria-label={label} />
      <figcaption>{label}</figcaption>
    </figure>
  );
}

/**
 * Video chat. Shows the one call held by the lobby (friend call, shared-board
 * call, or a random 1:1 / duo match), so a pane and the call dock never fight
 * over the camera.
 */
export default function PaneVideoChat({ lobby, signedIn, compact = false }) {
  if (!lobby) return <p className="panes-brief">Video chat is loading…</p>;
  const { call, localStream, remoteStreams, joining, videoError, search, matchOn } = lobby;
  const peers = call?.peers || [];
  const status = call
    ? Object.keys(remoteStreams).length
      ? `Live with ${peers.map((p) => `@${p.handle}`).join(', ')}`
      : localStream
        ? 'Waiting for the others to turn on video…'
        : `${call.via === 'match' ? 'Matched' : 'In a call'} with ${peers.map((p) => `@${p.handle}`).join(', ')}. Turn on video to see each other.`
    : search === 'searching'
      ? 'Looking for someone live with Video match on…'
      : 'Call a friend from the dock, or switch Video match on to meet someone new.';

  return (
    <section className={`pane-video ${compact ? 'pane-video--compact' : ''}`}>
      <p role="status" className="pane-video__status">{status}</p>
      {(localStream || peers.length > 0) && (
        <div className={`pane-video__feeds pane-video__feeds--n${Math.min(4, peers.length + 1)}`}>
          {peers.map((p) =>
            remoteStreams[p.clientId] ? (
              <VideoFeed key={p.clientId} stream={remoteStreams[p.clientId]} label={`@${p.handle}`} />
            ) : (
              <figure key={p.clientId} className="call-feed call-feed--empty"><span>@{p.handle}</span><figcaption>camera off</figcaption></figure>
            )
          )}
          {localStream && <VideoFeed stream={localStream} label="You" local />}
        </div>
      )}
      <div className="pane-video__actions">
        {call ? (
          <>
            <button type="button" className="btn btn-sm btn-primary" onClick={localStream ? lobby.leaveVideo : lobby.joinVideo} disabled={joining}>
              {joining ? 'Opening camera…' : localStream ? 'Turn video off' : 'Turn video on'}
            </button>
            {call.via !== 'match' && peers.length === 1 && (
              <button type="button" className="btn btn-sm" onClick={lobby.matchAsDuo} disabled={search === 'searching'}>
                {search === 'searching' ? 'Finding a duo…' : 'Match us with a duo'}
              </button>
            )}
            {call.via === 'match' && <button type="button" className="btn btn-sm" onClick={lobby.nextMatch}>Next</button>}
            <button type="button" className="btn btn-sm btn-warn" onClick={lobby.hangUp}>Hang up</button>
          </>
        ) : (
          <button type="button" className={`btn btn-sm ${matchOn ? 'btn-ink' : 'btn-primary'}`} onClick={lobby.toggleMatch} aria-pressed={matchOn}>
            {matchOn ? 'Video match: on' : 'Turn on Video match'}
          </button>
        )}
      </div>
      {!signedIn && <p className="pane-video__hint">Claim your @handle so friends can call you.</p>}
      {videoError && <p role="alert" className="pane-video__hint">{videoError}</p>}
    </section>
  );
}
