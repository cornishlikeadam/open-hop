import { detectConfiguredProvider } from './env.mjs';

/**
 * Extracts a YouTube 11-char video ID from youtube.com/watch, youtu.be, shorts, or embed URLs.
 */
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

/**
 * Fetches real YouTube oEmbed metadata (title, channel, thumbnail) with zero API key needed.
 */
export async function fetchYouTubeMeta(rawUrl, fetchImpl = fetch) {
  const videoId = extractYouTubeId(rawUrl);
  if (!videoId) return null;
  const watchUrl = `https://www.youtube.com/watch?v=${videoId}`;
  try {
    const res = await fetchImpl(
      `https://www.youtube.com/oembed?url=${encodeURIComponent(watchUrl)}&format=json`,
      { signal: AbortSignal.timeout(5000) }
    );
    if (!res.ok) {
      return {
        videoId,
        watchUrl,
        embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}`,
        title: `YouTube Video (${videoId})`,
        authorName: 'YouTube',
        thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
      };
    }
    const data = await res.json();
    return {
      videoId,
      watchUrl,
      embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}`,
      title: data.title || `YouTube Video (${videoId})`,
      authorName: data.author_name || 'YouTube',
      authorUrl: data.author_url || null,
      thumbnailUrl: data.thumbnail_url || `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
    };
  } catch {
    return {
      videoId,
      watchUrl,
      embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}`,
      title: `YouTube Video (${videoId})`,
      authorName: 'YouTube',
      thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
    };
  }
}

