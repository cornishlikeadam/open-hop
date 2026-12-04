import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { searchWeb, interleave, groupsByKind, noteQuery, topQueries, wantsVideo, loadPopular } from '../server/web-search.mjs';
import { popularTopics, getDeskFeed, clearDeskFeedCache, isDeskTopic } from '../server/desk-feed.mjs';

function jsonRes(obj, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => obj,
    text: async () => JSON.stringify(obj),
  };
}

function textRes(text, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => {
      throw new Error('not json');
    },
    text: async () => text,
  };
}

test('a plain query mixes video, articles, shop, and books instead of Wikipedia alone', async () => {
  const fetchImpl = async (url, opts = {}) => {
    const u = String(url);
    if (u.includes('html.duckduckgo.com')) return textRes('', 403);
    if (u.includes('youtube.com/results')) {
      return textRes(
        '"videoRenderer":{"videoId":"dQw4w9WgXcQ","title":{"runs":[{"text":"Never Gonna Give You Up"}]},"ownerText":{"runs":[{"text":"Rick Astley"}]'
      );
    }
    if (u.includes('en.wikipedia.org/w/api.php')) {
      return jsonRes({ query: { search: [{ title: 'Love', snippet: 'An emotion.' }] } });
    }
    if (u.includes('itunes.apple.com')) {
      return jsonRes({
        results: [
          {
            trackName: 'Love Song',
            trackViewUrl: 'https://music.apple.com/us/album/love/1',
            artistName: 'Ada',
            kind: 'song',
            artworkUrl100: 'https://example.com/100x100bb.jpg',
          },
        ],
      });
    }
    if (u.includes('openlibrary.org')) {
      return jsonRes({ docs: [{ title: 'The Art of Love', key: '/works/OL1W', author_name: ['Ovid'], first_publish_year: 2 }] });
    }
    if (u.includes('hn.algolia.com')) {
      return jsonRes({ hits: [{ title: 'Show HN: love as a protocol', url: 'https://example.com/hn-love', objectID: '1', points: 120 }] });
    }
    if (u.includes('news.google.com/rss')) {
      return textRes('<rss><item><title>Love in the headlines</title><link>https://news.example/love</link></item></rss>');
    }
    if (u.includes('api.openverse.org')) {
      return jsonRes({
        results: [
          {
            title: 'Love letter',
            foreign_landing_url: 'https://commons.example/love',
            thumbnail: 'https://example.com/love.jpg',
            creator: 'Ada',
          },
        ],
      });
    }
    return jsonRes({}, 404);
  };

  const out = await searchWeb('love', { kind: 'mix', env: {}, fetchImpl });
  const kinds = new Set(out.results.map((r) => r.kind));
  assert.equal(out.kind, 'mix');
  assert.ok(kinds.has('video'), 'videos belong in a mixed search');
  assert.ok(kinds.has('article'), 'articles belong in a mixed search');
  assert.ok(kinds.has('image'), 'photos belong in a mixed search');
  assert.ok(kinds.has('shop') || kinds.has('audio') || kinds.has('book'), 'shop, audio, or books belong in a mixed search');
  assert.ok(out.sources.includes('youtube'));
  assert.ok(out.sources.includes('wikipedia'));
  assert.ok(out.sources.includes('openverse'));
  assert.ok(out.provider.startsWith('mix:'));
  assert.notEqual(out.sources.join(','), 'wikipedia');
  const firstKinds = out.results.slice(0, 5).map((r) => r.kind);
  assert.ok(new Set(firstKinds).size >= 4, 'the first row of a mix should walk kinds, not dump Wikipedia');
});

test('interleave walks groups so one source cannot fill the whole list', () => {
  const mixed = interleave(
    [
      [{ url: 'a', title: 'A' }, { url: 'a2', title: 'A2' }],
      [{ url: 'b', title: 'B' }],
    ],
    3
  );
  assert.deepEqual(
    mixed.map((r) => r.url),
    ['a', 'b', 'a2']
  );
});

test('groupsByKind walks video then article then shop', () => {
  const grouped = groupsByKind([
    { kind: 'article', url: 'w', title: 'Wiki' },
    { kind: 'article', url: 'w2', title: 'Wiki 2' },
    { kind: 'video', url: 'v', title: 'Clip' },
    { kind: 'shop', url: 's', title: 'Shop' },
  ]);
  assert.deepEqual(
    interleave(grouped, 4).map((r) => r.kind),
    ['video', 'article', 'shop', 'article']
  );
});

test('site searches from the last 30 days rank above the month fallback', () => {
  const file = path.join(os.tmpdir(), `hop-pop-${Date.now()}.json`);
  noteQuery('dirt bikes', file);
  noteQuery('dirt bikes', file);
  noteQuery('bitcoin', file);
  const top = topQueries(loadPopular(file), 15);
  assert.equal(top[0], 'dirt bikes');
  fs.unlinkSync(file);
});

test('with no local keywords the desk uses this month’s Wikipedia top plus HN', async () => {
  const fetchImpl = async (url) => {
    const u = String(url);
    if (u.includes('pageviews/top')) {
      return jsonRes({
        items: [{ articles: [{ article: 'Main_Page' }, { article: 'Love' }, { article: 'Climate_change' }] }],
      });
    }
    if (u.includes('tags=front_page')) {
      return jsonRes({ hits: [{ title: 'A new chip' }] });
    }
    return jsonRes({}, 404);
  };
  const file = path.join(os.tmpdir(), `hop-pop-empty-${Date.now()}.json`);
  const { topics, source } = await popularTopics({ env: { OPENHOP_POPULAR_FILE: file }, fetchImpl, file });
  assert.equal(source, 'month');
  assert.ok(topics.includes('Love'));
  assert.ok(topics.includes('A new chip'));
  assert.ok(!topics.includes('Main_Page'));
});

