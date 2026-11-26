import { detectConfiguredProvider } from './env.mjs';

/**
 * Clean-room AI Design Overlay Variant Generator.
 * - Supports live AI providers (OpenAI, Anthropic, Gemini, OpenRouter) via standard fetch.
 * - Runs a real WCAG 2.1 luminance & contrast auditor over EVERY returned palette (AI or local)
 *   and auto-heals any foreground/CTA color that drops below 4.5:1 AA contrast.
 * - Falls back seamlessly to a deterministic Pop Art x Clay grammar engine if no key is set
 *   or if a live provider request fails.
 */

const HEX_RE = /^#[0-9a-fA-F]{6}$/;

function isHex(val) {
  return typeof val === 'string' && HEX_RE.test(val.trim());
}

function hexToRgb(hex) {
  const clean = String(hex || '').replace('#', '').trim();
  if (clean.length !== 6) return [0, 0, 0];
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function rgbToHex([r, g, b]) {
  const clamp = (n) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((n) => n.toString(16).padStart(2, '0'))
      .join('')
  );
}

function relLuminance(hex) {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(hexA, hexB) {
  const l1 = relLuminance(hexA);
  const l2 = relLuminance(hexB);
  const bright = Math.max(l1, l2);
  const dark = Math.min(l1, l2);
  return Number(((bright + 0.05) / (dark + 0.05)).toFixed(2));
}

/**
 * Darkens a hex color smoothly until it hits >= targetRatio against lightHex (e.g., #fffdf6).
 */
export function ensureContrastAgainstLight(hex, lightHex = '#fffdf6', targetRatio = 4.6) {
  if (!isHex(hex)) return { hex: '#b82914', healed: true };
  if (contrastRatio(hex, lightHex) >= targetRatio) return { hex, healed: false };
  let rgb = hexToRgb(hex);
  for (let step = 0; step < 30; step++) {
    rgb = rgb.map((c) => c * 0.88);
    const candidate = rgbToHex(rgb);
    if (contrastRatio(candidate, lightHex) >= targetRatio) {
      return { hex: candidate, healed: true };
    }
  }
  return { hex: '#090406', healed: true };
}

const DEFAULT_BASE_TOKENS = {
  '--color-bg': '#f4e9cf',
  '--color-surface': '#fffdf6',
  '--color-surface-2': '#eadbc0',
  '--color-accent-strong': '#b82914',
  '--color-ink': '#090406',
  '--radius-card': '22px',
  '--stroke-pop': '2px',
  '--shadow-offset': '4px',
};

const PRESET_FAMILIES = {
  warm: [
    {
      name: 'Sunlit Studio Clay',
      mood: 'Editorial warmth · 2700K lamp glow',
      rationale: 'Softens the studio field into sunlit peach-cream while keeping crisp 2px comic ink and a single text-grade crimson focal CTA.',
      tokens: {
        '--color-bg': '#f7ecd4',
        '--color-surface': '#fffef8',
        '--color-surface-2': '#efdfc2',
        '--color-accent-strong': '#b82914',
        '--color-ink': '#090406',
        '--radius-card': '24px',
        '--stroke-pop': '2px',
        '--shadow-offset': '4px',
      },
    },
    {
      name: 'Terracotta Printshop',
      mood: 'Tactile zine · risograph warmth',
      rationale: 'Deepens primary CTA into burnt sienna and tightens card corners for a tactile Risograph critique-wall feel.',
      tokens: {
        '--color-bg': '#f2e3c8',
        '--color-surface': '#fffaf0',
        '--color-surface-2': '#e5d1b1',
        '--color-accent-strong': '#9e2b17',
        '--color-ink': '#120b09',
        '--radius-card': '16px',
        '--stroke-pop': '2px',
        '--shadow-offset': '5px',
      },
    },
    {
      name: 'Honeyed Draft Desk',
      mood: 'Calm focus · gentle elevation',
      rationale: 'Reduces shadow offset to 2px so long reading threads stay airy while preserving tactile Pop-Clay edges.',
      tokens: {
        '--color-bg': '#f8f0dc',
        '--color-surface': '#ffffff',
        '--color-surface-2': '#eee2c7',
        '--color-accent-strong': '#a62614',
        '--color-ink': '#16110e',
        '--radius-card': '20px',
        '--stroke-pop': '1.5px',
        '--shadow-offset': '2px',
      },
    },
  ],
  cobalt: [
    {
      name: 'Cobalt Blueprint',
      mood: 'Architectural drafting · crisp ink',
      rationale: 'Pairs Lamp Bunny Mini’s clay sky stage with high-contrast cobalt CTA (`7.6:1` with bright clay) for blueprint & engineering reviews.',
      tokens: {
        '--color-bg': '#e4f2f9',
        '--color-surface': '#fffdf6',
        '--color-surface-2': '#d3e7f2',
        '--color-accent-strong': '#1254a1',
        '--color-ink': '#090406',
        '--radius-card': '18px',
        '--stroke-pop': '2px',
        '--shadow-offset': '4px',
      },
    },
    {
      name: 'Workshop Ink & Sky',
      mood: 'High-contrast critique board',
      rationale: 'Keeps the matte clay cream field neutral while switching interactive emphasis to deep drafting cobalt.',
      tokens: {
        '--color-bg': '#f4e9cf',
        '--color-surface': '#fffdf6',
        '--color-surface-2': '#e2edf4',
        '--color-accent-strong': '#0e478a',
        '--color-ink': '#090406',
        '--radius-card': '22px',
        '--stroke-pop': '2px',
        '--shadow-offset': '4px',
      },
    },
    {
      name: 'Clean Spec Sheet',
      mood: 'Compact grid · sharp geometry',
      rationale: 'Tighter radii and crisp 2px ink framing for dense browser-tab comparison sessions.',
      tokens: {
        '--color-bg': '#eef5f8',
        '--color-surface': '#ffffff',
        '--color-surface-2': '#dce9f0',
        '--color-accent-strong': '#1254a1',
        '--color-ink': '#0b1320',
        '--radius-card': '12px',
        '--stroke-pop': '2px',
        '--shadow-offset': '3px',
      },
    },
  ],
  sage: [
    {
      name: 'Sage Consent Calm',
      mood: 'Verified local-first · quiet focus',
      rationale: 'Centers Lamp Bunny Mini’s verified sage (`#1f6143`, `7.4:1` on white) for calm reading and consent-first studio sessions.',
      tokens: {
        '--color-bg': '#eff1e6',
        '--color-surface': '#fffdf8',
        '--color-surface-2': '#dfeadf',
        '--color-accent-strong': '#1f6143',
        '--color-ink': '#0c1711',
        '--radius-card': '24px',
        '--stroke-pop': '2px',
        '--shadow-offset': '3px',
      },
    },
    {
      name: 'Botanical Clay Notebook',
      mood: 'Soft journal · warm ink',
      rationale: 'Blends classic clay cream with sage-ink accents so design pins stand out gently without alarm fatigue.',
      tokens: {
        '--color-bg': '#f4e9cf',
        '--color-surface': '#fffdf6',
        '--color-surface-2': '#e4eadc',
        '--color-accent-strong': '#23684a',
        '--color-ink': '#090406',
        '--radius-card': '26px',
        '--stroke-pop': '2px',
        '--shadow-offset': '4px',
      },
    },
    {
      name: 'Verified Build Board',
      mood: 'Structured lanes · clear states',
      rationale: 'Crisp medium radii with generous inner highlight and strong contrast for multi-lane triage.',
      tokens: {
        '--color-bg': '#edf2ec',
        '--color-surface': '#ffffff',
        '--color-surface-2': '#dce8de',
        '--color-accent-strong': '#144830',
        '--color-ink': '#090406',
        '--radius-card': '14px',
        '--stroke-pop': '2px',
        '--shadow-offset': '4px',
      },
    },
  ],
};

function sanitizePx(val, fallback, min, max) {
  const num = parseFloat(String(val || ''));
  if (!Number.isFinite(num)) return fallback;
  return `${Math.max(min, Math.min(max, num))}px`;
}

export function normalizeAndAuditVariant(raw, index, prompt) {
  const rawTokens = raw?.tokens || {};
  const bg = isHex(rawTokens['--color-bg']) ? rawTokens['--color-bg'].toLowerCase() : DEFAULT_BASE_TOKENS['--color-bg'];
  const surface = isHex(rawTokens['--color-surface']) ? rawTokens['--color-surface'].toLowerCase() : DEFAULT_BASE_TOKENS['--color-surface'];
  const surface2 = isHex(rawTokens['--color-surface-2']) ? rawTokens['--color-surface-2'].toLowerCase() : DEFAULT_BASE_TOKENS['--color-surface-2'];
  const rawInk = isHex(rawTokens['--color-ink']) ? rawTokens['--color-ink'].toLowerCase() : DEFAULT_BASE_TOKENS['--color-ink'];
  const rawCta = isHex(rawTokens['--color-accent-strong']) ? rawTokens['--color-accent-strong'].toLowerCase() : DEFAULT_BASE_TOKENS['--color-accent-strong'];

  const inkCheck = ensureContrastAgainstLight(rawInk, bg, 7.0);
  const ctaCheck = ensureContrastAgainstLight(rawCta, '#fffdf6', 4.6);

  const tokens = {
    '--color-bg': bg,
    '--color-surface': surface,
    '--color-surface-2': surface2,
    '--color-accent-strong': ctaCheck.hex,
    '--color-ink': inkCheck.hex,
    '--radius-card': sanitizePx(rawTokens['--radius-card'], '22px', 6, 32),
    '--stroke-pop': sanitizePx(rawTokens['--stroke-pop'], '2px', 1, 3),
    '--shadow-offset': sanitizePx(rawTokens['--shadow-offset'], '4px', 0, 8),
  };

  const bodyContrast = contrastRatio(tokens['--color-ink'], tokens['--color-bg']);
  const ctaContrast = contrastRatio('#fffdf6', tokens['--color-accent-strong']);

  return {
    id: `var-${index + 1}-${Date.now().toString(36)}`,
    name: String(raw?.name || `Variant ${index + 1}`).slice(0, 60),
    mood: String(raw?.mood || 'Pop Art × Clay exploration').slice(0, 80),
    rationale: String(raw?.rationale || 'Balanced Pop-Clay design study.').slice(0, 240),
    promptEcho: prompt,
    tokens,
    audit: {
      bodyContrast,
      ctaContrast,
      wcagAA: bodyContrast >= 4.5 && ctaContrast >= 4.5,
      wcagHealed: inkCheck.healed || ctaCheck.healed,
    },
  };
}

function buildSystemPrompt() {
  return [
    'You are a senior product designer for Lamp Bunny Mini (a tactile Pop Art x Clay studio aesthetic).',
    'Generate EXACTLY 3 distinct, designer-empathic UI token variants matching the user prompt.',
    'Rules:',
    '- Return STRICT JSON only (no markdown fences): { "variants": [ { "name": "...", "mood": "...", "rationale": "...", "tokens": { "--color-bg": "#rrggbb", "--color-surface": "#rrggbb", "--color-surface-2": "#rrggbb", "--color-accent-strong": "#rrggbb", "--color-ink": "#rrggbb", "--radius-card": "20px", "--stroke-pop": "2px", "--shadow-offset": "4px" } } ] }',
    '- Light, tactile clay/paper background (--color-bg) and card surface (--color-surface) with dark ink (--color-ink) >= 7:1 contrast.',
    '- --color-accent-strong must have >= 4.5:1 contrast with white #fffdf6 text.',
    '- Keep rationale concise (1 sentence explaining visual hierarchy & ergonomics).',
  ].join('\n');
}

function extractJsonObject(text) {
  const cleaned = String(text || '')
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start === -1 || end === -1) throw new Error('Model did not return JSON.');
  return JSON.parse(cleaned.slice(start, end + 1));
}

