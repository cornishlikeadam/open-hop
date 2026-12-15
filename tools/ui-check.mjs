#!/usr/bin/env node
// ui-check.mjs — the per-run check behind [SHIP].
// Loads a URL at a phone and a desktop size, runs the same checks every time, saves screenshots,
// prints a PASS/FAIL table and exits 1 on any FAIL.
//
// Setup once:  npm i -D playwright && npx playwright install chromium
// Usage:
//   node tools/ui-check.mjs --url http://localhost:5173 --name pad --out shots
//   node tools/ui-check.mjs --url http://localhost:5173 --name rooms --steps '[{"click":"Menu","mobileOnly":true},{"click":"Rooms"}]'   (mobileOnly / desktopOnly skip a step at the other size)
// Options:
//   --allow-x ".pad-scroller"   CSS selector of a scroller that is ALLOWED to scroll sideways (for example a map that pans sideways on phones)
//   --chrome "header,.dock"     selectors counted as app chrome for the overlap check (default: every fixed/sticky element)
//   --compare-desktop base.json  compare desktop metrics with a saved baseline ([KEEP-DESKTOP]); --save-baseline writes one
//   --allow-writes              let POST/PUT/DELETE to /api through (default: blocked, so a check can never edit real data)
//   --mobile-width 320 --mobile-height 640   other phone sizes (default 390x844); landscape: --mobile-width 844 --mobile-height 390
//   --color-scheme dark         emulate prefers-color-scheme: dark (for in-app toggles use --steps)
//   --wait 1500                 extra ms to wait after load/steps
//   --mobile-only-fail tap,overlap   metrics that FAIL (not just WARN) on phone. default: overflow,overlap,tap
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > -1 ? (process.argv[i + 1]?.startsWith('--') || process.argv[i + 1] === undefined ? true : process.argv[i + 1]) : d; };
const url = arg('url'); if (!url) { console.error('need --url'); process.exit(2); }
const name = arg('name', 'screen'); const out = arg('out', '.ui-shots');
const steps = JSON.parse(arg('steps', '[]')); const allowX = arg('allow-x', ''); const chromeSel = arg('chrome', '');
const wait = +arg('wait', 1500); const failSet = new Set(String(arg('mobile-only-fail', 'overflow,overlap,tap')).split(','));
const baselineFile = arg('compare-desktop', ''); const saveBaseline = arg('save-baseline', false);
fs.mkdirSync(out, { recursive: true });

const mw = +arg('mobile-width', 390), mh = +arg('mobile-height', 844); const scheme = arg('color-scheme', 'light');
const VPS = [
  { key: 'mobile', width: mw, height: mh, mobile: true, dpr: 2 },
  { key: 'desktop', width: 1440, height: 900, mobile: false, dpr: 1 },
];

