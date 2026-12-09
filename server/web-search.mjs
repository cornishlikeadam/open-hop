// Mixed media search for search panes.
// Keys, in order: BRAVE_SEARCH_API_KEY (web + video), YOUTUBE_API_KEY (video).
// With no key it still mixes YouTube's results page, Wikipedia, Apple, Open Library,
// Hacker News, Google News RSS, DuckDuckGo, Openverse photos, and shop doors.
// A key makes web search denser. Mix walks kinds so one source cannot own the list.

import fs from 'node:fs';
import path from 'node:path';

const UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const WIKI_UA = 'OpenHop/1.0 (search pane; https://open-hop-ten.vercel.app)';

export function wantsVideo(query) {
  return /\b(video|videos|watch|youtube|clip|clips|tutorial|trailer|vlog)\b/i.test(String(query || ''));
}

export function wantsShop(query) {
  return /\b(shop|buy|price|prices|deal|deals|store|shopping|etsy|ebay)\b/i.test(String(query || ''));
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
    kind: kind === 'video' || /youtube\.com|youtu\.be/.test(r.url) ? 'video' : 'article',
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

function unescapeJsonText(s) {
  try {
    return JSON.parse(`"${s}"`);
  } catch {
    return s;
  }
}

async function youtubePageSearch(q, fetchImpl, limit = 12) {
  const res = await fetchImpl(`https://www.youtube.com/results?search_query=${encodeURIComponent(q)}&hl=en`, {
    headers: { 'User-Agent': UA, 'Accept-Language': 'en-US,en;q=0.9' },
    signal: AbortSignal.timeout(8000),
  });
  const html = await res.text();
  const out = [];
  const seen = new Set();
  const re = /"videoRenderer":\{"videoId":"([\w-]{11})"/g;
  let m;
  while ((m = re.exec(html)) && out.length < limit) {
    if (seen.has(m[1])) continue;
    seen.add(m[1]);
    const slice = html.slice(m.index, m.index + 8000);
    const titleM = slice.match(/"title":\{"runs":\[\{"text":"((?:[^"\\]|\\.)*)"/);
    if (!titleM) continue;
    const ownerM = slice.match(/"(?:ownerText|longBylineText|shortBylineText)":\{"runs":\[\{"text":"((?:[^"\\]|\\.)*)"/);
    out.push({
      title: decode(unescapeJsonText(titleM[1])),
      url: `https://www.youtube.com/watch?v=${m[1]}`,
      site: decode(unescapeJsonText(ownerM?.[1] || 'YouTube')),
      snippet: 'Video',
      thumbnail: `https://i.ytimg.com/vi/${m[1]}/mqdefault.jpg`,
      kind: 'video',
    });
  }
  return out;
}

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
    out.push({ title: decode(a[2]), url, site: hostOf(url), snippet: decode(sn?.[1]).slice(0, 240), thumbnail: '', kind: 'article' });
    if (out.length >= 8) break;
  }
  return out;
}

async function wikipediaSearch(q, fetchImpl, limit = 8) {
  const data = await getJson(
    `https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(q)}&gsrlimit=${limit}&prop=pageimages|extracts&exintro=1&explaintext=1&exchars=180&pithumbsize=320&pilicense=any&format=json&origin=*`,
    { 'User-Agent': WIKI_UA },
    fetchImpl
  );
  const pages = Object.values(data.query?.pages || {}).sort((a, b) => (a.index || 0) - (b.index || 0));
  if (pages.length) {
    return pages.map((p) => ({
      title: p.title,
      url: `https://en.wikipedia.org/wiki/${encodeURIComponent(String(p.title || '').replace(/ /g, '_'))}`,
      site: 'en.wikipedia.org',
      snippet: decode(p.extract || p.snippet).slice(0, 240),
      thumbnail: p.thumbnail?.source || '',
      kind: 'article',
    }));
  }
  return (data.query?.search || []).map((r) => ({
    title: r.title,
    url: `https://en.wikipedia.org/wiki/${encodeURIComponent(String(r.title || '').replace(/ /g, '_'))}`,
    site: 'en.wikipedia.org',
    snippet: decode(r.snippet).slice(0, 240),
    thumbnail: '',
    kind: 'article',
  }));
}

async function openverseSearch(q, fetchImpl) {
  const data = await getJson(
    `https://api.openverse.org/v1/images/?q=${encodeURIComponent(q)}&page_size=6&mature=false`,
    { 'User-Agent': WIKI_UA, Accept: 'application/json' },
    fetchImpl
  );
  return (data.results || [])
    .map((r) => {
      const url = r.foreign_landing_url || r.url;
      if (!url) return null;
      return {
        title: decode(r.title) || 'Image',
        url,
        site: hostOf(url) || r.source || 'Openverse',
        snippet: decode(r.creator ? `Photo · ${r.creator}` : 'Creative Commons image'),
        thumbnail: r.thumbnail || r.url || '',
        kind: 'image',
      };
    })
    .filter(Boolean);
}

async function itunesSearch(q, fetchImpl) {
  const data = await getJson(
    `https://itunes.apple.com/search?term=${encodeURIComponent(q)}&limit=8&country=US`,
    { 'User-Agent': UA, Accept: 'application/json' },
    fetchImpl
  );
  return (data.results || [])
    .map((r) => {
      const url = r.trackViewUrl || r.collectionViewUrl || r.artistViewUrl;
      if (!url) return null;
      const raw = `${r.kind || ''} ${r.wrapperType || ''}`;
      const kind = /podcast|song|music|track/i.test(raw) ? 'audio' : /ebook|book/i.test(raw) ? 'book' : 'shop';
      return {
        title: decode(r.trackName || r.collectionName || r.trackCensoredName || r.artistName),
        url,
        site: r.artistName || 'Apple',
        snippet: decode(r.primaryGenreName || r.kind || 'Apple'),
        thumbnail: String(r.artworkUrl100 || '').replace('100x100bb', '200x200bb'),
        kind,
      };
    })
    .filter(Boolean);
}

async function openLibrarySearch(q, fetchImpl) {
  const data = await getJson(
    `https://openlibrary.org/search.json?q=${encodeURIComponent(q)}&limit=5`,
    { 'User-Agent': WIKI_UA, Accept: 'application/json' },
    fetchImpl
  );
  return (data.docs || [])
    .filter((d) => d.key)
    .map((d) => ({
      title: decode(d.title),
      url: `https://openlibrary.org${d.key}`,
      site: (d.author_name && d.author_name[0]) || 'Open Library',
      snippet: [d.first_publish_year, d.subject?.[0]].filter(Boolean).join(' · ') || 'Book',
      thumbnail: d.cover_i ? `https://covers.openlibrary.org/b/id/${d.cover_i}-M.jpg` : '',
      kind: 'book',
    }));
}

async function hnSearch(q, fetchImpl) {
  const data = await getJson(
    `https://hn.algolia.com/api/v1/search?query=${encodeURIComponent(q)}&tags=story&hitsPerPage=5`,
    { 'User-Agent': WIKI_UA, Accept: 'application/json' },
    fetchImpl
  );
  return (data.hits || [])
    .filter((h) => h.title)
    .map((h) => ({
      title: decode(h.title),
      url: h.url || `https://news.ycombinator.com/item?id=${h.objectID}`,
      site: h.url ? hostOf(h.url) : 'news.ycombinator.com',
      snippet: `${h.points || 0} points · last month on HN`,
      thumbnail: '',
      kind: 'article',
    }));
}

async function newsSearch(q, fetchImpl) {
  const res = await fetchImpl(
    `https://news.google.com/rss/search?q=${encodeURIComponent(q)}&hl=en-US&gl=US&ceid=US:en`,
    { headers: { 'User-Agent': UA, Accept: 'application/rss+xml, application/xml, text/xml' }, signal: AbortSignal.timeout(8000) }
  );
  if (!res.ok) return [];
  const xml = await res.text();
  const out = [];
  for (const it of xml.split(/<item>/i).slice(1)) {
    const title = decode(
      (it.match(/<title><!\[CDATA\[(.*?)\]\]>/i) || it.match(/<title>([^<]+)/i) || [])[1] || ''
    );
    const link = decode((it.match(/<link>([^<]+)/i) || [])[1] || '');
    if (!title || !/^https?:/.test(link)) continue;
    out.push({
      title,
      url: link,
      site: hostOf(link) || 'news.google.com',
      snippet: 'News from the last days',
      thumbnail: '',
      kind: 'article',
    });
    if (out.length >= 5) break;
  }
  return out;
}

function shopDoors(q) {
  const term = encodeURIComponent(q);
  return [
    {
      title: `Shop “${q}” on eBay`,
      url: `https://www.ebay.com/sch/i.html?_nkw=${term}`,
      site: 'ebay.com',
      snippet: 'Live listings for this search',
      thumbnail: '',
      kind: 'shop',
    },
    {
      title: `Shop “${q}” on Etsy`,
      url: `https://www.etsy.com/search?q=${term}`,
      site: 'etsy.com',
      snippet: 'Handmade and vintage listings',
      thumbnail: '',
      kind: 'shop',
    },
  ];
}

export function interleave(groups, limit = 16) {
  const queues = (groups || []).filter((g) => g && g.length).map((g) => [...g]);
  const out = [];
  const seen = new Set();
  while (out.length < limit && queues.some((q) => q.length)) {
    for (const q of queues) {
      if (!q.length || out.length >= limit) continue;
      const item = q.shift();
      const key = String(item.url || item.title || '').toLowerCase();
      if (!key || seen.has(key)) continue;
      seen.add(key);
      out.push(item);
    }
  }
  return out;
}

/** Round-robin media kinds so Wikipedia cannot own the first row of a mix. */
export const KIND_ORDER = ['video', 'article', 'image', 'shop', 'audio', 'book'];

export function groupsByKind(items) {
  const buckets = Object.fromEntries(KIND_ORDER.map((k) => [k, []]));
  for (const item of items || []) {
    const k = buckets[item.kind] ? item.kind : 'article';
    buckets[k].push(item);
  }
  return KIND_ORDER.map((k) => buckets[k]);
}

async function settle(name, run) {
  try {
    const results = await run();
    return { name, results: Array.isArray(results) ? results.filter((r) => r && r.url && r.title) : [] };
  } catch {
    return { name, results: [] };
  }
}

function resolveKind(query, kind) {
  if (kind === 'video' || kind === 'web' || kind === 'shop' || kind === 'mix') return kind;
  if (wantsVideo(query)) return 'video';
  if (wantsShop(query)) return 'shop';
  return 'mix';
}

const cache = new Map();
const CACHE_MS = 10 * 60 * 1000;

const THIRTY_DAYS = 30 * 24 * 60 * 60 * 1000;

export function popularFilePath(env = process.env) {
  return env.OPENHOP_POPULAR_FILE || path.join(process.cwd(), 'data', 'search-popular.json');
}

export function loadPopular(file) {
  try {
    const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
    const cut = Date.now() - THIRTY_DAYS;
    const queries = {};
    for (const [q, row] of Object.entries(raw.queries || {})) {
      if (row && row.lastAt >= cut && row.count > 0) queries[q] = row;
    }
    return { queries };
  } catch {
    return { queries: {} };
  }
}

export function noteQuery(query, file) {
  const q = String(query || '')
    .trim()
    .toLowerCase()
    .slice(0, 80);
  if (!q || q.length < 2) return loadPopular(file);
  const store = loadPopular(file);
  const prev = store.queries[q] || { count: 0, lastAt: 0 };
  store.queries[q] = { count: prev.count + 1, lastAt: Date.now() };
  try {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(store));
  } catch {
    // data/ may be read-only on some hosts; memory still counted this visit.
  }
  return store;
}

export function topQueries(store, n = 15) {
  return Object.entries(store?.queries || {})
    .sort((a, b) => b[1].count - a[1].count || b[1].lastAt - a[1].lastAt)
    .slice(0, n)
    .map(([q]) => q);
}

const STOP = new Set(['the', 'and', 'for', 'with', 'about', 'best', 'top', 'under', 'over', 'from', 'what', 'how', 'why', 'who', 'are', 'was', 'that', 'this', 'your', 'you', 'blog', 'blogs', 'video', 'videos', 'article', 'articles', 'price', 'prices', 'review', 'reviews', 'cheap', 'good', 'new']);
const stem = (w) => (w.endsWith('ies') ? `${w.slice(0, -3)}y` : w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w);
const words = (text) => String(text || '').toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !STOP.has(w)).map(stem);