async function callLiveProvider({ provider, model, apiKey }, prompt, currentTokens) {
  const userMessage = `User design prompt: "${prompt || 'Balanced Pop Art x Clay study'}"\nCurrent tokens: ${JSON.stringify(currentTokens || DEFAULT_BASE_TOKENS)}`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 18000);

  try {
    if (provider === 'openai' || provider === 'openrouter') {
      const endpoint =
        provider === 'openrouter'
          ? 'https://openrouter.ai/api/v1/chat/completions'
          : 'https://api.openai.com/v1/chat/completions';
      const res = await fetch(endpoint, {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          temperature: 0.7,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: buildSystemPrompt() },
            { role: 'user', content: userMessage },
          ],
        }),
      });
      if (!res.ok) throw new Error(`${provider} HTTP ${res.status}`);
      const json = await res.json();
      const content = json.choices?.[0]?.message?.content;
      return extractJsonObject(content);
    }

    if (provider === 'anthropic') {
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model,
          max_tokens: 900,
          system: buildSystemPrompt(),
          messages: [{ role: 'user', content: userMessage }],
        }),
      });
      if (!res.ok) throw new Error(`anthropic HTTP ${res.status}`);
      const json = await res.json();
      const text = json.content?.find((c) => c.type === 'text')?.text;
      return extractJsonObject(text);
    }

    if (provider === 'gemini') {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const res = await fetch(url, {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: buildSystemPrompt() }] },
          contents: [{ role: 'user', parts: [{ text: userMessage }] }],
          generationConfig: { responseMimeType: 'application/json', temperature: 0.7 },
        }),
      });
      if (!res.ok) throw new Error(`gemini HTTP ${res.status}`);
      const json = await res.json();
      const text = json.candidates?.[0]?.content?.parts?.[0]?.text;
      return extractJsonObject(text);
    }

    throw new Error(`Unsupported provider: ${provider}`);
  } finally {
    clearTimeout(timeout);
  }
}