async function callRealLlm({ cfg, systemPrompt, userPrompt, fetchImpl = fetch }) {
  if (cfg.provider === 'anthropic') {
    const res = await fetchImpl('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': cfg.apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: cfg.model,
        max_tokens: 700,
        system: systemPrompt,
        messages: [{ role: 'user', content: userPrompt }],
      }),
      signal: AbortSignal.timeout(18000),
    });
    if (!res.ok) throw new Error(`Anthropic HTTP ${res.status}`);
    const data = await res.json();
    return data.content?.[0]?.text?.trim() || '';
  }

  if (cfg.provider === 'gemini') {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(cfg.model)}:generateContent?key=${encodeURIComponent(cfg.apiKey)}`;
    const res = await fetchImpl(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        generationConfig: { maxOutputTokens: 700, temperature: 0.45 },
      }),
      signal: AbortSignal.timeout(18000),
    });
    if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`);
    const data = await res.json();
    return data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '';
  }

  // OpenAI-compatible path: Groq, OpenRouter, OpenAI, Ollama
  const endpoints = {
    groq: 'https://api.groq.com/openai/v1/chat/completions',
    openrouter: 'https://openrouter.ai/api/v1/chat/completions',
    openai: 'https://api.openai.com/v1/chat/completions',
    ollama: `${String(cfg.baseUrl || 'http://127.0.0.1:11434').replace(/\/$/, '')}/v1/chat/completions`,
  };
  const endpoint = endpoints[cfg.provider] || endpoints.groq;
  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${cfg.apiKey}`,
  };
  if (cfg.provider === 'openrouter') {
    headers['HTTP-Referer'] = 'https://open-hop-ten.vercel.app';
    headers['X-Title'] = 'Open Hop by Robotic Discipline';
  }
  const res = await fetchImpl(endpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model: cfg.model,
      temperature: 0.45,
      max_tokens: 700,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
    }),
    signal: AbortSignal.timeout(18000),
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`${cfg.provider} HTTP ${res.status}${errText ? `: ${errText.slice(0, 120)}` : ''}`);
  }
  const data = await res.json();
  return data.choices?.[0]?.message?.content?.trim() || '';
}

/**
 * Screen-Aware Tab AI: reads the active card's real browser URL, YouTube metadata,
 * DOM refs/extract, workspace files, terminal output, and thread notes, then answers
 * via a real LLM (Groq / Gemini / OpenRouter / OpenAI / Anthropic / Ollama / BYOK).
 */
export async function runScreenAwareTabChat({
  thread,
  question,
  terminalOutput = '',
  byok = null,
  env = process.env,
  fetchImpl = fetch,
}) {
  const cfg = detectConfiguredProvider(env, byok);
  const url = thread?.browser?.url || thread?.contextUrl || '';
  const yt = extractYouTubeId(url) ? await fetchYouTubeMeta(url, fetchImpl) : null;

  const fileList = Object.keys(thread?.files || {});
  const fileSnippets = fileList
    .slice(0, 4)
    .map((f) => `--- ${f} ---\n${String(thread.files[f] || '').slice(0, 600)}`)
    .join('\n\n');

  const refsSummary = (thread?.browser?.refs || [])
    .slice(0, 14)
    .map((r) => `[${r.ref}] (${r.role}) ${r.label}${r.href ? ` -> ${r.href}` : ''}`)
    .join('\n');

  const screenContext = [
    `Tab Title: ${thread?.title || 'Untitled Tab'}`,
    `Computer ID: ${thread?.computerId || 'VM-01'}`,
    `Current URL: ${url || 'none'}`,
    yt ? `YouTube Video: "${yt.title}" by ${yt.authorName} (${yt.watchUrl})` : null,
    thread?.browser?.title ? `Live Page Title: ${thread.browser.title}` : null,
    thread?.browser?.description ? `Page Description: ${thread.browser.description}` : null,
    thread?.browser?.textPreview ? `Live Page Text:\n${thread.browser.textPreview.slice(0, 1400)}` : null,
    refsSummary ? `Interactive DOM Refs:\n${refsSummary}` : null,
    terminalOutput ? `Recent Terminal Output:\n${String(terminalOutput).slice(-900)}` : null,
    fileSnippets ? `Workspace Files (${fileList.join(', ')}):\n${fileSnippets}` : null,
  ]
    .filter(Boolean)
    .join('\n\n');

  if (!cfg) {
    return {
      ok: true,
      mode: 'needs-key',
      provider: null,
      model: null,
      youtube: yt,
      answer: [
        `I can see this tab (**${yt ? yt.title : thread?.browser?.title || thread?.title}**${url ? ` at \`${url}\`` : ''}), with ${fileList.length} workspace file(s) and ${(thread?.browser?.refs || []).length} live DOM ref(s).`,
        '',
        'To get real live LLM answers right inside this tab (zero canned replies), add a free **Groq** (`GROQ_API_KEY`), **Gemini** (`GEMINI_API_KEY`), or **OpenRouter** key in **AI Key Settings** (top bar) or Vercel env.',
      ].join('\n'),
    };
  }

  const systemPrompt = [
    'You are the screen-aware AI co-pilot embedded inside an Open Hop tab (by Robotic Discipline).',
    'You can literally see the active tab metadata, YouTube video info, DOM extract, interactive refs, files, and terminal output provided below.',
    'Be sharp, concise, practical, and friendly (like a sharp studio teammate). Never invent page contents that are not in the provided screen context; if a site blocked scraping, say so plainly and suggest the next step.',
  ].join(' ');

  const userPrompt = `SCREEN CONTEXT:\n${screenContext}\n\nUSER QUESTION:\n${question}`;

  try {
    const answer = await callRealLlm({ cfg, systemPrompt, userPrompt, fetchImpl });
    return {
      ok: true,
      mode: 'live-llm',
      provider: cfg.provider,
      model: cfg.model,
      youtube: yt,
      answer: answer || 'The LLM returned an empty response. Try rephrasing your prompt.',
    };
  } catch (err) {
    return {
      ok: false,
      mode: 'error',
      provider: cfg.provider,
      model: cfg.model,
      youtube: yt,
      error: err.message,
      answer: `Live ${cfg.provider} call failed (${err.message}). Check your API key or model in AI Key Settings.`,
    };
  }
}
