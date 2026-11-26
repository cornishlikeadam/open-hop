#!/usr/bin/env node
// Regenerates docs/codemap/codemap.lock: a deterministic, sorted list of the
// source files the codemap covers, the module that owns each one, and a
// SHA-256 of its contents. The next review compares two locks to list
// added, removed, moved and changed modules.
//
//   node docs/codemap/build-lock.mjs            write the lock
//   node docs/codemap/build-lock.mjs --diff     compare the checkout with the existing lock
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const LOCK = path.join(ROOT, 'docs/codemap/codemap.lock');
const SCHEMA = 'open-hop-codemap-lock/1';

// Owning module for each path. First match wins; ids match the nodes in codemap.html.
const OWNERS = [
  ['src/App.jsx', 'app-shell'],
  ['src/main.jsx', 'app-shell'],
  ['src/components/StrangerModePanel.jsx', 'app-shell'],
  ['index.html', 'app-shell'],
  ['src/styles/', 'app-shell'],
  ['src/components/PadCanvas.jsx', 'pad-canvas'],
  ['src/components/RichText.jsx', 'pad-canvas'],
  ['src/components/StudyRoomWorkspace.jsx', 'study-room'],
  ['src/components/PanelShell.jsx', 'study-room'],
  ['src/components/ThreadSplitModal.jsx', 'box-workstation'],
  ['src/components/ContextStage.jsx', 'box-workstation'],
  ['src/components/RealTerminal.jsx', 'box-workstation'],
  ['src/components/ProfileModal.jsx', 'profiles'],
  ['src/components/HopLabView.jsx', 'hop-lab'],
  ['src/components/AboutView.jsx', 'about'],
  ['src/components/DesignOverlay.jsx', 'studio'],
  ['src/lib/api.js', 'api-client'],
  ['src/lib/supabase.js', 'realtime'],
  ['src/lib/voiceRtc.js', 'voice-mesh'],
  ['server/index.mjs', 'http-router'],
  ['server/dev.mjs', 'http-router'],
  ['server/crypto.mjs', 'http-router'],
  ['api/', 'http-router'],
  ['vercel.json', 'http-router'],
  ['vite.config.js', 'http-router'],
  ['server/store.mjs', 'board-store'],
  ['server/study-rooms.mjs', 'room-manager'],
  ['server/ai-orchestrator.mjs', 'ai-engine'],
  ['server/tab-ai.mjs', 'ai-engine'],
  ['server/env.mjs', 'ai-engine'],
  ['server/generator.mjs', 'ai-engine'],
  ['server/computer-runtime.mjs', 'computer-runtime'],
  ['server/local-library.mjs', 'local-library'],
  ['public/local-library/', 'local-library'],
  ['supabase/', 'supabase'],
  ['tests/', 'tests'],
  ['package.json', 'tooling'],
  ['package-lock.json', 'tooling'],
  ['docs/PRODUCT_VISION.md', 'docs'],
  ['README.md', 'docs'],
  ['.env.example', 'tooling'],
];

// Generated, vendored, cached, local-state and codemap output paths never enter the lock.
const EXCLUDE = [/^node_modules\//, /^dist\//, /^data\//, /^\.git\//, /^\.vercel\//, /^\.hallmark\//, /^\.agents\//, /^\.claude\//, /^docs\/codemap\//, /^preview-.*\.png$/, /(^|\/)\.DS_Store$/];

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const abs = path.join(dir, entry.name);
    const rel = path.relative(ROOT, abs).split(path.sep).join('/');
    if (EXCLUDE.some((re) => re.test(rel + (entry.isDirectory() ? '/' : '')))) continue;
    if (entry.isDirectory()) walk(abs, out);
    else out.push(rel);
  }
  return out;
}

function owner(rel) {
  const hit = OWNERS.find(([prefix]) => (prefix.endsWith('/') ? rel.startsWith(prefix) : rel === prefix));
  return hit ? hit[1] : null;
}

function revision() {
  try {
    const head = execSync('git rev-parse HEAD', { cwd: ROOT, encoding: 'utf8' }).trim();
    const dirty = execSync('git status --porcelain -- src server api supabase tests public index.html vercel.json vite.config.js package.json', { cwd: ROOT, encoding: 'utf8' }).trim();
    return { commit: head, sourceTreeClean: dirty.length === 0 };
  } catch {
    return { commit: null, sourceTreeClean: null };
  }
}

function build() {
  const files = walk(ROOT)
    .map((rel) => ({ rel, module: owner(rel) }))
    .filter((f) => f.module)
    .sort((a, b) => (a.rel < b.rel ? -1 : a.rel > b.rel ? 1 : 0))
    .map(({ rel, module }) => {
      const buf = fs.readFileSync(path.join(ROOT, rel));
      return { path: rel, module, sha256: crypto.createHash('sha256').update(buf).digest('hex'), bytes: buf.length };
    });
  const modules = {};
  const hashOf = new Map(files.map((f) => [f.path, f.sha256]));
  for (const f of files) {
    (modules[f.module] ||= { files: [], digest: '' }).files.push(f.path);
  }
  for (const m of Object.values(modules)) {
    const h = crypto.createHash('sha256');
    for (const p of m.files) h.update(`${p}\0${hashOf.get(p)}\n`);
    m.digest = h.digest('hex');
  }
  const sortedModules = Object.fromEntries(Object.keys(modules).sort().map((k) => [k, modules[k]]));
  return { schema: SCHEMA, revision: revision(), modules: sortedModules, files };
}

function diff(prev, next) {
  const prevFiles = new Map(prev.files.map((f) => [f.path, f]));
  const nextFiles = new Map(next.files.map((f) => [f.path, f]));
  const byHash = new Map(prev.files.map((f) => [f.sha256, f.path]));
  const added = [], removed = [], changed = [], moved = [];
  for (const [p, f] of nextFiles) {
    const old = prevFiles.get(p);
    if (!old) {
      const from = byHash.get(f.sha256);
      if (from && !nextFiles.has(from)) moved.push(`${from} -> ${p}`);
      else added.push(p);
    } else if (old.sha256 !== f.sha256) changed.push(p);
  }
  for (const p of prevFiles.keys()) if (!nextFiles.has(p) && !moved.some((m) => m.startsWith(`${p} ->`))) removed.push(p);
  const modulesChanged = Object.keys({ ...prev.modules, ...next.modules })
    .filter((id) => prev.modules[id]?.digest !== next.modules[id]?.digest)
    .sort();
  return { modulesChanged, added, removed, moved, changed };
}

const next = build();
if (process.argv.includes('--diff')) {
  if (!fs.existsSync(LOCK)) {
    console.log('No previous codemap.lock: this checkout is the baseline.');
  } else {
    const prev = JSON.parse(fs.readFileSync(LOCK, 'utf8'));
    if (prev.schema !== SCHEMA) console.log(`Previous lock uses schema ${prev.schema}; comparing files only.`);
    console.log(JSON.stringify(diff(prev, next), null, 2));
  }
} else {
  fs.writeFileSync(LOCK, `${JSON.stringify(next, null, 2)}\n`);
  console.log(`wrote ${path.relative(ROOT, LOCK)}: ${next.files.length} files in ${Object.keys(next.modules).length} modules`);
}
