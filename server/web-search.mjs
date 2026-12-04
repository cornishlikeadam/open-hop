// Web and video search for search panes.
// Keys, in order: BRAVE_SEARCH_API_KEY (web + video), YOUTUBE_API_KEY (video).
// With no key it reads DuckDuckGo's HTML results and YouTube's results page,
// which is free but can be rate limited; a key makes it dependable.

const UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';

export function wantsVideo(query) {
  return /\b(video|videos|watch|youtube|clip|clips|tutorial|trailer|vlog)\b/i.test(String(query || ''));
}

const decode = (s) =>
  String(s || '')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

function hostOf(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

async function getJson(url, headers, fetchImpl) {
  const res = await fetchImpl(url, { headers, signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw Object.assign(new Error(`Search provider answered ${res.status}`), { status: 502 });
  return res.json();
}

async function braveSearch(q, kind, env, fetchImpl) {
  const path = kind === 'video' ? 'videos/search' : 'web/search';
  const data = await getJson(
    `https://api.search.brave.com/res/v1/${path}?q=${encodeURIComponent(q)}&count=12&safesearch=moderate`,
    { Accept: 'application/json', 'X-Subscription-Token': env.BRAVE_SEARCH_API_KEY },
    fetchImpl
  );
  const rows = kind === 'video' ? data.results || [] : data.web?.results || [];
  return rows.map((r) => ({
    title: decode(r.title),
    url: r.url,
    site: hostOf(r.url),
    snippet: decode(r.description).slice(0, 240),
    thumbnail: r.thumbnail?.src || '',
    kind: kind === 'video' || /youtube\.com|youtu\.be/.test(r.url) ? 'video' : 'web',
  }));
}

async function youtubeApiSearch(q, env, fetchImpl) {
  const data = await getJson(
    `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&maxResults=12&safeSearch=moderate&q=${encodeURIComponent(q)}&key=${encodeURIComponent(env.YOUTUBE_API_KEY)}`,
    { Accept: 'application/json' },
    fetchImpl
  );
  return (data.items || [])
    .filter((it) => it.id?.videoId)
    .map((it) => ({
      title: decode(it.snippet.title),
      url: `https://www.youtube.com/watch?v=${it.id.videoId}`,
      site: it.snippet.channelTitle || 'YouTube',
      snippet: decode(it.snippet.description).slice(0, 200),
      thumbnail: it.snippet.thumbnails?.medium?.url || `https://i.ytimg.com/vi/${it.id.videoId}/mqdefault.jpg`,
      kind: 'video',
    }));
}

// No key: the public results page carries the video list as JSON.
async function youtubePageSearch(q, fetchImpl) {
  const res = await fetchImpl(`https://www.youtube.com/results?search_query=${encodeURIComponent(q)}&hl=en`, {
    headers: { 'User-Agent': UA, 'Accept-Language': 'en-US,en;q=0.9' },
    signal: AbortSignal.timeout(8000),
  });
  const html = await res.text();
  const out = [];
  const seen = new Set();
  const re = /"videoRenderer":\{"videoId":"([\w-]{11})"[\s\S]{0,1200}?"title":\{"runs":\[\{"text":"((?:[^"\\]|\\.)*)"\}[\s\S]{0,2500}?"ownerText":\{"runs":\[\{"text":"((?:[^"\\]|\\.)*)"/g;
  let m;
  while ((m = re.exec(html)) && out.length < 12) {
    if (seen.has(m[1])) continue;
    seen.add(m[1]);
    const unescape = (s) => {
      try {
        return JSON.parse(`"${s}"`);
      } catch {
        return s;
      }
    };
    out.push({
      title: decode(unescape(m[2])),
      url: `https://www.youtube.com/watch?v=${m[1]}`,
      site: decode(unescape(m[3])),
      snippet: '',
      thumbnail: `https://i.ytimg.com/vi/${m[1]}/mqdefault.jpg`,
      kind: 'video',
    });
  }
  return out;
}

// No key: DuckDuckGo's HTML endpoint.
async function duckSearch(q, fetchImpl) {
  const res = await fetchImpl('https://html.duckduckgo.com/html/', {
    method: 'POST',
    headers: { 'User-Agent': UA, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `q=${encodeURIComponent(q)}&kl=us-en`,
    signal: AbortSignal.timeout(8000),
  });
  const html = await res.text();
  const out = [];
  const blocks = html.split(/class="result results_links/).slice(1);
  for (const b of blocks) {
    const a = b.match(/class="result__a"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/);
    if (!a) continue;
    let url = a[1].replace(/&amp;/g, '&');
    const uddg = url.match(/[?&]uddg=([^&]+)/);
    if (uddg) url = decodeURIComponent(uddg[1]);
    if (url.startsWith('//')) url = `https:${url}`;
    if (!/^https?:\/\//.test(url) || /duckduckgo\.com\/y\.js/.test(url)) continue;
    const sn = b.match(/class="result__snippet"[^>]*>([\s\S]*?)<\/a>/);
    out.push({ title: decode(a[2]), url, site: hostOf(url), snippet: decode(sn?.[1]).slice(0, 240), thumbnail: '', kind: 'web' });
    if (out.length >= 12) break;
  }
  return out;
}

// Last free fallback: Wikipedia's search API never needs a key.
async function wikipediaSearch(q, fetchImpl) {
  const data = await getJson(
    `https://en.wikipedia.org/w/api.php?action=query&list=search&format=json&srlimit=10&origin=*&srsearch=${encodeURIComponent(q)}`,
    { 'User-Agent': 'OpenHop/1.0 (search pane)' },
    fetchImpl
  );
  return (data.query?.search || []).map((r) => ({
    title: r.title,
    url: `https://en.wikipedia.org/wiki/${encodeURIComponent(r.title.replace(/ /g, '_'))}`,
    site: 'en.wikipedia.org',
    snippet: decode(r.snippet).slice(0, 240),
    thumbnail: '',
    kind: 'web',
  }));
}

const cache = new Map();
const CACHE_MS = 10 * 60 * 1000;

/** Search the web (or videos). Returns { results, provider, kind }. */
export async function searchWeb(query, { kind, env = process.env, fetchImpl = fetch } = {}) {
  const q = String(query || '').trim().slice(0, 200);
  if (!q) throw Object.assign(new Error('Type something to search for.'), { status: 400 });
  const k = kind === 'video' || kind === 'web' ? kind : wantsVideo(q) ? 'video' : 'web';
  const attempts = [];
  if (k === 'video') {
    if (env.YOUTUBE_API_KEY) attempts.push(['youtube-api', () => youtubeApiSearch(q, env, fetchImpl)]);
    if (env.BRAVE_SEARCH_API_KEY) attempts.push(['brave', () => braveSearch(q, 'video', env, fetchImpl)]);
    attempts.push(['youtube-page', () => youtubePageSearch(q, fetchImpl)]);
  } else {
    if (env.BRAVE_SEARCH_API_KEY) attempts.push(['brave', () => braveSearch(q, 'web', env, fetchImpl)]);
    attempts.push(['duckduckgo', () => duckSearch(q, fetchImpl)]);
    attempts.push(['wikipedia', () => wikipediaSearch(q.replace(/\b(blogs?|articles?|about|sites?|websites?)\b/gi, ' ').trim() || q, fetchImpl)]);
  }
  const cacheKey = `${k}:${q.toLowerCase()}`;
  const hit = cache.get(cacheKey);
  if (hit && hit.until > Date.now()) return hit.value;
  let lastError = null;
  for (const [provider, run] of attempts) {
    try {
      const results = await run();
      if (results.length) {
        const value = { query: q, kind: k, provider, results };
        cache.set(cacheKey, { value, until: Date.now() + CACHE_MS });
        if (cache.size > 300) cache.delete(cache.keys().next().value);
        return value;
      }
    } catch (err) {
      lastError = err;
    }
  }
  if (lastError) throw Object.assign(new Error('Search is busy right now. Try again in a moment.'), { status: 502 });
  return { query: q, kind: k, provider: attempts.at(-1)[0], results: [] };
}
