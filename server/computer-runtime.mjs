import crypto from 'node:crypto';
import dns from 'node:dns/promises';
import net from 'node:net';
import { detectConfiguredProvider } from './env.mjs';

/**
 * OpenBot-compatible harness registry (sourced from CopilotKit/OpenBot shared/harnesses.json)
 * plus Open Hop's built-in serverless runtime so every Pad works out-of-the-box on Vercel
 * and can also bridge to a self-hosted OpenBot / OpenDots computer supervisor.
 */
export const OPENBOT_HARNESSES = [
  {
    id: 'open-hop-native',
    name: 'Open Hop Native',
    summary: 'Built-in tool-use runtime with live browser fetch, workspace files, shell, and policy gate.',
    maintainer: 'first-party',
    defaultProvider: 'auto',
  },
  {
    id: 'langgraph-ts',
    name: 'LangGraph (TypeScript)',
    summary: 'OpenBot default LangGraph agent runtime in TypeScript.',
    maintainer: 'first-party',
    defaultProvider: 'openai',
  },
  {
    id: 'claude-sdk',
    name: 'Claude Agent SDK',
    summary: 'Anthropic Claude agent harness with tool use and approval checkpoints.',
    maintainer: 'first-party',
    defaultProvider: 'anthropic',
  },
  {
    id: 'google-adk',
    name: 'Google ADK',
    summary: 'Google Agent Development Kit — Gemini first, any model after.',
    maintainer: 'first-party',
    defaultProvider: 'google',
  },
  {
    id: 'crewai',
    name: 'CrewAI',
    summary: 'Multi-agent crews with explicit roles and delegated tasks.',
    maintainer: 'partnership',
    defaultProvider: 'openai',
  },
  {
    id: 'mastra',
    name: 'Mastra',
    summary: 'TypeScript agent workflows with memory and MCP tools.',
    maintainer: 'partnership',
    defaultProvider: 'openai',
  },
  {
    id: 'agno',
    name: 'Agno',
    summary: 'Fast, lightweight multi-modal AG-UI agent harness.',
    maintainer: 'first-party',
    defaultProvider: 'openai',
  },
  {
    id: 'llamaindex',
    name: 'LlamaIndex',
    summary: 'Document-grounded agents over workspace files and web snapshots.',
    maintainer: 'first-party',
    defaultProvider: 'openai',
  },
  {
    id: 'pydantic-ai',
    name: 'Pydantic AI',
    summary: 'Schema-validated structured tool execution.',
    maintainer: 'first-party',
    defaultProvider: 'openai',
  },
];

export const DEFAULT_PERMISSIONS = {
  enabled: true,
  browser: true,
  files: true,
  shell: true,
  requireApprovalForShell: true,
};

export function createDefaultControl() {
  return {
    holder: 'bot',
    heldBy: null,
    requested: false,
    reason: '',
    since: new Date().toISOString(),
    transitioning: false,
    resumeSnapshotRequired: false,
  };
}

export function createDefaultFiles(computerId = 'VM-01', title = 'Agentic Computer') {
  return {
    'README.md': `# ${computerId} · ${title}\n\nOpen Computer Agent Harness workspace.\nCompatible with CopilotKit OpenBot / OpenDots computer actions.\n\n- Browser Engine: live SSRF-safe page reader + DOM ref snapshots\n- Workspace Files: sandboxed relative paths\n- Policy Gate: fail-closed permissions + approval queue + audit log\n`,
    'notes.md': `# Shared Group Notes (${computerId})\n\nUse the Agent Command Bar or Files tab to read, edit, or hand off notes between up to 20 computers on this Open Hop pad.\n`,
    'policy.json': JSON.stringify(
      {
        computerId,
        harness: 'open-hop-native',
        approvalRequired: ['exec', 'reset'],
        maxComputersPerPad: 20,
      },
      null,
      2
    ),
  };
}

/**
 * Relative-path guard adapted from CopilotKit/OpenDots computer-types.ts.
 * Prevents absolute paths, backslashes, null bytes, and path traversal.
 */
