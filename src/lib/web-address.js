export function normalizeWebAddress(raw) {
  const value = String(raw || '').trim();
  const hasProtocol = /^https?:\/\//i.test(value);
  if (!value || /\s/.test(value)) return '';
  if (!hasProtocol && !/^[\w-]+(?:\.[\w-]+)+(?::\d+)?(?:[/?#]|$)/.test(value)) return '';
  try {
    const url = new URL(hasProtocol ? value : `https://${value}`);
    return url.username || url.password ? '' : url.href;
  } catch {
    return '';
  }
}

export function extractYouTubeId(rawUrl) {
  if (!rawUrl) return null;
  try {
    const u = new URL(rawUrl);
    const host = u.hostname.replace(/^www\./, '').toLowerCase();
    if (host === 'youtu.be') {
      const id = u.pathname.replace(/^\/+/, '').split('/')[0];
      return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }
    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'music.youtube.com') {
      const v = u.searchParams.get('v');
      if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;
      const m = u.pathname.match(/^\/(?:embed|shorts|live)\/([a-zA-Z0-9_-]{11})/);
      if (m) return m[1];
    }
  } catch {
    // ignore malformed URL
  }
  return null;
}
