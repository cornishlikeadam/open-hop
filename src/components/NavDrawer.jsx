import React from 'react';
import { BookOpen, FolderOpen, Mic, Moon, Shuffle, Sun, Wand2, X } from 'lucide-react';
import NativeDialog from './NativeDialog';

/**
 * Mobile navigation (≤ 780px): everything the desktop header holds, in a native
 * modal drawer opened from the header's Menu button.
 */
export default function NavDrawer({
  tabs,
  activeTab,
  onSelectTab,
  onClose,
  onTryStudyRoom,
  onOpenStudio,
  user,
  onOpenProfile,
  voiceOn,
  onToggleVoice,
  strangerActive,
  onToggleStranger,
  theme,
  onToggleTheme,
}) {
  const run = (fn) => () => {
    onClose();
    fn?.();
  };
  return (
    <NativeDialog className="nav-drawer" labelledBy="nav-drawer-title" onClose={onClose}>
      <div className="nav-drawer__head">
        <strong id="nav-drawer-title">Menu</strong>
        <button type="button" className="pad-icon-close" aria-label="Close menu" autoFocus onClick={onClose}>
          <X size={18} />
        </button>
      </div>
      <nav aria-label="Open Hop sections">
        <ul className="nav-drawer__list">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <li key={tab.id}>
                <button
                  type="button"
                  className="nav-drawer__item"
                  aria-current={activeTab === tab.id ? 'page' : undefined}
                  onClick={run(() => onSelectTab(tab.id))}
                >
                  <Icon size={18} aria-hidden="true" /> {tab.label}
                </button>
              </li>
            );
          })}
        </ul>
      </nav>
      <div>
        <p className="nav-drawer__section">Together</p>
        <ul className="nav-drawer__list">
          <li>
            <button type="button" className="nav-drawer__item" aria-pressed={voiceOn} onClick={run(onToggleVoice)}>
              <Mic size={18} aria-hidden="true" /> {voiceOn ? 'Leave voice' : 'Join voice'}
            </button>
          </li>
          <li>
            <button type="button" className="nav-drawer__item" aria-pressed={strangerActive} onClick={run(onToggleStranger)}>
              <Shuffle size={18} aria-hidden="true" /> {strangerActive ? 'Leave Stranger 3+3' : 'Stranger 3+3'}
            </button>
          </li>
        </ul>
      </div>
      <div>
        <p className="nav-drawer__section">Tools</p>
        <ul className="nav-drawer__list">
          <li>
            <button type="button" className="nav-drawer__item" onClick={run(onOpenStudio)}>
              <Wand2 size={18} aria-hidden="true" /> Studio
            </button>
          </li>
        </ul>
      </div>
      <ul className="nav-drawer__list">
        <li>
          <button type="button" className="nav-drawer__item" onClick={run(onTryStudyRoom)}>
            <BookOpen size={18} aria-hidden="true" /> Try a Study Room
          </button>
        </li>
        <li>
          <button type="button" className="nav-drawer__item" onClick={run(onOpenProfile)}>
            <FolderOpen size={18} aria-hidden="true" /> {user ? `@${user.handle}` : 'Claim your @handle'}
          </button>
        </li>
        <li>
          <button type="button" className="nav-drawer__item" onClick={run(onToggleTheme)}>
            {theme === 'light' ? <Moon size={18} aria-hidden="true" /> : <Sun size={18} aria-hidden="true" />}
            {theme === 'light' ? 'Dark theme' : 'Light theme'}
          </button>
        </li>
      </ul>
    </NativeDialog>
  );
}
