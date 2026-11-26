import React, { useEffect, useState } from 'react';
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
} from 'lucide-react';
import { fetchProfile } from '../lib/api';
import { fetchSupabaseProfile, upsertSupabaseProfile, isSupabaseLive } from '../lib/supabase';

const AVATAR_SWATCHES = ['#d93829', '#2563eb', '#16a34a', '#d97706', '#7c3aed'];

export default function ProfileModal({
  mode, // null | 'onboarding' | 'view'
  viewHandle = null,
  user = null,
  byok = null,
  onSaveByok,
  onSignIn,
  onSignOut,
  onOpenTab,
  onClose,
}) {
  // Onboarding / Edit fields
  const [handle, setHandle] = useState(user?.handle || '');
  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [role, setRole] = useState(user?.role || 'Builder');
  const [bio, setBio] = useState(user?.bio || '');
  const [vibe, setVibe] = useState(user?.vibe || 'Browsing + shipping live');
  const [color, setColor] = useState(user?.color || '#d93829');
  const [lampBunnyPaired, setLampBunnyPaired] = useState(Boolean(user?.lampBunnyPaired));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  // Optional BYOK free LLM settings
  const [showAiKeys, setShowAiKeys] = useState(false);
  const [llmProvider, setLlmProvider] = useState(byok?.provider || 'groq');
  const [llmKey, setLlmKey] = useState(byok?.apiKey || '');
  const [llmModel, setLlmModel] = useState(byok?.model || '');

  // Profile View state
  const [viewedProfile, setViewedProfile] = useState(null);
  const [loadingProfile, setLoadingProfile] = useState(false);

  useEffect(() => {
    if (mode === 'onboarding') {
      setHandle(user?.handle || '');
      setDisplayName(user?.displayName || '');
      setRole(user?.role || 'Builder');
      setBio(user?.bio || '');
      setVibe(user?.vibe || 'Browsing + shipping live');
      setColor(user?.color || '#d93829');
      setLampBunnyPaired(Boolean(user?.lampBunnyPaired));
      setErr('');
    }
  }, [mode, user]);

  useEffect(() => {
    if (mode !== 'view' || !viewHandle) return;
    let alive = true;
    setLoadingProfile(true);
    setViewedProfile(null);
    (async () => {
      try {
        const [sbProf, apiRes] = await Promise.all([
          fetchSupabaseProfile(viewHandle).catch(() => null),
          fetchProfile(viewHandle).catch(() => null),
        ]);
        if (!alive) return;
        const base = apiRes?.profile || {};
        setViewedProfile({
          ...base,
          ...(sbProf || {}),
          handle: (sbProf?.handle || base.handle || viewHandle).replace(/^@+/, ''),
        });
      } finally {
        if (alive) setLoadingProfile(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [mode, viewHandle]);

  if (!mode) return null;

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
      };
      await onSignIn(payload);
      await upsertSupabaseProfile(payload).catch(() => {});
      if (llmKey.trim() && onSaveByok) {
        onSaveByok({ provider: llmProvider, apiKey: llmKey.trim(), model: llmModel.trim() || undefined });
      }
      onClose();
    } catch (e2) {
      setErr(e2.message || 'Could not save profile.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="dialog-card profile-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="profile-dialog__head">
          <div>
            <span className="brand-eyebrow">
              {mode === 'view' ? 'OPEN HOP PROFILE' : user ? 'EDIT YOUR OPEN HOP PASS' : 'JOIN OPEN HOP'}
            </span>
            <h2 style={{ margin: '0.15rem 0 0', fontSize: '1.18rem' }}>
              {mode === 'view'
                ? `@${String(viewHandle || '').replace(/^@+/, '')}`
                : user
                  ? `@${user.handle}`
                  : 'Create Your Pad Profile'}
            </h2>
          </div>
          <button type="button" className="pad-icon-close" onClick={onClose} aria-label="Close profile dialog">
            <X size={14} />
          </button>
        </div>

        {mode === 'view' ? (
          loadingProfile ? (
            <p className="browser-empty-hint">Loading profile…</p>
          ) : viewedProfile ? (
            <div className="profile-view">
              <div className="profile-view__hero">
                <span className="profile-avatar-lg" style={{ background: viewedProfile.color || '#2563eb' }}>
                  {(viewedProfile.handle || '?').slice(0, 2).toUpperCase()}
                </span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                    <strong style={{ fontSize: '1.05rem' }}>{viewedProfile.displayName || viewedProfile.handle}</strong>
                    <span className="mono-tag">@{viewedProfile.handle}</span>
                    <span className={`mono-tag ${viewedProfile.plan === 'pro' ? 'mono-tag--cobalt' : 'mono-tag--sage'}`}>
                      {viewedProfile.plan === 'pro' ? <Crown size={11} /> : <UserCheck size={11} />}
                      {viewedProfile.plan === 'pro' ? 'PRO' : 'FREE'}
                    </span>
                  </div>
                  <div className="profile-view__role">{viewedProfile.role || 'Builder'}</div>
                </div>
              </div>

              {viewedProfile.vibe && (
                <div className="profile-vibe-pill">
                  <Sparkles size={13} /> <span>{viewedProfile.vibe}</span>
                </div>
              )}

              <p className="profile-view__bio">
                {viewedProfile.bio || 'Hanging out and building live on Open Hop.'}
              </p>

              <div className="profile-view__stats">
                <span className="mono-tag">
                  <MessageSquare size={11} /> {viewedProfile.notesCount ?? 0} NOTES ON THIS PAD
                </span>
                {viewedProfile.lampBunnyPaired && (
                  <span className="mono-tag mono-tag--sage">
                    <Radio size={11} /> LAMP BUNNY MINI PAIRED
                  </span>
                )}
              </div>

              {(viewedProfile.tabs || []).length > 0 && (
                <div className="profile-view__tabs">
                  <span className="brand-eyebrow">ACTIVE ON THESE TABS</span>
                  {viewedProfile.tabs.slice(0, 4).map((t) => (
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

              {user && user.handle === viewedProfile.handle && (
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem', marginTop: '0.25rem' }}>
                  <button type="button" className="btn btn-sm" onClick={() => onSignOut?.()}>
                    <LogOut size={13} /> Sign Out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <p className="browser-empty-hint">Profile not found.</p>
          )
        ) : (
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
                <select
                  id="prof-role"
                  className="field-select"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                >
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
                placeholder="What are you building, watching, or exploring?"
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
              <label className="policy-toggle" style={{ alignSelf: 'flex-end' }}>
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
                  <KeyRound size={13} /> Real Screen-Aware AI Key (Free Groq / Gemini / OpenRouter)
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
                      <option value="gemini">Google Gemini (Free Flash)</option>
                      <option value="openrouter">OpenRouter (Free models)</option>
                      <option value="openai">OpenAI</option>
                      <option value="anthropic">Anthropic</option>
                      <option value="ollama">Local Ollama</option>
                    </select>
                    <input
                      className="field-input field-input--compact"
                      style={{ flex: 1 }}
                      type="password"
                      placeholder="Paste free API key (saved locally in browser)"
                      value={llmKey}
                      onChange={(e) => setLlmKey(e.target.value)}
                    />
                  </div>
                  <input
                    className="field-input field-input--compact"
                    placeholder="Optional model override (leave blank for fast default)"
                    value={llmModel}
                    onChange={(e) => setLlmModel(e.target.value)}
                  />
                </div>
              )}
            </div>

            {err && <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--color-accent-strong)' }}>{err}</p>}

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <span className="mono-tag">
                {isSupabaseLive() ? 'SUPABASE SYNC LIVE' : 'LOCAL + READY FOR SUPABASE'}
              </span>
              <div style={{ display: 'flex', gap: '0.45rem' }}>
                {user && (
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
                )}
                <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
                  {busy ? 'Saving…' : user ? 'Save Profile' : 'Enter Open Hop'}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