/** True when a title shares at least one real word with the search (keeps off-topic Wikipedia pages out). */
export function sharesWord(title, query, share = 0) {
  const want = new Set(words(query));
  if (!want.size) return true;
  const have = new Set(words(title));
  const hits = [...want].filter((w) => have.has(w)).length;
  return hits >= Math.max(1, Math.ceil(want.size * share));
}

/** Search the web. Default is a mix of video, articles, shop, audio, and books. */
export async function searchWeb(query, { kind, env = process.env, fetchImpl = fetch } = {}) {
  const q = String(query || '').trim().slice(0, 200);
  if (!q) throw Object.assign(new Error('Type something to search for.'), { status: 400 });
  const k = resolveKind(q, kind);
  const cacheKey = `${k}:${q.toLowerCase()}`;
  const hit = cache.get(cacheKey);
  if (hit && hit.until > Date.now()) return hit.value;

  const jobs = [];
  if (k === 'video' || k === 'mix') {
    if (env.YOUTUBE_API_KEY) jobs.push(settle('youtube-api', () => youtubeApiSearch(q, env, fetchImpl)));
    if (env.BRAVE_SEARCH_API_KEY) jobs.push(settle('brave-video', () => braveSearch(q, 'video', env, fetchImpl)));
    jobs.push(settle('youtube', () => youtubePageSearch(q, fetchImpl, k === 'video' ? 12 : 4)));
  }
  if (k === 'web' || k === 'mix') {
    if (env.BRAVE_SEARCH_API_KEY) jobs.push(settle('brave', () => braveSearch(q, 'web', env, fetchImpl)));
    jobs.push(settle('duckduckgo', () => duckSearch(q, fetchImpl)));
    jobs.push(settle('wikipedia', async () => (await wikipediaSearch(q, fetchImpl, k === 'web' ? 10 : 4)).filter((r) => sharesWord(r.title, q))));
    jobs.push(settle('news', () => newsSearch(q, fetchImpl)));
    jobs.push(settle('hn', () => hnSearch(q, fetchImpl)));
  }
  if (k === 'shop' || k === 'mix') {
    jobs.push(settle('itunes', async () => (await itunesSearch(q, fetchImpl)).filter((r) => sharesWord(r.title, q, 0.5))));
    jobs.push(settle('openlibrary', async () => (await openLibrarySearch(q, fetchImpl)).filter((r) => sharesWord(r.title, q, 0.5))));
    jobs.push(settle('shop', () => Promise.resolve(shopDoors(q))));
  }
  if (k === 'mix') {
    jobs.push(settle('openverse', () => openverseSearch(q, fetchImpl)));
  }

  const settled = await Promise.all(jobs);
  const groups = settled.map((s) => s.results);
  const sources = settled.filter((s) => s.results.length).map((s) => s.name);
  const flat = settled.flatMap((s) => s.results);
  const results = interleave(k === 'mix' ? groupsByKind(flat) : groups, k === 'video' ? 12 : 18);
  const provider = sources.length > 1 ? `mix:${sources.join(',')}` : sources[0] || 'mix';
  const value = { query: q, kind: k, provider, sources, results };
  cache.set(cacheKey, { value, until: Date.now() + CACHE_MS });
  if (cache.size > 300) cache.delete(cache.keys().next().value);
  return value;
}
