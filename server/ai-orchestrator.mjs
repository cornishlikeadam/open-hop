/**
 * Open Hop · desk AI orchestrator
 *
 * Open Hop's own implementation. The shape (specialist selection, a single
 * dispatch step, and an honest post-check) is written here from a clean-room
 * spec; see docs/research/legal-ethical-gamification.md for provenance.
 *
 * Runs on Vercel serverless today (xAI Grok / Groq Free Llama 3.3 / OpenRouter :free / HuggingFace / Gemini)
 * and flips to 100% local Ollama/vLLM later with OLLAMA_BASE_URL + PREFER_LOCAL_AI=true.
 */

import { detectConfiguredProvider, listOrchestratorEngines } from './env.mjs';

export const SPECIALIST_WORKERS = [
  {
    id: 'video-analyst',
    name: 'Video Analyst',
    sourcePattern: 'Open Hop · Media Worker',
    triggers: ['youtube', 'video', 'watch', 'stream', 'lofi', 'clip', 'timestamp'],
    systemHint: 'Break down the video topic cleanly in short bullet points and suggest 3 fun things to explore next.',
  },
  {
    id: 'shell-coder',
    name: 'Shell & Code Worker',
    sourcePattern: 'Open Hop · Dev Worker',
    triggers: ['terminal', 'shell', 'bash', 'node', 'code', 'bug', 'command', 'npm', 'ls', 'git'],
    systemHint: 'Give exact, copy-pasteable shell commands and explain what each one does in plain English.',
  },
  {
    id: 'food-budgeter',
    name: 'Food & Errand Picker',
    sourcePattern: 'Open Hop · Everyday Utility',
    triggers: ['doordash', 'food', 'lunch', 'dinner', 'order', 'budget', 'boba', 'ramen', 'taco', 'pizza'],
    systemHint: 'Help pick food fast, split the cost fairly, and keep it under budget with zero fluff.',
  },
  {
    id: 'study-tutor',
    name: '10-Second Study Coach',
    sourcePattern: 'Open Hop · Explainer',
    triggers: ['study', 'homework', 'quiz', 'explain', 'essay', 'math', 'science', 'class', 'test'],
    systemHint: 'Explain like talking to a smart 14-year-old: clear, punchy, memorable, with 1 quick practice question.',
  },
  {
    id: 'inspo-curator',
    name: 'Creative & Moodboard Scout',
    sourcePattern: 'Open Hop · Design Worker',
    triggers: ['inspo', 'moodboard', 'clay', 'color', '90s', 'arcade', 'design', 'aesthetic', 'style'],
    systemHint: 'Suggest crisp color pairings, 90s tactile hardware references, and layout ideas.',
  },
  {
    id: 'hangout-host',
    name: 'Multiplayer Hangout Host',
    sourcePattern: 'Open Hop · Social Host',
    triggers: ['voice', 'stranger', 'video-call', 'hop call', 'facetime', 'friend', 'group', 'party', 'game', 'hangout'],
    systemHint: 'Suggest fun 5-minute group challenges, shared-pad games, or icebreakers for friends or Stranger 3+3 mode.',
  },
  {
    id: 'prompt-engineer',
    name: 'Prompt Engineer',
    sourcePattern: 'Open Hop · Geometry Composer',
    triggers: ['prompt', 'seed', 'temperature', 'blend', 'family', 'tone', 'audience'],
    systemHint:
      'Help the human read the live prompt on the map. Talk about seed, family, heat (radius), and blend. Do not invent a different topic. Keep language readable by a 15-year-old and still useful to a scientist or an artist.',
  },
];

export function selectSpecialistWorker({ question = '', thread = null }) {
  const haystack = [
    question,
    thread?.title || '',
    thread?.specimenId || '',
    thread?.browser?.url || thread?.contextUrl || '',
  ]
    .join(' ')
    .toLowerCase();

  if (thread?.specimenId === 'youtube-live' || /youtube\.com|youtu\.be/.test(haystack)) {
    return SPECIALIST_WORKERS.find((w) => w.id === 'video-analyst');
  }
  if (thread?.specimenId === 'terminal-tab') {
    return SPECIALIST_WORKERS.find((w) => w.id === 'shell-coder');
  }
  if (thread?.specimenId === 'doordash-utility') {
    return SPECIALIST_WORKERS.find((w) => w.id === 'food-budgeter');
  }
  if (thread?.specimenId === 'study-coach') {
    return SPECIALIST_WORKERS.find((w) => w.id === 'study-tutor');
  }
  if (thread?.specimenId === 'inspo-board') {
    return SPECIALIST_WORKERS.find((w) => w.id === 'inspo-curator');
  }
  if (thread?.specimenId === 'hangout-demo') {
    return SPECIALIST_WORKERS.find((w) => w.id === 'hangout-host');
  }
  if (thread?.specimenId === 'prompt-engineer') {
    return SPECIALIST_WORKERS.find((w) => w.id === 'prompt-engineer');
  }

  for (const w of SPECIALIST_WORKERS) {
    if (w.triggers.some((kw) => haystack.includes(kw))) return w;
  }
  return {
    id: 'general-guide',
    name: 'Open Hop Conductor',
    sourcePattern: 'Open Hop · Conductor',
    systemHint: 'Answer clearly in plain, friendly English for a 14-year-old builder. Keep it short, practical, and actionable.',
  };
}