test('desk topics skip Wikipedia namespace pages and dotted junk', async () => {
  assert.equal(isDeskTopic('Love'), true);
  assert.equal(isDeskTopic('Jensen Huang'), true);
  assert.equal(isDeskTopic('Special:Search'), false);
  assert.equal(isDeskTopic('Wikipedia:Featured pictures'), false);
  assert.equal(isDeskTopic('.xxx'), false);
  assert.equal(isDeskTopic('Main_Page'), false);
  const fetchImpl = async (url) => {
    const u = String(url);
    if (u.includes('pageviews/top')) {
      return jsonRes({
        items: [{
          articles: [
            { article: 'Special:Search' },
            { article: 'Wikipedia:Featured_pictures' },
            { article: '.xxx' },
            { article: 'Jensen_Huang' },
            { article: 'Love' },
          ],
        }],
      });
    }
    if (u.includes('tags=front_page')) return jsonRes({ hits: [] });
    return jsonRes({}, 404);
  };
  const file = path.join(os.tmpdir(), `hop-pop-skip-${Date.now()}.json`);
  const { topics } = await popularTopics({ env: { OPENHOP_POPULAR_FILE: file }, fetchImpl, file });
  assert.ok(topics.includes('Love'));
  assert.ok(topics.includes('Jensen Huang'));
  assert.ok(!topics.includes('Special:Search'));
  assert.ok(!topics.includes('Wikipedia:Featured pictures'));
  assert.ok(!topics.includes('.xxx'));
});

test('desk falls back to last month when this month’s pageviews are empty', async () => {
  let pageviewCalls = 0;
  const fetchImpl = async (url) => {
    const u = String(url);
    if (u.includes('pageviews/top')) {
      pageviewCalls += 1;
      if (pageviewCalls === 1) return jsonRes({}, 404);
      return jsonRes({ items: [{ articles: [{ article: 'ChatGPT' }] }] });
    }
    if (u.includes('tags=front_page')) return jsonRes({ hits: [] });
    return jsonRes({}, 404);
  };
  const file = path.join(os.tmpdir(), `hop-pop-prev-${Date.now()}.json`);
  const { topics } = await popularTopics({ env: { OPENHOP_POPULAR_FILE: file }, fetchImpl, file });
  assert.equal(pageviewCalls, 2);
  assert.ok(topics.includes('ChatGPT'));
});

test('desk feed turns those topics into mixed cards', async () => {
  clearDeskFeedCache();
  const fetchImpl = async (url) => {
    const u = String(url);
    if (u.includes('pageviews/top')) {
      return jsonRes({ items: [{ articles: [{ article: 'Love' }] }] });
    }
    if (u.includes('tags=front_page')) return jsonRes({ hits: [] });
    if (u.includes('en.wikipedia.org/w/api.php')) {
      return jsonRes({ query: { search: [{ title: 'Love', snippet: 'An emotion.' }] } });
    }
    if (u.includes('youtube.com/results')) return textRes('');
    if (u.includes('itunes.apple.com')) return jsonRes({ results: [] });
    if (u.includes('openlibrary.org')) return jsonRes({ docs: [] });
    if (u.includes('hn.algolia.com')) return jsonRes({ hits: [] });
    if (u.includes('news.google.com')) return textRes('');
    if (u.includes('html.duckduckgo.com')) return textRes('', 403);
    return jsonRes({}, 404);
  };
  const feed = await getDeskFeed({ env: {}, fetchImpl, force: true });
  assert.ok(feed.topics.length);
  assert.ok(feed.results.some((r) => r.kind === 'article'));
});

test('videos about still selects the video lane', () => {
  assert.equal(wantsVideo('videos about dirt bikes'), true);
  assert.equal(wantsVideo('love'), false);
});

test('youtube html still finds videos when the thumbnail block is long', async () => {
  const blob = 'x'.repeat(2500);
  const html = `"videoRenderer":{"videoId":"dQw4w9WgXcQ","thumbnail":"${blob}","title":{"runs":[{"text":"Never Gonna Give You Up"}]},"longBylineText":{"runs":[{"text":"Rick Astley"}]`;
  const fetchImpl = async (url) => {
    const u = String(url);
    if (u.includes('youtube.com/results')) return textRes(html);
    if (u.includes('html.duckduckgo.com')) return textRes('', 403);
    if (u.includes('en.wikipedia.org')) return jsonRes({ query: { search: [] } });
    if (u.includes('itunes.apple.com')) return jsonRes({ results: [] });
    if (u.includes('openlibrary.org')) return jsonRes({ docs: [] });
    if (u.includes('hn.algolia.com')) return jsonRes({ hits: [] });
    if (u.includes('news.google.com')) return textRes('');
    if (u.includes('api.openverse.org')) return jsonRes({ results: [] });
    return jsonRes({}, 404);
  };
  const out = await searchWeb('love', { kind: 'video', env: {}, fetchImpl });
  assert.equal(out.results[0]?.url, 'https://www.youtube.com/watch?v=dQw4w9WgXcQ');
  assert.equal(out.results[0]?.site, 'Rick Astley');
});
