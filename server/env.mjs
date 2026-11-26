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

export function detectConfiguredProvider(env = process.env, byok = null) {
  if (byok?.apiKey && byok?.provider) {
    const p = String(byok.provider).toLowerCase();
    const defaultModels = {
      groq: 'llama-3.3-70b-versatile',
      gemini: 'gemini-2.5-flash',
      openrouter: 'meta-llama/llama-3.3-70b-instruct:free',
      openai: 'gpt-4o-mini',
      anthropic: 'claude-3-5-haiku-latest',
      ollama: 'llama3.2',
    };
    return {
      provider: p,
      model: byok.model || defaultModels[p] || 'llama-3.3-70b-versatile',
      apiKey: byok.apiKey,
      baseUrl: byok.baseUrl || null,
      source: 'byok',
    };
  }

  if (env.GROQ_API_KEY) {
    return {
      provider: 'groq',
      model: env.GROQ_MODEL || 'llama-3.3-70b-versatile',
      apiKey: env.GROQ_API_KEY,
      source: 'env',
    };
  }
  if (env.GEMINI_API_KEY || env.GOOGLE_API_KEY) {
    return {
      provider: 'gemini',
      model: env.GEMINI_MODEL || 'gemini-2.5-flash',
      apiKey: env.GEMINI_API_KEY || env.GOOGLE_API_KEY,
      source: 'env',
    };
  }
  if (env.OPENROUTER_API_KEY) {
    return {
      provider: 'openrouter',
      model: env.OPENROUTER_MODEL || 'meta-llama/llama-3.3-70b-instruct:free',
      apiKey: env.OPENROUTER_API_KEY,
      source: 'env',
    };
  }
  if (env.ANTHROPIC_API_KEY) {
    return {
      provider: 'anthropic',
      model: env.ANTHROPIC_MODEL || 'claude-3-5-haiku-latest',
      apiKey: env.ANTHROPIC_API_KEY,
      source: 'env',
    };
  }
  if (env.OPENAI_API_KEY) {
    return {
      provider: 'openai',
      model: env.OPENAI_MODEL || 'gpt-4o-mini',
      apiKey: env.OPENAI_API_KEY,
      source: 'env',
    };
  }
  if (env.OLLAMA_BASE_URL) {
    return {
      provider: 'ollama',
      model: env.OLLAMA_MODEL || 'llama3.2',
      apiKey: 'ollama',
      baseUrl: env.OLLAMA_BASE_URL,
      source: 'env',
    };
  }
  return null;
}
