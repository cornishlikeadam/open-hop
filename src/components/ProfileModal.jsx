import React, { useEffect, useMemo, useState } from 'react';
import {
  X,
  UserCheck,
  Sparkles,
  LogOut,
  KeyRound,
  Crown,
  Radio,
  ArrowUpRight,
  MessageSquare,
  Globe,
  Users,
  Lock,
  Plus,
  Trash2,
  FolderOpen,
  Eye,
  Play,
  Terminal,
  FileText,
  UserPlus,
  Check,
  Settings,
  Activity,
  Shield,
} from 'lucide-react';
import {
  fetchProfile,
  createProfileLibrary,
  updateProfileLibrary,
  deleteProfileLibrary,
  toggleProfileFriend,
  updateMyActivity,
} from '../lib/api';
import { fetchSupabaseProfile, upsertSupabaseProfile, isSupabaseLive } from '../lib/supabase';

const AVATAR_SWATCHES = ['#e03c31', '#2563eb', '#16a34a', '#d97706', '#7c3aed'];
const LIBRARY_CATEGORIES = ['Inspo', 'Watchlist', 'Research', 'Stack', 'Study', 'Hardware', 'Errands'];

const VISIBILITY_META = {
  public: { label: 'Public', icon: Globe, tone: 'sage', desc: 'Anyone clicking your @handle can browse' },
  friends: { label: 'Friends Only', icon: Users, tone: 'cobalt', desc: 'Only your friends circle can unlock' },
  private: { label: 'Private', icon: Lock, tone: 'neutral', desc: 'Visible only to you' },
};

const ACTIVITY_VIS_META = {
  public: { label: 'Public', icon: Globe, desc: 'Everyone sees your live desk activity' },
  friends: { label: 'Friends Only', icon: Users, desc: 'Only friends see what tab you are in' },
  hidden: { label: 'Hidden', icon: Lock, desc: 'Live activity indicator is paused' },
};

function inferItemKind(url = '') {
  const lower = String(url).toLowerCase();
  if (/youtube\.com|youtu\.be/.test(lower)) return 'youtube';
  if (lower.startsWith('terminal://') || lower.includes('terminal')) return 'terminal';
  if (lower.startsWith('http://') || lower.startsWith('https://')) return 'web';
  return 'note';
}

function ActivityIcon({ kind, size = 14 }) {
  if (kind === 'watching' || kind === 'youtube') return <Play size={size} />;
  if (kind === 'terminal') return <Terminal size={size} />;
  if (kind === 'voice' || kind === 'stranger') return <Radio size={size} />;
  return <Activity size={size} />;
}

function ItemKindIcon({ kind, size = 13 }) {
  if (kind === 'youtube') return <Play size={size} />;
  if (kind === 'terminal') return <Terminal size={size} />;
  if (kind === 'note') return <FileText size={size} />;
  return <Globe size={size} />;
}

