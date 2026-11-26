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
      xai: 'grok-3-mini',
      grok: 'grok-3-mini',
      gemini: 'gemini-2.5-flash',
      openrouter: 'meta-llama/llama-3.3-70b-instruct:free',
      huggingface: 'Qwen/Qwen2.5-72B-Instruct',
      openai: 'gpt-4o-mini',
      anthropic: 'claude-3-5-haiku-latest',
      ollama: 'llama3.2',
    };
    const normalizedProvider = p === 'grok' ? 'xai' : p;
    return {
      provider: normalizedProvider,
      model: byok.model || defaultModels[p] || 'llama-3.3-70b-versatile',
      apiKey: byok.apiKey,
      baseUrl: byok.baseUrl || null,
      source: 'byok',
    };
  }

  // Local-first priority if explicitly configured for local Ollama/vLLM
  if (env.OLLAMA_BASE_URL && env.PREFER_LOCAL_AI === 'true') {
    return {
      provider: 'ollama',
      model: env.OLLAMA_MODEL || 'llama3.2',
      apiKey: 'ollama',
      baseUrl: env.OLLAMA_BASE_URL,
      source: 'local',
    };
  }
  if (env.XAI_API_KEY || env.GROK_API_KEY) {
    return {
      provider: 'xai',
      model: env.XAI_MODEL || 'grok-3-mini',
      apiKey: env.XAI_API_KEY || env.GROK_API_KEY,
      source: 'env',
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
  if (env.HF_API_KEY || env.HUGGINGFACE_API_KEY) {
    return {
      provider: 'huggingface',
      model: env.HF_MODEL || 'Qwen/Qwen2.5-72B-Instruct',
      apiKey: env.HF_API_KEY || env.HUGGINGFACE_API_KEY,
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
      source: 'local',
    };
  }
  return null;
}

export function listOrchestratorEngines(env = process.env) {
  return [
    { id: 'xai', name: 'xAI Grok Orchestrator', tier: 'Orchestrator', local: false, configured: Boolean(env.XAI_API_KEY || env.GROK_API_KEY), model: env.XAI_MODEL || 'grok-3-mini' },
    { id: 'groq', name: 'Groq (Open-Source Llama 3.3 70B)', tier: 'Free Cloud', local: false, configured: Boolean(env.GROQ_API_KEY), model: env.GROQ_MODEL || 'llama-3.3-70b-versatile' },
    { id: 'openrouter', name: 'OpenRouter (:free Qwen / DeepSeek / Llama)', tier: 'Free Cloud', local: false, configured: Boolean(env.OPENROUTER_API_KEY), model: env.OPENROUTER_MODEL || 'meta-llama/llama-3.3-70b-instruct:free' },
    { id: 'huggingface', name: 'HuggingFace Inference (Qwen 2.5)', tier: 'Free Open-Source', local: false, configured: Boolean(env.HF_API_KEY || env.HUGGINGFACE_API_KEY), model: env.HF_MODEL || 'Qwen/Qwen2.5-72B-Instruct' },
    { id: 'ollama', name: 'Local Ollama (100% Private / Offline)', tier: 'Local-First', local: true, configured: Boolean(env.OLLAMA_BASE_URL), model: env.OLLAMA_MODEL || 'llama3.2' },
  ];
}