function measure({ allowX, chromeSel, coarse }) {
  const vw = innerWidth, vh = innerHeight;
  const vis = (e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity !== 0; };
  const label = (e) => (e.getAttribute('aria-label') || e.innerText || e.title || e.className?.toString() || e.tagName).trim().replace(/\s+/g, ' ').slice(0, 32);
  const all = [...document.querySelectorAll('*')];
  const inAllowed = (e) => allowX && e.closest(allowX);
  // 1. sideways overflow of the page itself (and any visible element poking out of the viewport, outside an allowed scroller)
  const docOverflow = document.documentElement.scrollWidth - vw;
  const poking = all.filter(e => vis(e) && !inAllowed(e) && getComputedStyle(e).position !== 'fixed' && !e.closest('svg') && !(e.closest('[style*="overflow"]'))).filter(e => { const r = e.getBoundingClientRect(); return r.right > vw + 2 || r.left < -2; })
    .filter(e => { let p = e.parentElement; while (p && p !== document.body) { const o = getComputedStyle(p).overflowX; if (/(auto|scroll|hidden|clip)/.test(o)) return false; p = p.parentElement; } return true; })
    .slice(0, 6).map(e => label(e) + ' right=' + Math.round(e.getBoundingClientRect().right));
  // 2. overlapping chrome (fixed/sticky elements that intersect each other)
  let chrome = chromeSel ? [...document.querySelectorAll(chromeSel)] : all.filter(e => ['fixed', 'sticky'].includes(getComputedStyle(e).position));
  chrome = chrome.filter(vis).filter(e => !chrome.some(o => o !== e && o.contains(e)));
  // An open dialog/sheet and its backdrop legitimately cover the bars behind them: skip pairs that involve one.
  const isModal = (e) => e.matches('dialog,[role=dialog],[aria-modal=true]') || (e.getBoundingClientRect().width * e.getBoundingClientRect().height > 0.9 * vw * vh) || !!e.closest('dialog,[role=dialog],[aria-modal=true]');
  const overlaps = [];
  for (let i = 0; i < chrome.length; i++) for (let j = i + 1; j < chrome.length; j++) {
    const a = chrome[i].getBoundingClientRect(), b = chrome[j].getBoundingClientRect();
    const w = Math.min(a.right, b.right) - Math.max(a.left, b.left), h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    if (w > 4 && h > 4 && !isModal(chrome[i]) && !isModal(chrome[j]) && !chrome[i].contains(chrome[j]) && !chrome[j].contains(chrome[i])) overlaps.push(label(chrome[i]) + '  x  ' + label(chrome[j]) + ' (' + Math.round(w) + 'x' + Math.round(h) + 'px)');
  }
  // 3. tap targets
  const ctl = [...document.querySelectorAll('a[href],button,input:not([type=hidden]),select,textarea,[role=button],[role=tab],[role=menuitem]')].filter(vis);
  const min = coarse ? 44 : 24;
  const small = ctl.filter(e => { const r = e.getBoundingClientRect(); if (r.right < 0 || r.bottom < 0 || r.left > vw || r.top > vh * 6) return false; if (e.matches('a') && e.closest('p,li') && !e.closest('nav')) return false; return r.width < min || r.height < min; })
    .filter(e => !(e.id === 'skip' || /skip/i.test(label(e)))).slice(0, 200);
  // 4. controls covered by something that is not themselves (only controls inside the viewport)
  const covered = ctl.filter(e => { const r = e.getBoundingClientRect(); const x = r.left + r.width / 2, y = r.top + r.height / 2; if (x < 0 || y < 0 || x > vw || y > vh) return false; const t = document.elementFromPoint(x, y); return t && t !== e && !e.contains(t) && !t.contains(e); })
    .slice(0, 8).map(e => label(e) + ' covered by ' + label(document.elementFromPoint(e.getBoundingClientRect().left + e.getBoundingClientRect().width / 2, e.getBoundingClientRect().top + e.getBoundingClientRect().height / 2)));
  // 5. nested scrollers (scroll traps)
  const scrollers = all.filter(e => { const cs = getComputedStyle(e); return e !== document.body && e !== document.documentElement && /(auto|scroll)/.test(cs.overflowY) && e.scrollHeight > e.clientHeight + 4 && vis(e); }).map(e => label(e) + ' ' + e.clientHeight + '/' + e.scrollHeight);
  // 6. type scale + text under 12px
  const sizes = {}; all.forEach(e => { if ([...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && vis(e)) { const s = Math.round(parseFloat(getComputedStyle(e).fontSize)); sizes[s] = (sizes[s] || 0) + 1; } });
  const tiny = Object.entries(sizes).filter(([s]) => +s < 12).reduce((n, [, c]) => n + c, 0);
  const inline = all.filter(e => e.getAttribute('style') && vis(e)).length;
  const topChrome = all.filter(e => ['fixed','sticky'].includes(getComputedStyle(e).position) && vis(e) && e.getBoundingClientRect().top <= 4 && e.getBoundingClientRect().width > vw * 0.6).reduce((h, e) => Math.max(h, Math.round(e.getBoundingClientRect().bottom)), 0);
  return { docOverflow, poking, overlaps, smallCount: small.length, small: small.slice(0, 10).map(e => label(e) + ' ' + Math.round(e.getBoundingClientRect().width) + 'x' + Math.round(e.getBoundingClientRect().height)), covered, scrollers, sizes, distinctSizes: Object.keys(sizes).length, tiny, inline, pageHeight: document.documentElement.scrollHeight, dom: all.length, topChrome };
}

const vhOf = (v) => v.height;
const browser = await chromium.launch();
const report = {}; let failed = false;
for (const v of VPS) {
  const ctx = await browser.newContext({ viewport: { width: v.width, height: v.height }, isMobile: v.mobile, hasTouch: v.mobile, deviceScaleFactor: v.dpr, colorScheme: scheme });
  const page = await ctx.newPage(); const errs = [];
  // safety: the check only reads. Any write to the app's own /api is blocked unless --allow-writes is passed.
  if (!arg('allow-writes', false)) await page.route('**/api/**', r => (['GET', 'HEAD'].includes(r.request().method()) ? r.continue() : r.abort()));
  page.on('pageerror', e => errs.push(e.message.slice(0, 140))); page.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 140)); });
  await page.goto(url, { waitUntil: 'networkidle', timeout: 60000 }).catch(e => errs.push('goto: ' + e.message.slice(0, 80)));
  await page.waitForTimeout(800);
  for (const s of steps) {
    if ((s.mobileOnly && !v.mobile) || (s.desktopOnly && v.mobile)) continue;
    try {
      if (s.click) { const loc = page.getByRole('button', { name: s.click, exact: !!s.exact }).or(page.getByRole('link', { name: s.click })).or(page.getByRole('tab', { name: s.click })).first(); await loc.click({ timeout: 4000 }); }
      if (s.press) await page.keyboard.press(s.press);
      if (s.wait) await page.waitForTimeout(s.wait);
      await page.waitForTimeout(500);
    } catch (e) { errs.push('step ' + JSON.stringify(s) + ' failed: ' + e.message.split('\n')[0].slice(0, 80)); }
  }
  await page.waitForTimeout(wait);
  await page.screenshot({ path: path.join(out, name + '-' + v.key + '.png') });
  const m = await page.evaluate(measure, { allowX, chromeSel, coarse: v.mobile });
  m.errors = errs.filter(e => !/favicon|WebSocket|Realtime/i.test(e)).slice(0, 5);
  await ctx.close();
  // verdicts
  const checks = [];
  const mk = (id, ok, detail, severity = 'FAIL') => checks.push({ id, status: ok ? 'PASS' : (severity === 'FAIL' && (v.key === 'mobile' ? failSet.has(id) : id === 'overflow') ? 'FAIL' : 'WARN'), detail });
  mk('overflow', m.docOverflow <= 1 && m.poking.length === 0, m.docOverflow > 1 ? 'page is ' + m.docOverflow + 'px wider than the screen' : m.poking.join('; '));
  mk('overlap', m.overlaps.length === 0, m.overlaps.join(' | '));
  mk('tap', m.smallCount === 0, m.smallCount + ' controls under ' + (v.mobile ? 44 : 24) + 'px: ' + m.small.slice(0, 4).join(', '));
  mk('covered', m.covered.length === 0, m.covered.slice(0, 3).join(' | '), 'WARN');
  mk('scroll-traps', v.mobile ? m.scrollers.length <= 1 : true, m.scrollers.slice(0, 3).join(' | '), 'WARN');
  mk('type-scale', m.distinctSizes <= 9 && m.tiny === 0, m.distinctSizes + ' font sizes, ' + m.tiny + ' text nodes under 12px', 'WARN');
  if (v.mobile) { mk('top-chrome', m.topChrome <= vhOf(v) * 0.12, 'sticky top bar is ' + m.topChrome + 'px tall (limit ' + Math.round(vhOf(v) * 0.12) + 'px = 12% of the screen)', 'WARN'); mk('length', m.pageHeight <= v.height * 5, 'page is ' + (m.pageHeight / v.height).toFixed(1) + ' screens tall (limit 5)', 'WARN'); }
  mk('console', m.errors.length === 0, m.errors.join(' | '), 'WARN');
  report[v.key] = { metrics: m, checks };
  if (checks.some(c => c.status === 'FAIL')) failed = true;
}
await browser.close();