function generateLocalVariants(text, currentTokens) {
  const lower = text.toLowerCase();
  let family = 'warm';
  if (/(cobalt|blue|sky|blueprint|polar|browser|cool|draft)/i.test(lower)) {
    family = 'cobalt';
  } else if (/(sage|green|calm|quiet|journal|garden|consent|verified)/i.test(lower)) {
    family = 'sage';
  } else if (!text) {
    return [PRESET_FAMILIES.warm[0], PRESET_FAMILIES.cobalt[0], PRESET_FAMILIES.sage[0]];
  }

  return PRESET_FAMILIES[family].map((v) => {
    const tokens = { ...currentTokens, ...v.tokens };
    if (/(compact|dense|tight|sharp)/i.test(lower)) {
      tokens['--radius-card'] = '12px';
      tokens['--shadow-offset'] = '2px';
    } else if (/(puffy|pill|round|soft|playful)/i.test(lower)) {
      tokens['--radius-card'] = '28px';
      tokens['--shadow-offset'] = '5px';
    } else if (/(bold|comic|pop|chunky)/i.test(lower)) {
      tokens['--stroke-pop'] = '3px';
      tokens['--shadow-offset'] = '6px';
    }
    return { ...v, tokens };
  });
}

export async function generateDesignVariants(
  { prompt = '', currentTokens = {} },
  { env = process.env, liveCaller = callLiveProvider } = {}
) {
  const text = String(prompt || '').trim();
  const configured = detectConfiguredProvider(env);

  if (configured) {
    try {
      const aiPayload = await liveCaller(configured, text, currentTokens);
      const rawList = Array.isArray(aiPayload?.variants) ? aiPayload.variants.slice(0, 3) : [];
      if (rawList.length > 0) {
        const variants = rawList.map((v, i) => normalizeAndAuditVariant(v, i, text));
        const healedCount = variants.filter((v) => v.audit.wcagHealed).length;
        return {
          engine: `live-ai:${configured.provider}`,
          provider: configured.provider,
          model: configured.model,
          note:
            healedCount > 0
              ? `Live ${configured.provider} (${configured.model}) + local WCAG AA guardrail auto-healed ${healedCount} swatch(es).`
              : `Live ${configured.provider} (${configured.model}) — all 3 palettes passed local WCAG 2.1 AA audit.`,
          variants,
        };
      }
    } catch (err) {
      const local = generateLocalVariants(text, currentTokens).map((v, i) =>
        normalizeAndAuditVariant(v, i, text || 'Balanced Pop Art × Clay study')
      );
      return {
        engine: 'local-pop-clay-grammar',
        provider: configured.provider,
        fallbackReason: err.message,
        note: `Live ${configured.provider} unavailable (${err.message}); fell back cleanly to local WCAG Pop-Clay engine.`,
        variants: local,
      };
    }
  }

  const local = generateLocalVariants(text, currentTokens).map((v, i) =>
    normalizeAndAuditVariant(v, i, text || 'Balanced Pop Art × Clay study')
  );
  return {
    engine: 'local-pop-clay-grammar',
    provider: null,
    note: 'Local WCAG Pop-Clay engine active (add OPENAI_API_KEY, ANTHROPIC_API_KEY, GEMINI_API_KEY, or OPENROUTER_API_KEY in .env.local for live AI).',
    variants: local,
  };
}