export async function callOrchestratorLlm({ cfg, systemPrompt, userPrompt, fetchImpl = fetch }) {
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

  // OpenAI-compatible open-source + Grok endpoints: xAI Grok, Groq, OpenRouter, HuggingFace, OpenAI, Local Ollama
  const endpoints = {
    xai: 'https://api.x.ai/v1/chat/completions',
    groq: 'https://api.groq.com/openai/v1/chat/completions',
    openrouter: 'https://openrouter.ai/api/v1/chat/completions',
    huggingface: 'https://router.huggingface.co/v1/chat/completions',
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
    headers['X-Title'] = 'Open Hop Orchestrator';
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
    throw new Error(`${cfg.provider} HTTP ${res.status}: ${errText.slice(0, 120)}`);
  }
  const data = await res.json();
  return data.choices?.[0]?.message?.content?.trim() || '';
}

function runBuiltInSkillFallback({ worker, question, thread }) {
  const title = thread?.title || 'this tab';
  if (worker.id === 'video-analyst') {
    return [
      `Video Worker (${worker.sourcePattern}) read "${title}":`,
      `• What it is: Live playable YouTube tab right on your Open Hop pad.`,
      `• Quick ideas for "${question}":`,
      `  1. Take 3 timestamped notes in the chat panel on the right while it plays.`,
      `  2. Click "Profile & Libraries" at the top to save this video into your public or Friends-Only Watchlist.`,
      `  3. Connect a free Groq or Grok key (or Local Ollama) in Edit & Keys for full live AI deep-dives.`,
    ].join('\n');
  }
  if (worker.id === 'food-budgeter') {
    return [
      `Food Picker (${worker.sourcePattern}) checked your group cart:`,
      `• Current pick: Spicy Ramen (\$13.50) + Crispy Tacos (\$6.50) + Brown Sugar Boba (\$4.50) = \$24.50 total.`,
      `• Split 2 ways: \$12.25 each — or drop one drink to stay right under \$20!`,
      `• Tip: Drop your own craving in the chat on the right and click "Ping Group" so friends vote live.`,
    ].join('\n');
  }
  if (worker.id === 'shell-coder') {
    return [
      `Shell Worker (${worker.sourcePattern}) ready for "${title}":`,
      `• Try typing \`help\`, \`ls\`, \`cat README.md\`, or \`node -v\` in the Shell tab.`,
      `• Every command runs inside your browser's isolated WebContainer / sandbox shell.`,
      `• Connect free Groq, xAI Grok, or Local Ollama anytime for live code writing & debugging.`,
    ].join('\n');
  }
  if (worker.id === 'study-tutor') {
    return [
      `Study Coach (${worker.sourcePattern}) for "${title}":`,
      `• Simple Rule: Break any big assignment into 3 tiny 10-minute blocks.`,
      `• Quick Quiz: Can you explain the main idea of your topic in ONE sentence without looking at your notes?`,
      `• Paste your paragraph or question anytime — add a free Groq/Grok key for instant full tutoring.`,
    ].join('\n');
  }
  if (worker.id === 'hangout-host') {
    return [
      `Hangout Host (${worker.sourcePattern}):`,
      `• Free Voice: Click the green "Voice" button at the top to talk live with friends.`,
      `• Stranger 3+3: Click "Stranger 3+3" to match with someone new and share up to 3 boards each (6 total!).`,
      `• Hop Call video bubbles are an upcoming Pro feature — Voice + Live Avatars are 100% free right now.`,
    ].join('\n');
  }
  if (worker.id === 'inspo-curator') {
    return [
      `Moodboard Scout (${worker.sourcePattern}):`,
      `• Palette pick: Warm Ceramic Clay (#f5efe2) + Cherry (#e03c31) + Cobalt (#2563eb) + Mint (#22c55e).`,
      `• Dark Mode pick: Obsidian (#111116) + Neon Arcade Gradient (Sky → Mint → Violet → Rose), zero brown/amber.`,
      `• Save this board to your Public or Friends-Only Library in "Profile & Libraries"!`,
    ].join('\n');
  }
  return [
    `Open Hop Conductor (${worker.sourcePattern}) inspected "${title}":`,
    `• Question: "${question}"`,
    `• Pipeline: Planner → ${worker.name} → Check (ready for Groq Free Llama 3.3, xAI Grok, OpenRouter :free, or Local Ollama).`,
    `• Connect a free Groq key or Local Ollama URL to upgrade from local skill mode to full live LLM answers!`,
  ].join('\n');
}