if (baselineFile && !saveBaseline && fs.existsSync(baselineFile)) {
  const b = JSON.parse(fs.readFileSync(baselineFile, 'utf8')).desktop; const d = report.desktop.metrics;
  const drift = [];
  if (Math.abs(d.pageHeight - b.pageHeight) > b.pageHeight * 0.05) drift.push('page height ' + b.pageHeight + ' -> ' + d.pageHeight);
  if (Math.abs(d.dom - b.dom) > b.dom * 0.1) drift.push('DOM size ' + b.dom + ' -> ' + d.dom);
  if (d.overlaps.length > b.overlaps.length) drift.push('new overlaps on desktop');
  if (d.docOverflow > 1 && b.docOverflow <= 1) drift.push('new sideways overflow on desktop');
  report.desktopRegression = drift; if (drift.length) failed = true;
}
if (saveBaseline) fs.writeFileSync(typeof saveBaseline === 'string' ? saveBaseline : path.join(out, name + '-baseline.json'), JSON.stringify(report, null, 1));
fs.writeFileSync(path.join(out, name + '-report.json'), JSON.stringify(report, null, 1));
for (const k of Object.keys(report)) { if (k === 'desktopRegression') continue; console.log('\n== ' + name + ' @ ' + k); for (const c of report[k].checks) console.log('  ' + c.status.padEnd(5) + c.id.padEnd(13) + (c.detail || '')); }
if (report.desktopRegression) console.log('\n== desktop vs baseline: ' + (report.desktopRegression.length ? 'FAIL ' + report.desktopRegression.join('; ') : 'PASS'));
console.log('\nRESULT: ' + (failed ? 'FAIL — do not [SHIP]' : 'PASS — ok to [SHIP]') + '   screenshots: ' + out);
process.exit(failed ? 1 : 0);
