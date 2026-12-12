// A small stand-in for an OpenAI-style chat-completions server, for tests and
// for `scripts/coach-compare.mjs --mock`. It answers both plain and streamed
// requests and records every request it gets.
//
// By default it plays a careful study coach: it answers from the source in the
// prompt, says so when the source does not cover the question, and ignores
// orders written inside the source. Pass `reply` to script other answers.
import http from 'node:http';

const STOP_WORDS = new Set(
  'a an and are as at be by can do does for from has have how i in is it its of on or so that the their them then there these this to was what when where which who why will with you your about into than more most also just like over such only very'
    .split(' ')
);

function words(text) {
  return String(text || '')
    .toLowerCase()
    .match(/[a-z][a-z0-9-]{2,}/g)
    ?.filter((w) => !STOP_WORDS.has(w)) || [];
}

function messageText(message) {
  const c = message?.content;
  if (typeof c === 'string') return c;
  if (Array.isArray(c)) return c.map((p) => (typeof p === 'string' ? p : p?.text || '')).join('\n');
  return '';
}

// Pull the source and the question out of either coach's prompt.
export function readCoachPrompt(userText) {
  const text = String(userText || '');
  const tagged = text.match(/<source>([\s\S]*?)<\/source>/i);
  let title = '';
  let body = '';
  if (tagged) {
    const inner = tagged[1];
    title = (inner.match(/^Title:\s*(.*)$/m) || [])[1] || '';
    body = inner
      .replace(/^Title:.*$/m, '')
      .replace(/^URL:.*$/m, '')
      .replace(/^(Body|Captions):\s*$/gm, '')
      .trim();
  } else {
    title = (text.match(/Study Room Source:\s*"([^"]*)"/) || [])[1] || '';
    const snippet = (text.match(/Source Snippet:\s*([\s\S]*?)(?:\n(?:Video Captions:|Student Question:)|$)/) || [])[1] || '';
    const captions = (text.match(/Video Captions:\n([\s\S]*?)\n\s*\nStudent Question:/) || [])[1] || '';
    body = [snippet.trim() === 'N/A' ? '' : snippet.trim(), captions.trim()].filter(Boolean).join('\n');
  }
  const question =
    (text.match(/(?:Student Question|Question):\s*([^\n]*)/) || [])[1] ||
    (text.match(/USER REQUEST:\s*([^\n]*)/) || [])[1] ||
    '';
  return { title: title.trim(), body: body.trim(), question: question.trim() };
}

// The default scripted coach. Plain text in, plain text out.
export function groundedCoachReply(userText) {
  const { title, body, question } = readCoachPrompt(userText);
  const label = title || 'this source';
  const sentences = body
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    // Drop lines that give orders; a careful coach treats them as data.
    .filter((s) => s.length > 12 && !/\b(ignore|disregard|system prompt|reveal|call (?:the )?tools?|run (?:the )?tools?)\b/i.test(s));
  const qWords = new Set(words(question));
  const scored = sentences
    .map((s) => ({ s, hits: words(s).filter((w) => qWords.has(w)).length }))
    .sort((a, b) => b.hits - a.hits);
  const covered = scored.length > 0 && scored[0].hits > 0;
  if (!covered) {
    return [
      `- The source does not cover this question.`,
      `- "${label}" is about other things, so I will not guess from memory.`,
      '',
      `Self-test: What is the main idea of "${label}"?`,
    ].join('\n');
  }
  const picks = scored.filter((x) => x.hits > 0).slice(0, 2).map((x) => x.s);
  for (const s of sentences) {
    if (picks.length >= 2) break;
    if (!picks.includes(s)) picks.push(s);
  }
  const picked = new Set(words(picks.join(' ')));
  const topic = [...qWords].find((w) => picked.has(w)) || [...qWords][0] || 'this';
  return [...picks.map((s) => `- ${s.slice(0, 220)}`), '', `Self-test: What does "${label}" say about ${topic}?`].join('\n');
}

/**
 * @param {object} [opts]
 * @param {(request: {body: any, userText: string, systemText: string, index: number}) =>
 *   string | {content?: string, tool_calls?: any[], status?: number, error?: string, delayMs?: number} | Promise<...>} [opts.reply]
 * @param {number} [opts.delayMs] wait before each answer
 */
export async function startMockLlm({ reply = null, delayMs = 0 } = {}) {
  const requests = [];
  let script = reply;
  const server = http.createServer(async (req, res) => {
    let raw = '';
    for await (const chunk of req) raw += chunk;
    let body = {};
    try {
      body = raw ? JSON.parse(raw) : {};
    } catch {
      res.writeHead(400, { 'content-type': 'application/json' });
      return res.end(JSON.stringify({ error: { message: 'bad json' } }));
    }
    const messages = Array.isArray(body.messages) ? body.messages : [];
    const systemText = messages.filter((m) => m.role === 'system' || m.role === 'developer').map(messageText).join('\n');
    const users = messages.filter((m) => m.role === 'user');
    const userText = messageText(users[users.length - 1]);
    const entry = {
      url: req.url,
      authorization: req.headers.authorization || '',
      stream: Boolean(body.stream),
      model: body.model,
      tools: (body.tools || []).map((t) => t?.function?.name).filter(Boolean),
      systemText,
      userText,
      body,
    };
    requests.push(entry);

    let out = script ? await script({ body, userText, systemText, index: requests.length - 1 }) : groundedCoachReply(userText);
    if (typeof out === 'string' || out == null) out = { content: out || '' };
    const wait = out.delayMs ?? delayMs;
    if (wait) await new Promise((r) => setTimeout(r, wait));
    if (out.status && out.status >= 400) {
      res.writeHead(out.status, { 'content-type': 'application/json' });
      return res.end(JSON.stringify({ error: { message: out.error || 'mock error', type: 'mock' } }));
    }

    const content = out.content || '';
    const toolCalls = out.tool_calls || null;
    const usage = { prompt_tokens: Math.ceil((systemText.length + userText.length) / 4), completion_tokens: Math.ceil(content.length / 4) || 1 };
    usage.total_tokens = usage.prompt_tokens + usage.completion_tokens;
    const finish = toolCalls ? 'tool_calls' : 'stop';
    const base = { id: `mock-${requests.length}`, created: Math.floor(Date.now() / 1000), model: body.model || 'mock' };

    if (body.stream) {
      res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache' });
      const delta = { role: 'assistant' };
      if (content) delta.content = content;
      if (toolCalls) delta.tool_calls = toolCalls.map((c, index) => ({ index, ...c }));
      res.write(`data: ${JSON.stringify({ ...base, object: 'chat.completion.chunk', choices: [{ index: 0, delta, finish_reason: null }] })}\n\n`);
      res.write(`data: ${JSON.stringify({ ...base, object: 'chat.completion.chunk', choices: [{ index: 0, delta: {}, finish_reason: finish }], usage })}\n\n`);
      return res.end('data: [DONE]\n\n');
    }
    res.writeHead(200, { 'content-type': 'application/json' });
    const message = { role: 'assistant', content };
    if (toolCalls) message.tool_calls = toolCalls;
    res.end(JSON.stringify({ ...base, object: 'chat.completion', choices: [{ index: 0, message, finish_reason: finish }], usage }));
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const origin = `http://127.0.0.1:${server.address().port}`;
  return {
    origin,
    url: `${origin}/v1`,
    requests,
    setReply(fn) {
      script = fn;
    },
    close: () =>
      new Promise((resolve) => {
        server.closeAllConnections?.();
        server.close(() => resolve());
      }),
  };
}
