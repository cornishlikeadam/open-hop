// Last-30-days desk: popular searches on this Pad, or the month's most-read
// Wikipedia pages plus Hacker News, each turned into mixed media.

import { loadPopular, popularFilePath, searchWeb, topQueries } from './web-search.mjs';

const FALLBACK_TOPICS = [
  'love',
  'world news',
  'science',
  'music',
  'movies',
  'cooking',
  'fitness',
  'space',
  'climate',
  'technology',
  'health',
  'sports',
  'design',
  'history',
  'travel',
];

// Wikipedia's monthly top list is full of namespace pages (Special:Search,
// Wikipedia:Featured pictures). Match those as prefixes, not exact titles.
const SKIP =
  /^(Main_Page|-|Special:|Wikipedia:|Portal:|File:|Template:|Help:|Talk:|Category:|Draft:|Module:|MediaWiki:|User:|TimedText:|Media:)/i;

export function isDeskTopic(title) {
  const t = String(title || '').trim();
  if (!t || t.length < 2 || t.length > 60) return false;
  if (t.startsWith('.')) return false;
  return !SKIP.test(t.replace(/ /g, '_'));
}
const CACHE_MS = 6 * 60 * 60 * 1000;
let cache = null;

async function wikiMonthTop(fetchImpl) {
  const d = new Date();
  d.setUTCDate(1);
  for (let back = 0; back < 2; back++) {
    const y = d.getUTCFullYear();
    const m = String(d.getUTCMonth() + 1).padStart(2, '0');
    try {
      const res = await fetchImpl(
        `https://wikimedia.org/api/rest_v1/metrics/pageviews/top/en.wikipedia/all-access/${y}/${m}/all-days`,
        { headers: { 'User-Agent': 'OpenHop/1.0 (desk feed)', Accept: 'application/json' }, signal: AbortSignal.timeout(8000) }
      );
      if (res.ok) {
        const data = await res.json();
        const articles = (data.items?.[0]?.articles || [])
          .map((a) => String(a.article || '').replace(/_/g, ' '))
          .filter(isDeskTopic)
          .slice(0, 15);
        if (articles.length) return articles;
      }
    } catch {
      // Try the previous month; the current month's all-days rollup is often still empty.
    }
    d.setUTCMonth(d.getUTCMonth() - 1);
  }
  return [];
}

async function hnFront(fetchImpl) {
  const res = await fetchImpl('https://hn.algolia.com/api/v1/search?tags=front_page&hitsPerPage=15', {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) return [];
  const data = await res.json();
  return (data.hits || []).map((h) => h.title).filter(Boolean).slice(0, 8);
}

export async function popularTopics({ env = process.env, fetchImpl = fetch, file } = {}) {
  const store = loadPopular(file || popularFilePath(env));
  const local = topQueries(store, 15);
  if (local.length >= 5) return { topics: local, source: 'pad' };
  let wiki = [];
  let hn = [];
  try {
    wiki = await wikiMonthTop(fetchImpl);
  } catch {
    wiki = [];
  }
  try {
    hn = await hnFront(fetchImpl);
  } catch {
    hn = [];
  }
  const merged = [...local, ...wiki, ...hn, ...FALLBACK_TOPICS];
  const seen = new Set();
  const topics = [];
  for (const t of merged) {
    const key = String(t).toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    topics.push(t);
    if (topics.length >= 15) break;
  }
  return { topics, source: local.length ? 'pad+month' : 'month' };
}

export async function getDeskFeed({ env = process.env, fetchImpl = fetch, file, force = false } = {}) {
  if (!force && cache && cache.until > Date.now()) return cache.value;
  const { topics, source } = await popularTopics({ env, fetchImpl, file });
  const picked = topics.slice(0, 6);
  const batches = await Promise.all(
    picked.map(async (topic) => {
      try {
        const found = await searchWeb(topic, { kind: 'mix', env, fetchImpl });
        return found.results.slice(0, 3).map((r) => ({ ...r, topic }));
      } catch {
        return [];
      }
    })
  );
  const results = [];
  const seen = new Set();
  let i = 0;
  let added = true;
  while (results.length < 18 && added) {
    added = false;
    for (const batch of batches) {
      const row = batch[i];
      if (!row) continue;
      const key = String(row.url || '').toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      results.push(row);
      added = true;
      if (results.length >= 18) break;
    }
    i += 1;
  }
  const value = {
    topics: picked,
    source,
    results,
    generatedAt: Date.now(),
  };
  cache = { value, until: Date.now() + CACHE_MS };
  return value;
}

export function clearDeskFeedCache() {
  cache = null;
}
