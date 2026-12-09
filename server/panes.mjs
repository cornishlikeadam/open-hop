// Split panes: one board can split into up to 15 panes. Each pane is its own
// box on the Pad, linked to its parent, with its own helper role.
import { validateSafePublicUrl } from './computer-runtime.mjs';

export const MAX_PANES_PER_GROUP = 15;

// Every role a pane can take. `url(topic)` gives the page the helper opens first.
export const PANE_ROLES = {
  search: {
    label: 'Search',
    task: (topic) => `Search the web for ${topic} and list the best results.`,
    url: (topic) => `hop://search?q=${encodeURIComponent(topic)}`,
  },
  browser: {
    label: 'Browser',
    task: (topic) => `Browse ${topic} and report what matters.`,
    url: (topic) => `hop://search?q=${encodeURIComponent(topic)}`,
  },
  prices: {
    label: 'Price checker',
    task: (topic) => `Compare prices for ${topic}. Report the three best offers with links.`,
    url: (topic) => `hop://search?q=${encodeURIComponent(`${topic} price`)}`,
  },
  reviews: {
    label: 'Review reader',
    task: (topic) => `Read reviews of ${topic}. Report the top praise and the top complaint.`,
    url: (topic) => `hop://search?q=${encodeURIComponent(`${topic} reviews`)}`,
  },
  video: {
    label: 'Video',
    task: (topic) => `Find and play the best video about ${topic}.`,
    url: (topic) => `hop://search?q=${encodeURIComponent(`${topic} videos`)}`,
  },
  reader: {
    label: 'Reader',
    task: (topic) => `Read about ${topic} and keep a running summary.`,
    url: (topic) => `https://en.wikipedia.org/wiki/Special:Search?search=${encodeURIComponent(topic)}`,
  },
  audio: {
    label: 'Audio',
    task: (topic) => `Play or record audio for ${topic}.`,
    url: () => '',
  },
  doc: {
    label: 'Document',
    task: (topic) => `Draft notes on ${topic} from what the other panes find.`,
    url: () => '',
  },
  code: {
    label: 'Code',
    task: (topic) => `Write and run code for ${topic}.`,
    url: () => '',
  },
  'video-call': {
    label: 'Hop Call',
    task: () => 'Video chat with a friend or a stranger and share panes.',
    url: () => '',
  },
};

export function normalizeRole(role) {
  const key = role === 'facetime' ? 'video-call' : role; // legacy boards used the old name
  return Object.prototype.hasOwnProperty.call(PANE_ROLES, key) ? key : 'browser';
}

// Panes of a group: the root board plus every box split from it.
export function paneGroup(threads, threadId) {
  const byId = new Map((threads || []).map((t) => [t.id, t]));
  let root = byId.get(threadId);
  if (!root) return [];
  while (root.paneOf && byId.has(root.paneOf)) root = byId.get(root.paneOf);
  const kids = (threads || [])
    .filter((t) => t.paneOf === root.id)
    .sort((a, b) => (a.paneIndex || 0) - (b.paneIndex || 0) || (a.createdAt || 0) - (b.createdAt || 0));
  return [root, ...kids];
}

// Where a new pane box sits on the Pad: a fan of arcs around its parent.
export function panePadPosition(parent, index) {
  const ring = index < 6 ? 0 : index < 14 ? 1 : 2;
  const inRing = ring === 0 ? index : ring === 1 ? index - 6 : index - 14;
  const slots = ring === 0 ? 6 : 8;
  const radius = 420 + ring * 330;
  const angle = -Math.PI / 2 + ((inRing + 0.5) / slots) * Math.PI * 2;
  return {
    x: Math.round((parent?.x ?? 400) + Math.cos(angle) * radius),
    y: Math.round((parent?.y ?? 300) + Math.sin(angle) * radius * 0.72),
  };
}

