import React, { useState } from 'react';
import { Video, Users, Home, Share2, Phone, PhoneOff, X } from 'lucide-react';
import PaneVideoChat from './PaneVideoChat';
import NativeDialog from './NativeDialog';

/**
 * Bottom-right dock: friends online, incoming invites, Video match, the live
 * call, and which board you are on (home or a shared board).
 */
export default function CallDock({ lobby, user, sharedBoard, sharedBoards = [], onShareBoard, onAcceptInvite, onOpenShared, onGoHome, onSignIn, phoneLayout }) {
  const [open, setOpen] = useState(false);
  const inv = lobby.incoming;
  const live = Boolean(lobby.call);
  const useSheet = phoneLayout && !live;
  const FriendsPanel = useSheet ? NativeDialog : 'div';
  return (
    <div className={`call-dock ${open || live || inv ? 'call-dock--open' : ''}`}>
      {sharedBoard && (
        <div className="call-dock__board">
          <Share2 size={13} /> <strong>{sharedBoard.title}</strong>
          <button type="button" className="btn btn-sm" onClick={onGoHome}><Home size={12} /> Home board</button>
        </div>
      )}
      {inv && (
        <div className="call-dock__invite" role="alert">
          <strong>@{inv.from.handle}</strong> {inv.shared ? <>wants to share a board: <em>{inv.shared.title}</em></> : 'is calling you'}
          <div className="call-dock__row">
            <button type="button" className="btn btn-sm btn-primary" onClick={() => onAcceptInvite(lobby.answerInvite(true))}><Phone size={12} /> Accept</button>
            <button type="button" className="btn btn-sm" onClick={() => lobby.answerInvite(false)}><PhoneOff size={12} /> Decline</button>
          </div>
        </div>
      )}
      {(open || live) && (
        <FriendsPanel className="call-dock__panel" {...(useSheet ? { label: 'Friends online', onClose: () => setOpen(false) } : {})}>
          <div className="call-dock__head">
            <strong><Users size={13} /> Friends online</strong>
            {!live && <button type="button" className="call-dock__x" aria-label="Close" onClick={() => setOpen(false)}><X size={13} /></button>}
          </div>
          {!user ? (
            <button type="button" className="btn btn-sm" onClick={() => {
              if (useSheet) setOpen(false);
              onSignIn();
            }}>Claim your @handle to call friends</button>
          ) : lobby.friendsOnline.length ? (
            <ul className="call-dock__friends">
              {lobby.friendsOnline.map((f) => (
                <li key={f.handle}>
                  <span className="call-dock__dot" style={{ background: f.color }} /> @{f.handle}
                  {f.inCall && <em> in a call</em>}
                  <button type="button" className="btn btn-sm" disabled={Boolean(lobby.outgoing) || live} onClick={() => lobby.inviteFriend(f.handle)}><Phone size={11} /> Call</button>
                  <button type="button" className="btn btn-sm" disabled={Boolean(lobby.outgoing)} onClick={() => onShareBoard(f.handle)}><Share2 size={11} /> Share a board</button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="call-dock__muted">No friends online right now. Add friends from their profiles.</p>
          )}
          {lobby.outgoing && (
            <p className="call-dock__muted">Waiting for @{lobby.outgoing.toHandle}… <button type="button" className="btn btn-sm" onClick={lobby.cancelInvite}>Cancel</button></p>
          )}
          {sharedBoards.length > 0 && (
            <div className="call-dock__boards">
              <strong>Shared boards</strong>
              {sharedBoards.map((b) => (
                <button key={b.key} type="button" className={`btn btn-sm ${sharedBoard?.key === b.key ? 'btn-ink' : ''}`} onClick={() => onOpenShared(b)}>{b.title}</button>
              ))}
            </div>
          )}
          <PaneVideoChat lobby={lobby} signedIn={Boolean(user)} compact />
        </FriendsPanel>
      )}
      <button type="button" className={`call-dock__fab ${live ? 'call-dock__fab--live' : ''}`} onClick={() => setOpen((o) => !o)} aria-expanded={open || live}>
        <Video size={15} /> {live ? 'In call' : lobby.matchOn ? 'Matching' : 'Calls'}
        {lobby.friendsOnline.length > 0 && <span className="call-dock__count">{lobby.friendsOnline.length}</span>}
      </button>
    </div>
  );
}
