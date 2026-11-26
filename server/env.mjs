import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const ENV_LOCAL_PATH = path.resolve(__dirname, '../.env.local');

/**
 * Loads KEY=VALUE lines from .env.local into process.env (without overwriting existing env vars).
 */
export function loadLocalEnv(filePath = ENV_LOCAL_PATH) {
  if (!fs.existsSync(filePath)) return;
  const raw = fs.readFileSync(filePath, 'utf8');
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (key && !process.env[key]) {
      process.env[key] = val;
    }
  }
}

export function detectConfiguredProvider(env = process.env) {
  if (env.ANTHROPIC_API_KEY) {
    return {
      provider: 'anthropic',
      model: env.ANTHROPIC_MODEL || 'claude-3-5-haiku-latest',
      apiKey: env.ANTHROPIC_API_KEY,
    };
  }
  if (env.OPENAI_API_KEY) {
    return {
      provider: 'openai',
      model: env.OPENAI_MODEL || 'gpt-4o-mini',
      apiKey: env.OPENAI_API_KEY,
    };
  }
  if (env.GEMINI_API_KEY || env.GOOGLE_API_KEY) {
    return {
      provider: 'gemini',
      model: env.GEMINI_MODEL || 'gemini-2.5-flash',
      apiKey: env.GEMINI_API_KEY || env.GOOGLE_API_KEY,
    };
  }
  if (env.OPENROUTER_API_KEY) {
    return {
      provider: 'openrouter',
      model: env.OPENROUTER_MODEL || 'openai/gpt-4o-mini',
      apiKey: env.OPENROUTER_API_KEY,
    };
  }
  return null;
}