/**
 * Honest post-check. We do not run a second "reviewer" model, so we do not claim
 * one. This measures the reply we are about to show and reports only that.
 */
function checkReply(reply) {
  const text = String(reply || '');
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const bullets = (text.match(/^\s*[•\-*]\s+/gm) || []).length;
  const links = (text.match(/https?:\/\/[^\s)]+/g) || []).length;
  const parts = [`${words} words`, `${bullets} bullet${bullets === 1 ? '' : 's'}`];
  if (links) parts.push(`${links} link${links === 1 ? '' : 's'}`);
  return {
    stage: 'check',
    pattern: 'open-hop · reply check',
    note: text.trim() ? `Measured: ${parts.join(', ')}. No second model reviewed this.` : 'Empty reply.',
  };
}

export async function runOrchestratedTask({
  question,
  thread = null,
  terminalOutput = '',
  byok = null,
  env = process.env,
  fetchImpl = fetch,
}) {
  const worker = selectSpecialistWorker({ question, thread });
  const cfg = detectConfiguredProvider(env, byok);
  const trace = [
    { stage: 'planner', pattern: 'open-hop · task planner', note: `Selected specialist: ${worker.name}` },
    {
      stage: 'executor',
      pattern: worker.sourcePattern,
      note: cfg ? `Dispatching to ${cfg.provider.toUpperCase()} (${cfg.model})` : 'Running built-in local skill worker',
    },
  ];

  if (!cfg) {
    const reply = runBuiltInSkillFallback({ worker, question, thread });
    return {
      mode: 'local-skill',
      provider: 'open-hop-local-skill',
      model: worker.id,
      worker,
      trace: [...trace, checkReply(reply)],
      engines: listOrchestratorEngines(env),
      needsKey: true,
      reply,
    };
  }

  const systemPrompt = [
    `You are the ${worker.name} inside Open Hop's desk assistant.`,
    worker.systemHint,
    `Keep your answer punchy, friendly, and easy to understand for a 14-year-old builder. Use short bullets and zero corporate jargon.`,
  ].join('\n');

  const contextLines = [
    `ACTIVE TAB: ${thread?.title || 'Open Hop Card'}`,
    thread?.browser?.url || thread?.contextUrl ? `URL: ${thread?.browser?.url || thread?.contextUrl}` : null,
    thread?.summary ? `SUMMARY: ${thread.summary}` : null,
    terminalOutput ? `RECENT TERMINAL:\n${String(terminalOutput).slice(-900)}` : null,
    `USER REQUEST: ${question}`,
  ]
    .filter(Boolean)
    .join('\n');

  try {
    const liveReply = await callOrchestratorLlm({
      cfg,
      systemPrompt,
      userPrompt: contextLines,
      fetchImpl,
    });
    const liveEmpty = !String(liveReply || '').trim();
    const text = liveEmpty ? runBuiltInSkillFallback({ worker, question, thread }) : liveReply;
    return {
      mode: 'live',
      // True when the provider answered with nothing and `reply` is canned text.
      liveEmpty,
      provider: cfg.provider,
      model: cfg.model,
      source: cfg.source,
      worker,
      trace: [...trace, checkReply(text)],
      engines: listOrchestratorEngines(env),
      needsKey: false,
      reply: text,
    };
  } catch (err) {
    const text = `${runBuiltInSkillFallback({ worker, question, thread })}\n\n(Live provider note: ${err.message})`;
    return {
      mode: 'fallback',
      provider: cfg.provider,
      model: cfg.model,
      worker,
      trace: [
        ...trace,
        { stage: 'executor', pattern: cfg.provider, note: `Provider failed: ${err.message}` },
        checkReply(text),
      ],
      engines: listOrchestratorEngines(env),
      error: err.message,
      needsKey: false,
      reply: text,
    };
  }
}