function loadLocalProfileCache(handle) {
  if (!handle) return null;
  try {
    const raw = window.localStorage.getItem(`openhop_prof_v2_${handle.toLowerCase()}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveLocalProfileCache(handle, data) {
  if (!handle || !data) return;
  try {
    window.localStorage.setItem(
      `openhop_prof_v2_${handle.toLowerCase()}`,
      JSON.stringify({
        libraries: data.libraries || [],
        friends: data.friends || [],
        activityVisibility: data.activityVisibility || 'public',
      })
    );
  } catch {
    // ignore storage quota errors
  }
}

export default function ProfileModal({
  mode, // null | 'onboarding' | 'view'
  inline = false,
  viewHandle = null,
  user = null,
  byok = null,
  threads = [],
  roomMembers = [],
  liveActivity = null,
  onSaveByok,
  onSignIn,
  onSignOut,
  onOpenTab,
  onSpawnFromLibrary,
  onSwitchProfile,
  onClose,
}) {
  // Active tab inside the Tabbed Profile Studio
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'libraries' | 'friends' | 'settings'
  const [previewAudience, setPreviewAudience] = useState('owner'); // 'owner' | 'friend' | 'public'
  const [libFilter, setLibFilter] = useState('all'); // 'all' | 'public' | 'friends' | 'private'

  // Onboarding / Edit fields
  const [handle, setHandle] = useState(user?.handle || '');
  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [role, setRole] = useState(user?.role || 'Builder');
  const [bio, setBio] = useState(user?.bio || '');
  const [vibe, setVibe] = useState(user?.vibe || 'Browsing + shipping live');
  const [color, setColor] = useState(user?.color || '#e03c31');
  const [lampBunnyPaired, setLampBunnyPaired] = useState(Boolean(user?.lampBunnyPaired));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [notice, setNotice] = useState('');

  // Optional BYOK free LLM settings
  const [showAiKeys, setShowAiKeys] = useState(false);
  const [llmProvider, setLlmProvider] = useState(byok?.provider || 'groq');
  const [llmKey, setLlmKey] = useState(byok?.apiKey || '');
  const [llmModel, setLlmModel] = useState(byok?.model || '');

  // Loaded profile state
  const [profile, setProfile] = useState(null);
  const [loadingProfile, setLoadingProfile] = useState(false);

  // Create Library form
  const [showNewLib, setShowNewLib] = useState(false);
  const [newLibTitle, setNewLibTitle] = useState('');
  const [newLibDesc, setNewLibDesc] = useState('');
  const [newLibCategory, setNewLibCategory] = useState('Inspo');
  const [newLibVisibility, setNewLibVisibility] = useState('public');

  // Add item into a specific library
  const [addingToLibId, setAddingToLibId] = useState(null);
  const [newItemTitle, setNewItemTitle] = useState('');
  const [newItemUrl, setNewItemUrl] = useState('');
  const [newItemNote, setNewItemNote] = useState('');

  // Add friend input
  const [friendInput, setFriendInput] = useState('');

  const targetHandle = useMemo(() => {
    if (mode === 'view' && viewHandle) return String(viewHandle).replace(/^@+/, '').toLowerCase();
    if (user?.handle) return String(user.handle).replace(/^@+/, '').toLowerCase();
    return 'kendren';
  }, [mode, viewHandle, user]);

  const isGuestOnboarding = false;
  const isOwner = Boolean(user?.handle && targetHandle && user.handle.toLowerCase() === targetHandle);
  const canEdit = isOwner && previewAudience === 'owner';

  // Reset modal state on open / target switch
  useEffect(() => {
    if (!mode) return;
    setErr('');
    setNotice('');
    setShowNewLib(false);
    setAddingToLibId(null);
    setPreviewAudience('owner');
    if (mode === 'onboarding' && !user) {
      setActiveTab('settings');
    } else if (mode === 'libraries') {
      setActiveTab('libraries');
    } else {
      setActiveTab('overview');
    }
  }, [mode, targetHandle, Boolean(user)]);

  // Sync edit form values from current user
  useEffect(() => {
    if (!user) return;
    setHandle(user.handle || '');
    setDisplayName(user.displayName || '');
    setRole(user.role || 'Builder');
    setBio(user.bio || '');
    setVibe(user.vibe || 'Browsing + shipping live');
    setColor(user.color || '#e03c31');
    setLampBunnyPaired(Boolean(user.lampBunnyPaired));
  }, [user]);

  // Fetch target profile (re-fetches when audience preview switches)
  useEffect(() => {
    if (!mode || isGuestOnboarding || !targetHandle) return;
    let alive = true;
    setLoadingProfile(true);
    (async () => {
      try {
        const audienceParam = isOwner && previewAudience !== 'owner' ? previewAudience : null;
        const [sbProf, apiRes] = await Promise.all([
          fetchSupabaseProfile(targetHandle).catch(() => null),
          fetchProfile(targetHandle, audienceParam).catch(() => null),
        ]);
        if (!alive) return;
        const apiProf = apiRes?.profile || {};
        const localCache = isOwner ? loadLocalProfileCache(targetHandle) : null;
        const merged = {
          ...apiProf,
          ...(sbProf
            ? {
                displayName: sbProf.displayName || apiProf.displayName,
                bio: sbProf.bio || apiProf.bio,
                vibe: sbProf.vibe || apiProf.vibe,
                color: sbProf.color || apiProf.color,
              }
            : {}),
          handle: (apiProf.handle || sbProf?.handle || targetHandle).replace(/^@+/, ''),
        };
        // If serverless cold-started and wiped in-memory custom libs for owner, restore local cache
        if (isOwner && previewAudience === 'owner' && localCache?.libraries?.length && (!merged.libraries || merged.libraries.length <= 1)) {
          merged.libraries = localCache.libraries;
          merged.friends = localCache.friends?.length ? localCache.friends : merged.friends;
          merged.activityVisibility = localCache.activityVisibility || merged.activityVisibility;
        }
        setProfile(merged);
      } finally {
        if (alive) setLoadingProfile(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [mode, isGuestOnboarding, targetHandle, isOwner, previewAudience]);

  const displayedActivity = useMemo(() => {
    if (!profile) return null;
    if (isOwner) {
      const vis = profile.activityVisibility || 'public';
      if (previewAudience === 'public' && vis !== 'public') return null;
      if (previewAudience === 'friend' && vis === 'hidden') return null;
      if (vis === 'hidden' && previewAudience !== 'owner') return null;
      return liveActivity || profile.currentActivity || null;
    }
    return profile.currentActivity || null;
  }, [profile, isOwner, previewAudience, liveActivity]);

  const activityIsLocked = useMemo(() => {
    if (!profile) return false;
    if (isOwner && previewAudience === 'public' && profile.activityVisibility === 'friends') return true;
    return Boolean(profile.activityLocked);
  }, [profile, isOwner, previewAudience]);

  const visibleLibraries = useMemo(() => {
    const libs = Array.isArray(profile?.libraries) ? profile.libraries : [];
    if (libFilter === 'all') return libs;
    return libs.filter((l) => (l.visibility || 'public') === libFilter);
  }, [profile, libFilter]);

  if (!mode) return null;

  const lockedLibraries = Array.isArray(profile?.lockedLibraries) ? profile.lockedLibraries : [];

  const handleSubmitProfile = async (e) => {
    e.preventDefault();
    setErr('');
    setBusy(true);
    try {
      const payload = {
        handle: handle.trim().replace(/^@+/, ''),
        displayName: displayName.trim() || handle.trim().replace(/^@+/, ''),
        role,
        bio: bio.trim(),
        vibe: vibe.trim(),
        color,
        lampBunnyPaired,
        activityVisibility: profile?.activityVisibility || 'public',
      };
      await onSignIn(payload);
      await upsertSupabaseProfile(payload).catch(() => {});
      if (llmKey.trim() && onSaveByok) {
        onSaveByok({ provider: llmProvider, apiKey: llmKey.trim(), model: llmModel.trim() || undefined });
      }
      if (isGuestOnboarding) {
        onClose();
      } else {
        setNotice('Profile saved.');
        const refreshed = await fetchProfile(payload.handle).catch(() => null);
        if (refreshed?.profile) setProfile(refreshed.profile);
        setActiveTab('overview');
      }
    } catch (e2) {
      setErr(e2.message || 'Could not save profile.');
    } finally {
      setBusy(false);
    }
  };

  const handleCreateLibrary = async (e) => {
    e.preventDefault();
    if (!newLibTitle.trim()) return;
    setErr('');
    setBusy(true);
    try {
      const res = await createProfileLibrary({
        title: newLibTitle.trim(),
        description: newLibDesc.trim(),
        category: newLibCategory,
        visibility: newLibVisibility,
        items: [],
      });
      if (res?.profile) {
        setProfile((prev) => ({ ...prev, ...res.profile }));
        saveLocalProfileCache(targetHandle, res.profile);
      }
      setNewLibTitle('');
      setNewLibDesc('');
      setShowNewLib(false);
      setNotice(`Created "${newLibTitle.trim()}" (${VISIBILITY_META[newLibVisibility].label}).`);
    } catch (e2) {
      setErr(e2.message || 'Could not create library.');
    } finally {
      setBusy(false);
    }
  };

  const handleChangeLibVisibility = async (libId, visibility) => {
    setErr('');
    try {
      const res = await updateProfileLibrary(libId, { visibility });
      if (res?.profile) {
        setProfile((prev) => ({ ...prev, ...res.profile }));
        saveLocalProfileCache(targetHandle, res.profile);
        setNotice(`Privacy set to ${VISIBILITY_META[visibility].label}.`);
      }
    } catch (e2) {
      setErr(e2.message || 'Could not update library privacy.');
    }
  };

  const handleAddItemToLibrary = async (libId, item) => {
    setErr('');
    try {
      const res = await updateProfileLibrary(libId, { addItem: item });
      if (res?.profile) {
        setProfile((prev) => ({ ...prev, ...res.profile }));
        saveLocalProfileCache(targetHandle, res.profile);
        setNotice(`Saved "${item.title}" into library.`);
      }
      setNewItemTitle('');
      setNewItemUrl('');
      setNewItemNote('');
      setAddingToLibId(null);
    } catch (e2) {
      setErr(e2.message || 'Could not save item.');
    }
  };

  const handleRemoveItemFromLibrary = async (libId, itemId) => {
    setErr('');
    try {
      const res = await updateProfileLibrary(libId, { removeItemId: itemId });
      if (res?.profile) {
        setProfile((prev) => ({ ...prev, ...res.profile }));
        saveLocalProfileCache(targetHandle, res.profile);
      }
    } catch (e2) {
      setErr(e2.message || 'Could not remove item.');
    }
  };

  const handleDeleteLibrary = async (libId) => {
    setErr('');
    try {
      const res = await deleteProfileLibrary(libId);
      if (res?.profile) {
        setProfile((prev) => ({ ...prev, ...res.profile }));
        saveLocalProfileCache(targetHandle, res.profile);
        setNotice('Library deleted.');
      }
    } catch (e2) {
      setErr(e2.message || 'Could not delete library.');
    }
  };

  const handleFriendAction = async (otherHandle, action) => {
    if (!user) {
      setErr('Sign in with a handle first to add friends and unlock Friends-Only libraries.');
      return;
    }
    setErr('');
    setBusy(true);
    try {
      const res = await toggleProfileFriend(otherHandle, action);
      if (isOwner) {
        const refreshed = await fetchProfile(targetHandle).catch(() => null);
        if (refreshed?.profile) {
          setProfile(refreshed.profile);
          saveLocalProfileCache(targetHandle, refreshed.profile);
        }
      } else if (res?.targetProfile) {
        setProfile((prev) => ({ ...prev, ...res.targetProfile }));
      }
      setFriendInput('');
      setNotice(action === 'add' ? `Added @${otherHandle} to your Friends circle.` : `Removed @${otherHandle} from Friends.`);
    } catch (e2) {
      setErr(e2.message || 'Could not update friends.');
    } finally {
      setBusy(false);
    }
  };

  const handleActivityVisibilityChange = async (activityVisibility) => {
    setErr('');
    try {
      const res = await updateMyActivity({ activityVisibility, currentActivity: liveActivity || profile?.currentActivity });
      if (res?.profile) {
        setProfile((prev) => ({ ...prev, ...res.profile }));
        saveLocalProfileCache(targetHandle, res.profile);
        setNotice(`Live activity visibility set to ${ACTIVITY_VIS_META[activityVisibility].label}.`);
      }
    } catch (e2) {
      setErr(e2.message || 'Could not update activity visibility.');
    }
  };

  const handleCopyFromPadTab = (libId, t) => {
    const url = t.browser?.url || t.contextUrl || `https://open-hop-ten.vercel.app/#${t.id}`;
    const kind = t.kind === 'terminal' ? 'terminal' : inferItemKind(url);
    handleAddItemToLibrary(libId, {
      kind,
      title: t.title || t.computerId || 'Pad Tab',
      url,
      note: `${t.computerId || 'Tab'} · saved from live pad`,
    });
  };

  return (
    <div
      className={inline ? 'profile-inline-page' : 'modal-backdrop'}
      role={inline ? 'region' : 'dialog'}
      aria-modal={inline ? undefined : 'true'}
      aria-label={inline ? 'Open Hop Profiles and Curated Libraries' : undefined}
      onClick={inline ? undefined : onClose}
    >
      <div
        className={`dialog-card profile-dialog profile-studio ${inline ? 'profile-studio--inline' : ''}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Chrome */}
        <div className="profile-dialog__head">
          <div>
            <span className="brand-eyebrow">
              {isGuestOnboarding ? 'JOIN OPEN HOP' : isOwner ? 'TABBED PROFILE STUDIO' : 'OPEN HOP MEMBER PROFILES & LIBRARIES'}
            </span>
            <h2 style={{ margin: '0.15rem 0 0', fontSize: '1.16rem' }}>
              {isGuestOnboarding ? 'Create Your Pad Profile' : `@${targetHandle || ''}`}
            </h2>
          </div>
          {!inline && (
            <button type="button" className="pad-icon-close" onClick={onClose} aria-label="Close profile dialog">
              <X size={14} />
            </button>
          )}
        </div>

        {/* GUEST ONBOARDING FORM */}
        {isGuestOnboarding ? (
          <form className="profile-form" onSubmit={handleSubmitProfile}>
            <div className="profile-form__row">
              <div style={{ flex: 1 }}>
                <label className="field-label" htmlFor="prof-handle">Handle (@username)</label>
                <input
                  id="prof-handle"
                  className="field-input"
                  placeholder="kendren"
                  value={handle}
                  onChange={(e) => setHandle(e.target.value)}
                  autoFocus
                  required
                />
              </div>
              <div style={{ flex: 1 }}>
                <label className="field-label" htmlFor="prof-name">Display Name</label>
                <input
                  id="prof-name"
                  className="field-input"
                  placeholder="Kendren"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                />
              </div>
            </div>

            <div className="profile-form__row">
              <div style={{ flex: 1 }}>
                <label className="field-label" htmlFor="prof-role">Role</label>
                <select id="prof-role" className="field-select" value={role} onChange={(e) => setRole(e.target.value)}>
                  <option value="Founder">Founder</option>
                  <option value="Designer">Designer</option>
                  <option value="Builder">Builder</option>
                  <option value="Researcher">Researcher</option>
                  <option value="Student">Student</option>
                  <option value="Guest">Guest</option>
                </select>
              </div>
              <div style={{ flex: 1 }}>
                <label className="field-label" htmlFor="prof-vibe">Current Vibe</label>
                <input
                  id="prof-vibe"
                  className="field-input"
                  placeholder="Watching YouTube + coding"
                  value={vibe}
                  onChange={(e) => setVibe(e.target.value)}
                />
              </div>
            </div>

            <div>
              <label className="field-label" htmlFor="prof-bio">Short Bio (shown when people click your @handle)</label>
              <textarea
                id="prof-bio"
                className="field-textarea"
                style={{ minHeight: '60px' }}
                placeholder="What are you building, watching, or curating?"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
              />
            </div>

            <div className="profile-form__extras">
              <div>
                <span className="field-label">Arcade Clay Badge Color</span>
                <div style={{ display: 'flex', gap: '0.4rem' }}>
                  {AVATAR_SWATCHES.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      aria-label={`Badge color ${hex}`}
                      onClick={() => setColor(hex)}
                      style={{
                        width: 26,
                        height: 26,
                        borderRadius: '50%',
                        background: hex,
                        border: color === hex ? '3px solid var(--color-ink)' : '1.5px solid var(--color-line-med)',
                        cursor: 'pointer',
                      }}
                    />
                  ))}
                </div>
              </div>
              <label className="policy-toggle">
                <input
                  type="checkbox"
                  checked={lampBunnyPaired}
                  onChange={(e) => setLampBunnyPaired(e.target.checked)}
                />
                <span>Lamp Bunny Mini owner</span>
              </label>
            </div>

            {err && <p className="profile-err">{err}</p>}

            <div className="profile-form__foot">
              <span className="mono-tag">{isSupabaseLive() ? 'SUPABASE SYNC LIVE' : 'LOCAL + READY FOR SUPABASE'}</span>
              <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
                {busy ? 'Creating…' : 'Enter Open Hop'}
              </button>
            </div>
          </form>
        ) : loadingProfile && !profile ? (
          <p className="browser-empty-hint">Loading tabbed profile…</p>
        ) : profile ? (
          <div className="profile-studio__body">
            {/* Persistent Hero Header + Live Activity Banner */}
            <div className="profile-view__hero">
              <div className={`profile-avatar-wrap ${displayedActivity ? 'profile-avatar-wrap--live' : ''}`}>
                <span className="profile-avatar-lg" style={{ background: profile.color || '#2563eb' }}>
                  {(profile.handle || '?').slice(0, 2).toUpperCase()}
                </span>
                {displayedActivity && <span className="profile-live-dot" title="Active now on Open Hop" />}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                  <strong style={{ fontSize: '1.08rem' }}>{profile.displayName || profile.handle}</strong>
                  <span className="mono-tag">@{profile.handle}</span>
                  <span className={`mono-tag ${profile.plan === 'pro' ? 'mono-tag--cobalt' : 'mono-tag--sage'}`}>
                    {profile.plan === 'pro' ? <Crown size={11} /> : <UserCheck size={11} />}
                    {profile.plan === 'pro' ? 'PRO' : 'FREE'}
                  </span>
                  {profile.isSample && !isOwner ? (
                    <span className="mono-tag status-badge status-badge--sample" title="Pre-seeded demo profile">
                      SAMPLE
                    </span>
                  ) : (
                    <span className="mono-tag status-badge status-badge--live" title="Real room or session participant">
                      LIVE
                    </span>
                  )}
                  {!isOwner && profile.relationship === 'friend' && (
                    <span className="mono-tag mono-tag--cobalt">
                      <Users size={11} /> FRIEND
                    </span>
                  )}
                </div>
                <div className="profile-view__role">{profile.role || 'Builder'}</div>
              </div>
              {!isOwner && (
                <button
                  type="button"
                  className={`btn btn-sm ${profile.relationship === 'friend' ? 'btn-soft' : 'btn-primary'}`}
                  disabled={busy}
                  onClick={() =>
                    handleFriendAction(profile.handle, profile.relationship === 'friend' ? 'remove' : 'add')
                  }
                >
                  {profile.relationship === 'friend' ? (
                    <>
                      <Check size={13} /> Friends
                    </>
                  ) : (
                    <>
                      <UserPlus size={13} /> Add Friend
                    </>
                  )}
                </button>
              )}
            </div>

            {/* Dynamic Live Activity Strip */}
            {displayedActivity ? (
              <div className="profile-activity-card">
                <div className="profile-activity-card__icon">
                  <ActivityIcon kind={displayedActivity.kind} size={15} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="profile-activity-card__top">
                    <span className="profile-activity-card__live">LIVE ACTIVITY</span>
                    <span className="mono-tag">
                      {ACTIVITY_VIS_META[profile.activityVisibility || 'public']?.label || 'Public'}
                    </span>
                  </div>
                  <div className="profile-activity-card__label">{displayedActivity.label}</div>
                  {displayedActivity.detail && (
                    <div className="profile-activity-card__detail">{displayedActivity.detail}</div>
                  )}
                </div>
                {displayedActivity.tabId && onOpenTab && (
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => {
                      onOpenTab(displayedActivity.tabId);
                      onClose();
                    }}
                  >
                    Hop <ArrowUpRight size={12} />
                  </button>
                )}
              </div>
            ) : activityIsLocked ? (
              <div className="profile-activity-card profile-activity-card--locked">
                <Lock size={14} />
                <span>
                  <strong>Live Activity is Friends Only.</strong> Add @{profile.handle} as a friend to see what they are watching or building.
                </span>
              </div>
            ) : null}

            {/* Owner Audience Preview Bar — test what Friends vs Public see */}
            {isOwner && (
              <div className="profile-audience-bar">
                <span className="profile-audience-bar__label">
                  <Eye size={13} /> Preview profile as:
                </span>
                <div className="segmented-mini" role="group" aria-label="Preview audience">
                  {[
                    { id: 'owner', label: 'Owner (You)' },
                    { id: 'friend', label: 'Friend' },
                    { id: 'public', label: 'Public' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      className={`segmented-mini__btn ${previewAudience === opt.id ? 'segmented-mini__btn--active' : ''}`}
                      onClick={() => setPreviewAudience(opt.id)}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* 4-Tab Navigation Rail */}
            <div className="profile-tabs" role="tablist" aria-label="Profile sections">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'overview'}
                className={`profile-tab-btn ${activeTab === 'overview' ? 'profile-tab-btn--active' : ''}`}
                onClick={() => setActiveTab('overview')}
              >
                <Sparkles size={13} /> Overview
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'libraries'}
                className={`profile-tab-btn ${activeTab === 'libraries' ? 'profile-tab-btn--active' : ''}`}
                onClick={() => setActiveTab('libraries')}
              >
                <FolderOpen size={13} /> Libraries
                <span className="profile-tab-count">
                  {visibleLibraries.length + lockedLibraries.length}
                </span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'friends'}
                className={`profile-tab-btn ${activeTab === 'friends' ? 'profile-tab-btn--active' : ''}`}
                onClick={() => setActiveTab('friends')}
              >
                <Users size={13} /> Friends & Privacy
                <span className="profile-tab-count">{profile.friendsCount ?? (profile.friends || []).length}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'settings'}
                className={`profile-tab-btn ${activeTab === 'settings' ? 'profile-tab-btn--active' : ''}`}
                onClick={() => setActiveTab('settings')}
              >
                <Settings size={13} /> {isOwner ? 'Edit & Keys' : 'Claim @Handle & Keys'}
              </button>
            </div>

            {/* Real Room Participants Prioritized First; Sample Profiles Explicitly Labeled SAMPLE */}
            <div className="profile-switcher-bar">
              {roomMembers.filter((m) => !m.isSample).length > 0 && (
                <>
                  <span className="profile-audience-bar__label">Room participants (LIVE):</span>
                  {roomMembers
                    .filter((m) => !m.isSample)
                    .map((m) => (
                      <button
                        key={m.handle}
                        type="button"
                        className={`chip ${targetHandle === m.handle.toLowerCase() ? 'chip--active' : ''}`}
                        onClick={() => onSwitchProfile?.(m.handle)}
                      >
                        <span
                          style={{
                            width: 7,
                            height: 7,
                            borderRadius: '50%',
                            background: '#16a34a',
                            display: 'inline-block',
                            marginRight: 5,
                          }}
                        />
                        @{m.handle}
                      </button>
                    ))}
                </>
              )}
              <span className="profile-audience-bar__label">Sample profiles:</span>
              {['kendren', 'maya', 'devon', 'aria'].map((h) => (
                <button
                  key={h}
                  type="button"
                  className={`chip ${targetHandle === h ? 'chip--active' : ''}`}
                  onClick={() => onSwitchProfile?.(h)}
                >
                  @{h} <em style={{ fontSize: '0.64rem', opacity: 0.8, fontStyle: 'normal' }}>SAMPLE</em>
                </button>
              ))}
            </div>

            {notice && <div className="profile-notice">{notice}</div>}
            {err && <p className="profile-err">{err}</p>}

            {/* TAB 1: OVERVIEW */}
            {activeTab === 'overview' && (
              <div className="profile-view">
                {profile.vibe && (
                  <div className="profile-vibe-pill">
                    <Sparkles size={13} /> <span>{profile.vibe}</span>
                  </div>
                )}

                <p className="profile-view__bio">
                  {profile.bio || 'Hanging out and building live on Open Hop.'}
                </p>

                <div className="profile-view__stats">
                  <span className="mono-tag">
                    <FolderOpen size={11} /> {visibleLibraries.length} VISIBLE LIBRARIES
                  </span>
                  {lockedLibraries.length > 0 && (
                    <span className="mono-tag mono-tag--cobalt">
                      <Lock size={11} /> {lockedLibraries.length} FRIENDS-ONLY
                    </span>
                  )}
                  <span className="mono-tag">
                    <MessageSquare size={11} /> {profile.notesCount ?? 0} NOTES
                  </span>
                  {profile.lampBunnyPaired && (
                    <span className="mono-tag mono-tag--sage">
                      <Radio size={11} /> LAMP BUNNY PAIRED
                    </span>
                  )}
                </div>

                {(profile.tabs || []).length > 0 && (
                  <div className="profile-view__tabs">
                    <span className="brand-eyebrow">ACTIVE ON THESE PAD TABS</span>
                    {profile.tabs.slice(0, 4).map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        className="profile-tab-row"
                        onClick={() => {
                          onOpenTab?.(t.id);
                          onClose();
                        }}
                      >
                        <span>
                          <strong>{t.computerId}</strong> · {t.title}
                        </span>
                        <ArrowUpRight size={13} />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: SELECTED CONTENT LIBRARIES */}
            {activeTab === 'libraries' && (
              <div className="profile-libraries">
                <div className="profile-libraries__bar">
                  <div className="profile-filter-pills">
                    {[
                      { id: 'all', label: 'All' },
                      { id: 'public', label: 'Public' },
                      { id: 'friends', label: 'Friends' },
                      ...(canEdit ? [{ id: 'private', label: 'Private' }] : []),
                    ].map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        className={`chip ${libFilter === f.id ? 'chip--active' : ''}`}
                        onClick={() => setLibFilter(f.id)}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                  {canEdit && (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => setShowNewLib((v) => !v)}
                    >
                      <Plus size={13} /> {showNewLib ? 'Cancel' : 'New Library'}
                    </button>
                  )}
                </div>

                {/* New Library Creator */}
                {canEdit && showNewLib && (
                  <form className="profile-lib-create" onSubmit={handleCreateLibrary}>
                    <div className="profile-form__row">
                      <div>
                        <label className="field-label" htmlFor="new-lib-title">Library Name</label>
                        <input
                          id="new-lib-title"
                          className="field-input"
                          placeholder="e.g. 90s Hardware Inspo, Study Queue…"
                          value={newLibTitle}
                          onChange={(e) => setNewLibTitle(e.target.value)}
                          required
                        />
                      </div>
                      <div>
                        <label className="field-label" htmlFor="new-lib-cat">Category</label>
                        <select
                          id="new-lib-cat"
                          className="field-select"
                          value={newLibCategory}
                          onChange={(e) => setNewLibCategory(e.target.value)}
                        >
                          {LIBRARY_CATEGORIES.map((c) => (
                            <option key={c} value={c}>{c}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className="field-label" htmlFor="new-lib-desc">Short Description</label>
                      <input
                        id="new-lib-desc"
                        className="field-input"
                        placeholder="What belongs in this curated shelf?"
                        value={newLibDesc}
                        onChange={(e) => setNewLibDesc(e.target.value)}
                      />
                    </div>
                    <div>
                      <span className="field-label">Privacy Setting</span>
                      <div className="privacy-choice-row">
                        {(['public', 'friends', 'private']).map((vis) => {
                          const meta = VISIBILITY_META[vis];
                          const Icon = meta.icon;
                          return (
                            <button
                              key={vis}
                              type="button"
                              className={`privacy-choice-btn ${newLibVisibility === vis ? 'privacy-choice-btn--active' : ''}`}
                              onClick={() => setNewLibVisibility(vis)}
                            >
                              <Icon size={13} />
                              <span>{meta.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                      <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
                        Create Library
                      </button>
                    </div>
                  </form>
                )}

                {/* Visible Libraries */}
                {visibleLibraries.length === 0 && lockedLibraries.length === 0 && (
                  <p className="browser-empty-hint">
                    No libraries in this view yet. {canEdit ? 'Click "New Library" to curate your first shelf.' : ''}
                  </p>
                )}

                {visibleLibraries.map((lib) => {
                  const visMeta = VISIBILITY_META[lib.visibility || 'public'] || VISIBILITY_META.public;
                  const VisIcon = visMeta.icon;
                  const isAddingHere = addingToLibId === lib.id;
                  return (
                    <div key={lib.id} className="profile-lib-card">
                      <div className="profile-lib-card__head">
                        <div style={{ minWidth: 0 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                            <span className="mono-tag">{lib.category || 'Inspo'}</span>
                            <strong>{lib.title}</strong>
                          </div>
                          {lib.description && <p className="profile-lib-card__desc">{lib.description}</p>}
                        </div>
                        <div className="profile-lib-card__controls">
                          {canEdit ? (
                            <select
                              aria-label={`Privacy for ${lib.title}`}
                              className="field-select field-select--compact"
                              value={lib.visibility || 'public'}
                              onChange={(e) => handleChangeLibVisibility(lib.id, e.target.value)}
                            >
                              <option value="public">🌍 Public</option>
                              <option value="friends">👥 Friends Only</option>
                              <option value="private">🔒 Private</option>
                            </select>
                          ) : (
                            <span className={`mono-tag ${lib.visibility === 'friends' ? 'mono-tag--cobalt' : 'mono-tag--sage'}`}>
                              <VisIcon size={11} /> {visMeta.label}
                            </span>
                          )}
                          {canEdit && (
                            <button
                              type="button"
                              className="pad-icon-close"
                              title="Delete library"
                              onClick={() => handleDeleteLibrary(lib.id)}
                            >
                              <Trash2 size={12} />
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Library Items */}
                      <div className="profile-lib-items">
                        {(lib.items || []).length === 0 ? (
                          <div className="profile-lib-empty">Empty shelf — add an open tab or link below.</div>
                        ) : (
                          (lib.items || []).map((it) => (
                            <div key={it.id} className="profile-lib-item">
                              <span className="profile-lib-item__icon">
                                <ItemKindIcon kind={it.kind} />
                              </span>
                              <div className="profile-lib-item__meta">
                                <strong>{it.title}</strong>
                                {it.note && <span>{it.note}</span>}
                              </div>
                              <div className="profile-lib-item__actions">
                                {onSpawnFromLibrary && (
                                  <button
                                    type="button"
                                    className="btn btn-sm"
                                    title="Open directly onto your Open Hop Pad"
                                    onClick={() => {
                                      onSpawnFromLibrary(it);
                                      onClose();
                                    }}
                                  >
                                    Open <ArrowUpRight size={11} />
                                  </button>
                                )}
                                {canEdit && (
                                  <button
                                    type="button"
                                    className="pad-icon-close"
                                    title="Remove item"
                                    onClick={() => handleRemoveItemFromLibrary(lib.id, it.id)}
                                  >
                                    <X size={11} />
                                  </button>
                                )}
                              </div>
                            </div>
                          ))
                        )}
                      </div>

                      {/* Owner quick-add from Open Pad or custom URL */}
                      {canEdit && (
                        <div className="profile-lib-add">
                          <button
                            type="button"
                            className="profile-ai-toggle"
                            onClick={() => setAddingToLibId(isAddingHere ? null : lib.id)}
                          >
                            <Plus size={12} /> {isAddingHere ? 'Close item picker' : 'Add from my open Pad or URL'}
                          </button>

                          {isAddingHere && (
                            <div className="profile-lib-add__panel">
                              {threads.length > 0 && (
                                <div>
                                  <span className="field-label">1-Click Save From Your Active Pad</span>
                                  <div className="profile-pad-picks">
                                    {threads.slice(0, 6).map((t) => (
                                      <button
                                        key={t.id}
                                        type="button"
                                        className="chip"
                                        onClick={() => handleCopyFromPadTab(lib.id, t)}
                                      >
                                        <Plus size={11} /> {t.title}
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              )}
                              <div className="profile-form__row">
                                <input
                                  className="field-input field-input--compact"
                                  placeholder="Custom item title"
                                  value={newItemTitle}
                                  onChange={(e) => setNewItemTitle(e.target.value)}
                                />
                                <input
                                  className="field-input field-input--compact"
                                  placeholder="https://youtube.com/... or URL"
                                  value={newItemUrl}
                                  onChange={(e) => setNewItemUrl(e.target.value)}
                                />
                              </div>
                              <div style={{ display: 'flex', gap: '0.4rem' }}>
                                <input
                                  className="field-input field-input--compact"
                                  style={{ flex: 1 }}
                                  placeholder="Optional note"
                                  value={newItemNote}
                                  onChange={(e) => setNewItemNote(e.target.value)}
                                />
                                <button
                                  type="button"
                                  className="btn btn-primary btn-sm"
                                  disabled={!newItemTitle.trim()}
                                  onClick={() =>
                                    handleAddItemToLibrary(lib.id, {
                                      kind: inferItemKind(newItemUrl),
                                      title: newItemTitle.trim(),
                                      url: newItemUrl.trim(),
                                      note: newItemNote.trim(),
                                    })
                                  }
                                >
                                  Save Item
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}

                {/* Locked Friends-Only Libraries (when viewed as Public / non-friend) */}
                {lockedLibraries.length > 0 && (libFilter === 'all' || libFilter === 'friends') && (
                  <div className="profile-locked-group">
                    <span className="brand-eyebrow">FRIENDS-ONLY LIBRARIES</span>
                    {lockedLibraries.map((locked) => (
                      <div key={locked.id} className="profile-lib-locked">
                        <div className="profile-lib-locked__info">
                          <Lock size={15} />
                          <div>
                            <strong>{locked.title}</strong>
                            <div className="profile-lib-locked__sub">
                              {locked.category} · {locked.itemCount} curated {locked.itemCount === 1 ? 'item' : 'items'} · Friends Only
                            </div>
                          </div>
                        </div>
                        {!isOwner ? (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            disabled={busy}
                            onClick={() => handleFriendAction(profile.handle, 'add')}
                          >
                            <UserPlus size={12} /> Add Friend to Unlock
                          </button>
                        ) : (
                          <span className="mono-tag">PREVIEW LOCKED</span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: FRIENDS & PRIVACY */}
            {activeTab === 'friends' && (
              <div className="profile-friends-tab">
                {isOwner && (
                  <div className="profile-privacy-box">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      <Shield size={14} />
                      <strong>Dynamic Live Activity Visibility</strong>
                    </div>
                    <p className="profile-lib-card__desc" style={{ margin: '0.2rem 0 0.55rem' }}>
                      Control who sees what tab, YouTube video, terminal, or voice room you are actively in.
                    </p>
                    <div className="privacy-choice-row">
                      {(['public', 'friends', 'hidden']).map((vis) => {
                        const meta = ACTIVITY_VIS_META[vis];
                        const Icon = meta.icon;
                        const active = (profile.activityVisibility || 'public') === vis;
                        return (
                          <button
                            key={vis}
                            type="button"
                            className={`privacy-choice-btn ${active ? 'privacy-choice-btn--active' : ''}`}
                            onClick={() => handleActivityVisibilityChange(vis)}
                          >
                            <Icon size={13} />
                            <span>{meta.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {isOwner && (
                  <form
                    className="profile-friend-add"
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (friendInput.trim()) handleFriendAction(friendInput.trim().replace(/^@+/, ''), 'add');
                    }}
                  >
                    <input
                      className="field-input"
                      placeholder="Add friend by @handle (e.g. aria, maya, devon)"
                      value={friendInput}
                      onChange={(e) => setFriendInput(e.target.value)}
                    />
                    <button type="submit" className="btn btn-primary btn-sm" disabled={busy || !friendInput.trim()}>
                      <UserPlus size={13} /> Add
                    </button>
                  </form>
                )}

                {isOwner && (
                  <div className="profile-pad-picks">
                    {['maya', 'devon', 'aria', 'kendren']
                      .filter((h) => h !== profile.handle && !(profile.friends || []).includes(h))
                      .map((h) => (
                        <button
                          key={h}
                          type="button"
                          className="chip"
                          onClick={() => handleFriendAction(h, 'add')}
                        >
                          <Plus size={11} /> Add @{h}
                        </button>
                      ))}
                  </div>
                )}

                <div className="profile-friends-list">
                  <span className="brand-eyebrow">
                    FRIENDS CIRCLE ({profile.friendsCount ?? (profile.friends || []).length})
                  </span>
                  {(profile.friends || []).length === 0 ? (
                    <p className="browser-empty-hint">
                      {isOwner
                        ? 'Add friends to share Friends-Only libraries and live activity.'
                        : 'Friends list is visible to friends only.'}
                    </p>
                  ) : (
                    (profile.friends || []).map((fh) => (
                      <div key={fh} className="profile-tab-row">
                        <button
                          type="button"
                          className="msg-author-btn"
                          onClick={() => onSwitchProfile?.(fh)}
                        >
                          @{fh} · View tabbed profile →
                        </button>
                        {isOwner && (
                          <button
                            type="button"
                            className="btn btn-sm btn-soft"
                            onClick={() => handleFriendAction(fh, 'remove')}
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* TAB 4: EDIT / CLAIM HANDLE & FREE AI KEYS */}
            {activeTab === 'settings' && (
              <form className="profile-form" onSubmit={handleSubmitProfile}>
                {!user && (
                  <div className="profile-notice">
                    Pick any @handle below to create your own profile, save Public or Friends-Only Libraries, and add friends!
                  </div>
                )}
                <div className="profile-form__row">
                  <div style={{ flex: 1 }}>
                    <label className="field-label" htmlFor="prof-handle-edit">Handle (@username)</label>
                    <input
                      id="prof-handle-edit"
                      className="field-input"
                      placeholder="yourname"
                      value={handle}
                      onChange={(e) => setHandle(e.target.value)}
                      required
                    />
                  </div>
                  <div style={{ flex: 1 }}>
                    <label className="field-label" htmlFor="prof-name-edit">Display Name</label>
                    <input
                      id="prof-name-edit"
                      className="field-input"
                      placeholder="Your Name"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                    />
                  </div>
                </div>

                <div className="profile-form__row">
                  <div style={{ flex: 1 }}>
                    <label className="field-label" htmlFor="prof-role-edit">Role</label>
                    <select id="prof-role-edit" className="field-select" value={role} onChange={(e) => setRole(e.target.value)}>
                      <option value="Founder">Founder</option>
                      <option value="Designer">Designer</option>
                      <option value="Builder">Builder</option>
                      <option value="Researcher">Researcher</option>
                      <option value="Student">Student</option>
                      <option value="Guest">Guest</option>
                    </select>
                  </div>
                  <div style={{ flex: 1 }}>
                    <label className="field-label" htmlFor="prof-vibe-edit">Custom Vibe</label>
                    <input
                      id="prof-vibe-edit"
                      className="field-input"
                      placeholder="Watching YouTube + coding"
                      value={vibe}
                      onChange={(e) => setVibe(e.target.value)}
                    />
                  </div>
                </div>

                <div>
                  <label className="field-label" htmlFor="prof-bio-edit">Short Bio</label>
                  <textarea
                    id="prof-bio-edit"
                    className="field-textarea"
                    style={{ minHeight: '60px' }}
                    placeholder="What are you building, watching, or collecting?"
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                  />
                </div>

                <div className="profile-form__extras">
                  <div>
                    <span className="field-label">Arcade Clay Badge Color</span>
                    <div style={{ display: 'flex', gap: '0.4rem' }}>
                      {AVATAR_SWATCHES.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          aria-label={`Badge color ${hex}`}
                          onClick={() => setColor(hex)}
                          style={{
                            width: 26,
                            height: 26,
                            borderRadius: '50%',
                            background: hex,
                            border: color === hex ? '3px solid var(--color-ink)' : '1.5px solid var(--color-line-med)',
                            cursor: 'pointer',
                          }}
                        />
                      ))}
                    </div>
                  </div>
                  <label className="policy-toggle">
                    <input
                      type="checkbox"
                      checked={lampBunnyPaired}
                      onChange={(e) => setLampBunnyPaired(e.target.checked)}
                    />
                    <span>Lamp Bunny Mini owner</span>
                  </label>
                </div>

                {/* Optional Free BYOK LLM Key section */}
                <div className="profile-ai-box">
                  <button
                    type="button"
                    className="profile-ai-toggle"
                    onClick={() => setShowAiKeys((v) => !v)}
                  >
                    <span>
                      <KeyRound size={13} /> Free AI Key (Groq · xAI Grok · OpenRouter · HuggingFace · Local Ollama)
                    </span>
                    <span className="mono-tag">{byok?.apiKey ? `${byok.provider.toUpperCase()} SET` : 'OPTIONAL'}</span>
                  </button>
                  {showAiKeys && (
                    <div style={{ display: 'grid', gap: '0.45rem', marginTop: '0.5rem' }}>
                      <div className="profile-form__row">
                        <select
                          className="field-select field-select--compact"
                          value={llmProvider}
                          onChange={(e) => setLlmProvider(e.target.value)}
                        >
                          <option value="groq">Groq (Free Llama 3.3)</option>
                          <option value="xai">xAI Grok (Grok-3-Mini)</option>
                          <option value="openrouter">OpenRouter (:free Open Models)</option>
                          <option value="huggingface">HuggingFace (Free Qwen2.5)</option>
                          <option value="gemini">Google Gemini (Free Flash)</option>
                          <option value="ollama">Local Ollama (100% Free Local)</option>
                          <option value="openai">OpenAI</option>
                          <option value="anthropic">Anthropic</option>
                        </select>
                        <input
                          className="field-input field-input--compact"
                          style={{ flex: 1 }}
                          type="password"
                          placeholder="Paste free API key (saved locally)"
                          value={llmKey}
                          onChange={(e) => setLlmKey(e.target.value)}
                        />
                      </div>
                      <input
                        className="field-input field-input--compact"
                        placeholder="Optional model override (blank = fast default)"
                        value={llmModel}
                        onChange={(e) => setLlmModel(e.target.value)}
                      />
                    </div>
                  )}
                </div>

                <div className="profile-form__foot">
                  {user ? (
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => {
                        onSignOut?.();
                        onClose();
                      }}
                    >
                      <LogOut size={13} /> Sign Out
                    </button>
                  ) : (
                    <span className="mono-tag">{isSupabaseLive() ? 'SUPABASE SYNC LIVE' : 'INSTANT LOCAL PROFILE'}</span>
                  )}
                  <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
                    {busy ? 'Saving…' : user ? 'Save Profile' : 'Claim @Handle & Start'}
                  </button>
                </div>
              </form>
            )}
          </div>
        ) : (
          <p className="browser-empty-hint">Profile not found.</p>
        )}
      </div>
    </div>
  );
}