const URL_RE = /\bhttps?:\/\/[^\s<>"')]+|\b(?:[a-z0-9-]+\.)+(?:com|org|net|edu|io|ai|dev|app|co|gov|tv|me|ly|gg)(?:\/[^\s<>"')]*)?/gi;

const ROLE_RULES = [
  { role: 'prices', re: /\b(price|prices|cheap|cheapest|deal|deals|cost|buy|compare|vs\.?|versus)\b/i },
  { role: 'reviews', re: /\b(review|reviews|rating|ratings|worth it|compare|vs\.?|versus)\b/i },
  { role: 'video', re: /\b(watch|video|videos|youtube|tutorial|trailer|clip)\b/i },
  { role: 'reader', re: /\b(read|book|chapter|article|research|learn|explain|history)\b/i },
  { role: 'doc', re: /\b(write|draft|essay|notes|doc|document|summary|summarize|plan)\b/i },
  { role: 'code', re: /\b(code|coding|build|debug|script|program|app)\b/i },
  { role: 'audio', re: /\b(listen|music|song|podcast|audio|record)\b/i },
  { role: 'video-call', re: /\b(call|facetime|video chat|hop call|hang out|hangout|meet|friend|stranger)\b/i },
];

function topicFrom(text) {
  return String(text || '')
    .replace(URL_RE, ' ')
    .replace(/\b(please|can you|could you|i want to|let's|lets|open|split|compare|find|show me|and|the|a|an)\b/gi, ' ')
    .replace(/[?!.,]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80);
}

/**
 * Rule-based split suggestions. Works with no AI key, so it is always real.
 * Returns at most the panes still free in the group.
 */
export function suggestSplit({ text, thread, groupSize = 1 } = {}) {
  const free = Math.max(0, MAX_PANES_PER_GROUP - groupSize);
  if (!free) return { suggestions: [], reason: 'This board already has 15 panes.' };
  const raw = String(text || '').trim();
  const out = [];
  const seenUrls = new Set([thread?.browser?.url, thread?.contextUrl].filter(Boolean));
  for (const m of raw.match(URL_RE) || []) {
    const url = /^https?:/i.test(m) ? m : `https://${m}`;
    if (seenUrls.has(url)) continue;
    seenUrls.add(url);
    out.push({ role: 'browser', title: url.replace(/^https?:\/\//, '').slice(0, 60), url, task: `Open ${url} beside this board.` });
  }
  const topic = topicFrom(raw) || thread?.title || 'this';
  const roles = new Set();
  for (const rule of ROLE_RULES) if (rule.re.test(raw)) roles.add(rule.role);
  for (const role of roles) {
    const def = PANE_ROLES[role];
    out.push({ role, title: `${def.label} · ${topic}`.slice(0, 80), url: def.url(topic), task: def.task(topic) });
  }
  return {
    suggestions: out.slice(0, free),
    reason: out.length
      ? `Split into ${Math.min(out.length, free)} pane${Math.min(out.length, free) === 1 ? '' : 's'} for "${topic}".`
      : '',
  };
}

function headerBlocksFraming(headers) {
  const xfo = String(headers.get('x-frame-options') || '').toLowerCase();
  if (xfo.includes('deny') || xfo.includes('sameorigin')) return `x-frame-options: ${xfo}`;
  const csp = String(headers.get('content-security-policy') || '');
  const fa = csp.match(/frame-ancestors([^;]*)/i);
  if (fa) {
    const v = fa[1].trim();
    if (!/(^|\s)\*(\s|$)|https:(\s|$)/.test(v)) return `frame-ancestors ${v || "'none'"}`;
  }
  return '';
}

function metaContent(html, name) {
  const re = new RegExp(
    `<meta[^>]+(?:property|name)=["']${name}["'][^>]*content=["']([^"']*)["']|<meta[^>]+content=["']([^"']*)["'][^>]*(?:property|name)=["']${name}["']`,
    'i'
  );
  const m = html.match(re);
  return (m && (m[1] || m[2]) || '').trim();
}

/**
 * Can this page load inside a pane? Reads the response headers (X-Frame-Options,
 * CSP frame-ancestors) and the page's title, description and preview image.
 */
export async function checkFrame(rawUrl, { fetchImpl = fetch } = {}) {
  const safeUrl = await validateSafePublicUrl(/^https?:\/\//i.test(String(rawUrl)) ? rawUrl : `https://${rawUrl}`);
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 8000);
  try {
    let finalUrl = safeUrl;
    let res;
    for (let hop = 0; hop <= 5; hop++) {
      res = await fetchImpl(finalUrl, {
        method: 'GET',
        redirect: 'manual',
        signal: ctrl.signal,
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36 OpenHop/1.0',
          Accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.8',
        },
      });
      const location = res.headers.get('location');
      if (![301, 302, 303, 307, 308].includes(res.status) || !location) break;
      await res.body?.cancel();
      if (hop === 5) throw new Error('Too many redirects.');
      finalUrl = await validateSafePublicUrl(new URL(location, finalUrl).href);
    }
    const blocked = headerBlocksFraming(res.headers);
    const type = String(res.headers.get('content-type') || '');
    const html = type.includes('html') ? (await res.text()).slice(0, 200_000) : '';
    const title =
      metaContent(html, 'og:title') ||
      (html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1] || '').trim() ||
      new URL(finalUrl).hostname;
    let image = metaContent(html, 'og:image') || metaContent(html, 'twitter:image');
    if (image) {
      try {
        image = new URL(image, finalUrl).toString();
      } catch {
        image = '';
      }
    }
    return {
      url: safeUrl,
      finalUrl,
      status: res.status,
      embeddable: !blocked && res.status < 400,
      reason: blocked || (res.status >= 400 ? `HTTP ${res.status}` : ''),
      title: title.slice(0, 160),
      description: (metaContent(html, 'og:description') || metaContent(html, 'description')).slice(0, 300),
      image: image.startsWith('https://') ? image : '',
      siteName: metaContent(html, 'og:site_name').slice(0, 80) || new URL(finalUrl).hostname.replace(/^www\./, ''),
    };
  } catch (err) {
    if (err.status) throw err;
    return {
      url: safeUrl,
      finalUrl: safeUrl,
      status: 0,
      embeddable: false,
      reason: err.name === 'AbortError' ? 'timed out' : 'unreachable',
      title: new URL(safeUrl).hostname,
      description: '',
      image: '',
      siteName: new URL(safeUrl).hostname.replace(/^www\./, ''),
    };
  } finally {
    clearTimeout(timer);
  }
}