export function validateRelativePath(inputPath, { allowEmpty = false } = {}) {
  const p = String(inputPath ?? '').trim();
  if (!p) {
    if (allowEmpty) return '';
    throw Object.assign(new Error('File path is required.'), { status: 400 });
  }
  if (
    p.length > 256 ||
    p.startsWith('/') ||
    p.includes('\\') ||
    p.includes('\0') ||
    p.split('/').some((seg) => seg === '..' || seg === '.')
  ) {
    throw Object.assign(new Error('Use a clean relative workspace path without traversal.'), { status: 400 });
  }
  return p;
}

/**
 * SSRF protection adapted from CopilotKit/OpenDots browser/security.ts.
 */
function isBlockedIp(ip) {
  if (!ip) return true;
  if (net.isIPv4(ip)) {
    const parts = ip.split('.').map(Number);
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a >= 224) return true;
    return false;
  }
  if (net.isIPv6(ip)) {
    const lower = ip.toLowerCase();
    if (
      lower === '::1' ||
      lower === '::' ||
      lower.startsWith('fc') ||
      lower.startsWith('fd') ||
      lower.startsWith('fe80') ||
      lower.startsWith('::ffff:127.') ||
      lower.startsWith('::ffff:10.') ||
      lower.startsWith('::ffff:169.254.') ||
      lower.startsWith('::ffff:192.168.')
    ) {
      return true;
    }
    return false;
  }
  return true;
}

export async function validateSafePublicUrl(rawUrl) {
  let parsed;
  try {
    parsed = new URL(String(rawUrl || '').trim());
  } catch {
    throw Object.assign(new Error('Provide a valid http:// or https:// URL.'), { status: 400 });
  }
  if (!['http:', 'https:'].includes(parsed.protocol)) {
    throw Object.assign(new Error('Only http:// and https:// URLs are allowed in the browser engine.'), {
      status: 400,
    });
  }
  if (parsed.username || parsed.password) {
    throw Object.assign(new Error('URLs with embedded credentials are blocked.'), { status: 400 });
  }
  const host = parsed.hostname.toLowerCase();
  if (
    host === 'localhost' ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host === 'metadata.google.internal'
  ) {
    throw Object.assign(new Error('Local/internal network addresses are blocked by SSRF policy.'), {
      status: 403,
    });
  }
  if (net.isIP(host)) {
    if (isBlockedIp(host)) {
      throw Object.assign(new Error('Private IP addresses are blocked by SSRF policy.'), { status: 403 });
    }
    return parsed.toString();
  }
  try {
    const records = await dns.lookup(host, { all: true });
    if (!records.length || records.some((r) => isBlockedIp(r.address))) {
      throw Object.assign(new Error('Resolved host points to a private/blocked network address.'), {
        status: 403,
      });
    }
  } catch (err) {
    if (err.status) throw err;
    // Allow DNS failures to surface cleanly as fetch errors
  }
  return parsed.toString();
}

function decodeHtmlEntities(str) {
  return String(str || '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&#x27;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Extracts title, meta description, readable text, and numbered interactive DOM refs ([r1], [r2]...)
 * mirroring OpenBot/OpenDots snapshot refs so agents and humans can inspect & click live pages.
 */
export function parseHtmlToBrowserSnapshot(html, finalUrl, prevSnapshotId = 0) {
  const source = String(html || '');
  const titleMatch = source.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = decodeHtmlEntities(titleMatch ? titleMatch[1] : new URL(finalUrl).hostname).slice(0, 140);

  const metaDescMatch =
    source.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i) ||
    source.match(/<meta[^>]+content=["']([^"']+)["'][^>]+name=["']description["']/i);
  const description = decodeHtmlEntities(metaDescMatch ? metaDescMatch[1] : '').slice(0, 320);

  const refs = [];
  let refCounter = 1;

  // Capture headings
  const headingRe = /<(h1|h2|h3)[^>]*>([\s\S]*?)<\/\1>/gi;
  let m;
  while ((m = headingRe.exec(source)) && refs.length < 18) {
    const label = decodeHtmlEntities(m[2].replace(/<[^>]+>/g, '')).slice(0, 100);
    if (label) {
      refs.push({ ref: `r${refCounter++}`, role: 'heading', tag: m[1].toLowerCase(), label });
    }
  }

  // Capture links
  const linkRe = /<a[^>]+href=["']([^"'#][^"']*)["'][^>]*>([\s\S]*?)<\/a>/gi;
  const seenHref = new Set();
  while ((m = linkRe.exec(source)) && refs.length < 30) {
    const label = decodeHtmlEntities(m[2].replace(/<[^>]+>/g, '')).slice(0, 80);
    if (!label) continue;
    let resolvedHref = '';
    try {
      resolvedHref = new URL(m[1], finalUrl).toString();
    } catch {
      continue;
    }
    if (!resolvedHref.startsWith('http') || seenHref.has(resolvedHref)) continue;
    seenHref.add(resolvedHref);
    refs.push({ ref: `r${refCounter++}`, role: 'link', label, href: resolvedHref });
  }

  // Capture buttons
  const btnRe = /<button[^>]*>([\s\S]*?)<\/button>/gi;
  while ((m = btnRe.exec(source)) && refs.length < 36) {
    const label = decodeHtmlEntities(m[1].replace(/<[^>]+>/g, '')).slice(0, 60);
    if (label) {
      refs.push({ ref: `r${refCounter++}`, role: 'button', label });
    }
  }

  // Clean readable body text
  const stripped = source
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
    .replace(/<\/(p|div|li|h1|h2|h3|h4|tr|section|article|br)>/gi, '\n')
    .replace(/<[^>]+>/g, ' ');

  const lines = stripped
    .split('\n')
    .map((line) => decodeHtmlEntities(line))
    .filter((line) => line.length > 2);

  const textPreview = lines.join('\n').slice(0, 6000);

  return {
    url: finalUrl,
    title: title || finalUrl,
    description,
    snapshotId: (prevSnapshotId || 0) + 1,
    fetchedAt: Date.now(),
    textPreview: textPreview || description || `Loaded ${finalUrl}`,
    refs,
  };
}

/**
 * Live SSRF-safe web fetch (with optional OpenDots/OpenBot browser service bridge).
 */
export async function fetchLiveBrowserPage(rawUrl, prevSnapshotId = 0, { fetchImpl = fetch, env = process.env } = {}) {
  const safeUrl = await validateSafePublicUrl(rawUrl);

  // Optional bridge to a self-hosted OpenDots / OpenBot Chromium browser daemon
  if (env.BROWSER_SERVICE_URL && env.BROWSER_SECRET) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 20000);
    try {
      const upstream = await fetchImpl(`${env.BROWSER_SERVICE_URL.replace(/\/$/, '')}/browse`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${env.BROWSER_SECRET}`,
        },
        body: JSON.stringify({ url: safeUrl }),
        signal: ctrl.signal,
      });
      if (upstream.ok) {
        const data = await upstream.json();
        return {
          url: data.url || safeUrl,
          title: data.title || safeUrl,
          description: 'Rendered via self-hosted Chromium Browser Engine',
          snapshotId: (prevSnapshotId || 0) + 1,
          fetchedAt: Date.now(),
          textPreview: String(data.text || '').slice(0, 6000),
          screenshot: data.screenshot || null,
          refs: [],
          statusCode: 200,
          engine: 'playwright-bridge',
        };
      }
    } catch {
      // fall through to native serverless fetch engine
    } finally {
      clearTimeout(timer);
    }
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    const res = await fetchImpl(safeUrl, {
      method: 'GET',
      redirect: 'follow',
      signal: controller.signal,
      headers: {
        'User-Agent': 'OpenHop-AgenticComputer/1.0 (+https://open-hop.vercel.app; Robotic Discipline)',
        Accept: 'text/html,application/xhtml+xml,application/json,text/plain;q=0.9,*/*;q=0.8',
      },
    });
    const finalUrl = res.url || safeUrl;
    await validateSafePublicUrl(finalUrl);

    const contentType = String(res.headers.get('content-type') || '');
    const rawText = (await res.text()).slice(0, 450_000);

    if (contentType.includes('application/json')) {
      return {
        url: finalUrl,
        title: `JSON · ${new URL(finalUrl).hostname}`,
        description: `HTTP ${res.status} JSON response`,
        snapshotId: (prevSnapshotId || 0) + 1,
        fetchedAt: Date.now(),
        textPreview: rawText.slice(0, 6000),
        refs: [],
        statusCode: res.status,
        engine: 'open-hop-http-dom',
      };
    }

    const snap = parseHtmlToBrowserSnapshot(rawText, finalUrl, prevSnapshotId);
    return {
      ...snap,
      statusCode: res.status,
      engine: 'open-hop-http-dom',
    };
  } catch (err) {
    if (err.status) throw err;
    throw Object.assign(
      new Error(
        err.name === 'AbortError'
          ? `Browser timed out loading ${safeUrl}.`
          : `Browser could not reach ${safeUrl}: ${err.message}`
      ),
      { status: 502 }
    );
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * A sandboxed command interpreter over this computer's workspace files. It is
 * not a full OS or a VM: it recognises a fixed set of commands (pwd, ls, cat,
 * echo, mkdir, rm, date, whoami, uname, help) and nothing else. Anything a real
 * shell would do beyond that is reported as unsupported rather than simulated.
 */
export function runSandboxedShell(command, thread) {
  const raw = String(command || '').trim();
  if (!raw) throw Object.assign(new Error('Shell command is required.'), { status: 400 });
  const files = thread.files || {};
  const tokens = raw.match(/(?:[^\s"']+|"[^"]*"|'[^']*')+/g) || [];
  const cmd = (tokens[0] || '').toLowerCase();
  const args = tokens.slice(1).map((a) => a.replace(/^["']|["']$/g, ''));

  if (cmd === 'pwd') {
    return { exitCode: 0, stdout: `/workspace/${(thread.computerId || 'vm-01').toLowerCase()}` };
  }
  if (cmd === 'whoami') {
    return { exitCode: 0, stdout: `${(thread.computerId || 'vm-01').toLowerCase()}-agent (${thread.harnessId || 'open-hop-native'})` };
  }
  if (cmd === 'uname') {
    return { exitCode: 0, stdout: 'open-hop-sandbox 1 (command interpreter, not a virtual machine)' };
  }
  if (cmd === 'date') {
    return { exitCode: 0, stdout: new Date().toISOString() };
  }
  if (cmd === 'echo') {
    return { exitCode: 0, stdout: args.join(' ') };
  }
  if (cmd === 'ls' || cmd === 'dir') {
    const names = Object.keys(files).sort();
    const lines = names.map((n) => `${String(files[n].length).padStart(6, ' ')} B  ${n}`);
    return { exitCode: 0, stdout: lines.length ? lines.join('\n') : '(empty workspace)' };
  }
  if (cmd === 'cat' || cmd === 'head') {
    const p = validateRelativePath(args[0] || '');
    if (!(p in files)) return { exitCode: 1, stdout: `cat: ${p}: No such file in workspace` };
    const content = cmd === 'head' ? files[p].split('\n').slice(0, 12).join('\n') : files[p];
    return { exitCode: 0, stdout: content };
  }
  if (cmd === 'wc') {
    const p = validateRelativePath(args[0] || '');
    if (!(p in files)) return { exitCode: 1, stdout: `wc: ${p}: No such file` };
    const text = files[p];
    const lines = text.split('\n').length;
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    return { exitCode: 0, stdout: `${lines} lines, ${words} words, ${text.length} bytes  ${p}` };
  }
  if (cmd === 'grep') {
    const needle = (args[0] || '').toLowerCase();
    if (!needle) return { exitCode: 1, stdout: 'usage: grep <pattern> [file]' };
    const targets = args[1] ? [validateRelativePath(args[1])] : Object.keys(files);
    const hits = [];
    for (const name of targets) {
      const text = files[name];
      if (!text) continue;
      text.split('\n').forEach((line, idx) => {
        if (line.toLowerCase().includes(needle)) hits.push(`${name}:${idx + 1}: ${line}`);
      });
    }
    return { exitCode: hits.length ? 0 : 1, stdout: hits.length ? hits.join('\n') : '(no matches)' };
  }
  if (cmd === 'touch') {
    const p = validateRelativePath(args[0] || '');
    if (!(p in files)) files[p] = '';
    return { exitCode: 0, stdout: `Created ${p}`, mutatedFiles: true };
  }
  if (cmd === 'rm') {
    const p = validateRelativePath(args[0] || '');
    if (!(p in files)) return { exitCode: 1, stdout: `rm: ${p}: No such file` };
    delete files[p];
    return { exitCode: 0, stdout: `Removed ${p}`, mutatedFiles: true };
  }
  if (cmd === 'status' || cmd === 'info') {
    return {
      exitCode: 0,
      stdout: JSON.stringify(
        {
          computerId: thread.computerId,
          harness: thread.harnessId || 'open-hop-native',
          state: thread.computerState || 'running',
          holder: thread.control?.holder || 'bot',
          browserUrl: thread.browser?.url || thread.contextUrl,
          files: Object.keys(files).length,
        },
        null,
        2
      ),
    };
  }
  if (cmd === 'help') {
    return {
      exitCode: 0,
      stdout: 'Available workspace commands: ls, cat <file>, head <file>, wc <file>, grep <term> [file], touch <file>, rm <file>, echo <text>, pwd, whoami, uname, date, status',
    };
  }

  return {
    exitCode: 127,
    stdout: `[sandbox] Unsupported command: "${raw}". Nothing ran. This workspace shell understands: ls, cat <file>, head <file>, wc <file>, grep <term> [file], touch <file>, rm <file>, echo <text>, pwd, whoami, uname, date, status, help.`,
  };
}

/**
 * Masks tokens/passwords in approval previews (from OpenBot approvals.yaml spec).
 */
export function maskSensitivePreview(input) {
  const str = typeof input === 'string' ? input : JSON.stringify(input ?? {});
  return str
    .replace(/(sk-[a-zA-Z0-9_-]{8,}|ghp_[a-zA-Z0-9]{8,}|Bearer\s+[a-zA-Z0-9._-]{8,})/gi, '[REDACTED]')
    .replace(/("?(?:password|secret|token|apiKey)"?\s*:\s*)"[^"]+"/gi, '$1"[REDACTED]"')
    .slice(0, 220);
}

/**
 * Fail-closed policy check mirroring OpenBot/OpenDots governance.
 */
export function checkActionPermission(thread, action, actor = 'agent') {
  const perms = { ...DEFAULT_PERMISSIONS, ...(thread.permissions || {}) };
  if (!perms.enabled) {
    throw Object.assign(new Error('Computer permission is disabled.'), { status: 403 });
  }
  if ((thread.computerState || 'running') === 'stopped') {
    throw Object.assign(new Error(`Start ${thread.computerId || 'this computer'} first.`), { status: 409 });
  }

  const browserActions = new Set(['navigate', 'read', 'snapshot', 'click', 'type', 'scroll']);
  const fileActions = new Set(['files_list', 'files_read', 'files_write']);
  const shellActions = new Set(['exec']);

  if (browserActions.has(action) && !perms.browser) {
    throw Object.assign(new Error('Browser engine permission is disabled for this computer.'), { status: 403 });
  }
  if (fileActions.has(action) && !perms.files) {
    throw Object.assign(new Error('Workspace files permission is disabled for this computer.'), { status: 403 });
  }
  if (shellActions.has(action) && !perms.shell) {
    throw Object.assign(new Error('Shell execution permission is disabled for this computer.'), { status: 403 });
  }

  // OpenBot rule: never bypass human takeover
  if (actor === 'agent' && thread.control?.holder === 'human') {
    throw Object.assign(
      new Error(
        `Human (@${thread.control.heldBy || 'owner'}) currently holds control of ${thread.computerId || 'this computer'}. Release control before running agent actions.`
      ),
      { status: 409 }
    );
  }

  // Fail-closed Approval Gate for sensitive actions when requested by an agent
  if (actor === 'agent') {
    if (action === 'exec' && perms.requireApprovalForShell) {
      return {
        requiresApproval: true,
        reason: `Shell execution on ${thread.computerId || 'VM'} requires human approval under the OpenBot policy gate.`,
      };
    }
    if (action === 'files_write' && String(thread.lastWritePath || '').endsWith('policy.json')) {
      return {
        requiresApproval: true,
        reason: 'Editing policy.json requires explicit human approval.',
      };
    }
  }

  return { requiresApproval: false };
}

/**
 * Parses a natural-language prompt into concrete OpenBot/OpenDots computer tool calls.
 * When a real LLM provider key (OPENAI_API_KEY / ANTHROPIC_API_KEY / GOOGLE_API_KEY) is present,
 * uses the live model to plan tool calls; otherwise uses our fast deterministic planner so
 * every prompt genuinely drives the browser, workspace files, shell, and handoffs out of the box!
 */
const SHELL_COMMANDS = /^(?:pwd|ls|dir|cat|head|tail|wc|grep|touch|rm|echo|whoami|uname|date|status|help|node|npm|npx|git|sh|bash|python3?)\b/i;

/** True when the text starts with a command this workspace shell knows. */
export function looksLikeShell(text) {
  return SHELL_COMMANDS.test(String(text || '').trim());
}

export async function planAgentToolCalls({ command, thread, peerComputers = [], env = process.env, fetchImpl = fetch }) {
  const clean = String(command || '').trim();
  const providerCfg = detectConfiguredProvider(env);

  if (providerCfg) {
    try {
      const plan = await callLivePlannerModel({ providerCfg, command: clean, thread, peerComputers, fetchImpl });
      if (plan && Array.isArray(plan.steps) && plan.steps.length) {
        return { ...plan, engine: `live-ai:${providerCfg.provider}` };
      }
    } catch {
      // Fall back smoothly to deterministic local tool planner
    }
  }

  const steps = [];
  const urlMatch = clean.match(/https?:\/\/[^\s"'<>]+/i);
  const bareDomainMatch = !urlMatch && clean.match(/\b([a-z0-9-]+\.(?:com|org|dev|io|app|ai|bot|net)(?:\/[^\s]*)?)\b/i);

  if (urlMatch || bareDomainMatch) {
    const targetUrl = urlMatch ? urlMatch[0] : `https://${bareDomainMatch[1]}`;
    steps.push({ action: 'navigate', input: { url: targetUrl } });
  }

  const writeMatch = clean.match(/(?:write|create|save)\s+(?:file\s+)?([a-z0-9._/-]+\.[a-z0-9]+)\s*(?::|with|->)\s*([\s\S]+)/i);
  if (writeMatch) {
    steps.push({
      action: 'files_write',
      input: { path: writeMatch[1].trim(), contents: writeMatch[2].trim() },
    });
  }

  const readMatch = clean.match(/(?:read|open|show)\s+(?:file\s+)?([a-z0-9._/-]+\.(?:md|txt|json|js|ts|css|html))/i);
  if (readMatch && !writeMatch) {
    steps.push({ action: 'files_read', input: { path: readMatch[1].trim() } });
  }

  if (/\b(list files|ls|files|workspace)\b/i.test(clean) && !writeMatch && !readMatch) {
    steps.push({ action: 'files_list', input: { path: '' } });
  }

  const clickRefMatch = clean.match(/\bclick\s+(r\d+)\b/i);
  if (clickRefMatch) {
    steps.push({
      action: 'click',
      input: { ref: clickRefMatch[1].toLowerCase(), snapshotId: thread.browser?.snapshotId || 1 },
    });
  }

  const shellMatch = clean.match(/^(?:run|exec|shell|\$)\s+(.+)$/i);
  if (shellMatch && !urlMatch) {
    steps.push({ action: 'exec', input: { command: shellMatch[1].trim() } });
  } else if (!urlMatch && !steps.length && looksLikeShell(clean)) {
    // A bare command ("pwd", "ls notes.md") is a shell request, not a note to write.
    steps.push({ action: 'exec', input: { command: clean } });
  }

  if (/\b(snapshot|inspect|scan|audit|links)\b/i.test(clean) && !steps.length) {
    steps.push({ action: 'snapshot', input: {} });
  }

  // Nothing matched. Never invent an unrelated write so the desk looks busy:
  // return an empty plan and let the caller report that nothing safe matched.
  // Free-form tasks need a provider key, which the reply says plainly.

  return {
    engine: 'open-hop-agent-runtime',
    summary: `Planned ${steps.length} computer action${steps.length === 1 ? '' : 's'} for "${clean.slice(0, 72)}"`,
    steps,
  };
}

async function callLivePlannerModel({ providerCfg, command, thread, peerComputers, fetchImpl }) {
  const sys = `You are an OpenBot-compatible Agentic Computer planner inside Open Hop.
Return STRICT JSON: {"summary": "short 1-line summary", "steps": [{"action": "...", "input": {...}}]}.
Allowed actions:
- navigate: {"url": "https://..."}
- snapshot: {}
- read: {}
- click: {"ref": "r1", "snapshotId": 1}
- files_list: {"path": ""}
- files_read: {"path": "notes.md"}
- files_write: {"path": "notes.md", "contents": "...", "append": false}
- exec: {"command": "ls"}
Keep to 1-2 concrete steps. Current computer: ${thread.computerId} (${thread.title}), current URL: ${thread.browser?.url || thread.contextUrl || 'none'}, files: ${Object.keys(thread.files || {}).join(', ')}, peer VMs: ${peerComputers.map((p) => p.computerId).join(', ')}.`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 14000);
  try {
    let rawText = '';
    if (providerCfg.provider === 'openai') {
      const res = await fetchImpl('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${providerCfg.apiKey}`,
        },
        body: JSON.stringify({
          model: providerCfg.model,
          temperature: 0.2,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: sys },
            { role: 'user', content: command },
          ],
        }),
      });
      if (!res.ok) throw new Error(`OpenAI ${res.status}`);
      const d = await res.json();
      rawText = d.choices?.[0]?.message?.content || '';
    } else if (providerCfg.provider === 'anthropic') {
      const res = await fetchImpl('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': providerCfg.apiKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: providerCfg.model,
          max_tokens: 600,
          system: sys,
          messages: [{ role: 'user', content: command }],
        }),
      });
      if (!res.ok) throw new Error(`Anthropic ${res.status}`);
      const d = await res.json();
      rawText = d.content?.find((b) => b.type === 'text')?.text || '';
    } else if (providerCfg.provider === 'google') {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        providerCfg.model
      )}:generateContent?key=${encodeURIComponent(providerCfg.apiKey)}`;
      const res = await fetchImpl(url, {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: `${sys}\n\nUSER: ${command}` }] }],
          generationConfig: { temperature: 0.2, responseMimeType: 'application/json' },
        }),
      });
      if (!res.ok) throw new Error(`Gemini ${res.status}`);
      const d = await res.json();
      rawText = d.candidates?.[0]?.content?.parts?.[0]?.text || '';
    }
    const match = rawText.match(/\{[\s\S]*\}/);
    if (!match) return null;
    return JSON.parse(match[0]);
  } finally {
    clearTimeout(timeout);
  }
}

export function createAuditEntry({ computerId, threadId, action, actor, outcome, detail }) {
  return {
    id: `aud-${crypto.randomUUID().slice(0, 8)}`,
    computerId: computerId || 'PAD',
    threadId: threadId || null,
    action: String(action || 'event'),
    actor: String(actor || 'system'),
    outcome: outcome || 'succeeded',
    detail: maskSensitivePreview(detail || ''),
    createdAt: Date.now(),
  };
}
