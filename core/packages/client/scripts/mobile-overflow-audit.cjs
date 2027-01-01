#!/usr/bin/env node
/*
 * mobile-overflow-audit.cjs — headless 390px sweep that flags horizontal overflow.
 *
 * WHY THIS EXISTS
 *   Mobile horizontal overflow ("溢出") has several unrelated causes — a fixed-width
 *   control that can't shrink inside a squeezed flex column, a JS-positioned dot that
 *   escapes a fixed-size bar, a data table whose min-content exceeds the viewport.
 *   No static lint catches all three. This loads each route in an emulated narrow
 *   viewport and MEASURES: (a) document-level horizontal scroll, and (b) any static
 *   element whose box pokes out of its (non-scrolling) parent. Empirical, not guessed.
 *
 *   The tests/no-fixed-width-dropdown-root.test.ts CI ratchet catches the ONE static
 *   sub-case (dropdown root with a fixed px width, no max-width) for free on every push;
 *   this script is the on-demand full-coverage complement. Run it after any responsive /
 *   filter-bar / table / picker change, or when a page "溢出 on mobile" is reported.
 *
 *   Static boxes aren't the whole story: anchored dropdown panels (position:absolute,
 *   left:0 under a trigger) only exist while OPEN, so the static pass can't see them —
 *   issue #29 (homepage pickers clipped at the right edge on phones) shipped despite a
 *   clean static audit. The POPUP PASS clicks every visible [aria-haspopup] /
 *   [aria-expanded] trigger and re-measures: any absolute/fixed element newly poking
 *   past the viewport edge is flagged. Fix = hooks/usePanelClamp on the panel.
 *
 * USAGE  (dev server must be up at --base, default http://127.0.0.1:3000)
 *   node packages/client/scripts/mobile-overflow-audit.cjs                # default route list
 *   node packages/client/scripts/mobile-overflow-audit.cjs /zh/wca/results /zh/timer
 *   node packages/client/scripts/mobile-overflow-audit.cjs --base http://127.0.0.1:3000 --width 360
 *   pnpm -F @cuberoot/client audit:overflow                               # via package script
 *
 *   pnpm -F @cuberoot/client audit:overflow --english --no-popup
 *   node packages/client/scripts/mobile-overflow-audit.cjs --english /alg/3x3 /dev
 *
 * FLAGS
 *   --english      English routes at 1024 and 1366px, with per-word line checks.
 *                  Explicit paths and --width override these defaults.
 *   --base <url>   dev origin           (default http://127.0.0.1:3000)
 *   --width <px>   viewport width       (default 390 — common small phone)
 *   --wait <ms>    settle per page      (default 700)
 *   --no-popup     skip the popup pass  (static boxes only, faster)
 *   positional args = explicit routes to check (overrides the default list)
 *
 * EXIT CODE  non-zero if any page shows real overflow (usable as a gate).
 *
 * NOTE: per global rules, ad-hoc chromium launches must kill WebRTC first; this loads
 * ~/.codex/bin/pw-no-webrtc.cjs and calls disableWebRTC(ctx) before newPage() (same
 * kill the Playwright MCP applies). Helper is user-machine-local; warns + continues if absent.
 */
const os = require('os');
const path = require('path');

let pw;
try { pw = require('@playwright/test'); }
catch { pw = require('playwright'); }
const { chromium } = pw;

let disableWebRTC = async (ctx) => ctx.addInitScript(() => {
  window.RTCPeerConnection = window.webkitRTCPeerConnection = undefined;
});
try {
  ({ disableWebRTC } = require(path.join(os.homedir(), '.codex', 'bin', 'pw-no-webrtc.cjs')));
} catch {
  console.warn('[warn] pw-no-webrtc helper not found; using the in-page WebRTC fallback.');
}

function flag(name, def) {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : def;
}

const BASE = flag('base', 'http://127.0.0.1:3000').replace(/\/$/, '');
const ENGLISH = process.argv.includes('--english');
const WIDTHS = ENGLISH && !process.argv.includes('--width') ? [1024, 1366] : [Number(flag('width', '390'))];
const WAIT = Number(flag('wait', '700'));
const POPUP = !process.argv.includes('--no-popup');

// Explicit positional routes (anything not starting with '-' and not a flag value) override the default list.
const flagVals = new Set();
for (const n of ['base', 'width', 'wait']) { const i = process.argv.indexOf(`--${n}`); if (i > -1) flagVals.add(process.argv[i + 1]); }
const cliRoutes = process.argv.slice(2).filter((a) => a.startsWith('/') && !flagVals.has(a));

const DEFAULT_ROUTES = [
  '/zh',
  '/zh/wca/results?show=persons', '/zh/wca/records', '/zh/wca/fun-stats', '/zh/wca/comp',
  // 地球视图是 /wca/comp 的一个 view,没有 /wca/globe 路由 —— 那个路径会落进
  // /wca/[statId] 拉不存在的 globe.json,审的是错误页。
  '/zh/wca/persons/2016KOLA02', '/zh/wca/comp?view=globe', '/zh/wca/prediction', '/zh/wca/results?tab=rank&events=all',
  '/zh/scramble/gen', '/zh/scramble/stats', '/zh/scramble/solver', '/zh/scramble/analyzer',
  // /zh/alg 已 redirect 到默认魔方页,直接审目的地
  '/zh/timer', '/zh/timer?players=2', '/zh/calc', '/zh/recon', '/zh/alg/3x3',
  '/zh/membership', '/zh/support', '/zh/mosaic', '/zh/frame-count', '/zh/paint',
  '/zh/sim',
  '/zh/site', '/zh/site?q=MCC',   // 搜索态行更长,曾因裸 1fr 把整页撑宽
  '/zh/math/group', '/zh/math/god', '/zh/dev', '/zh/dev/architecture', '/zh/dev/solvers',
  '/zh/recognize/pll', '/zh/regulation', '/zh/regulation/events', '/zh/nemesizer',
  '/zh/why-cube', '/zh/tutorial',
];
const ENGLISH_ROUTES = [
  ...DEFAULT_ROUTES.map(route => route.replace(/^\/zh/, '') || '/'),
  '/timer?content=f2l&source=cases&view=select', '/alg/sq1/import', '/icon', '/cube-history',
  '/dev/components', '/dev/language/c', '/dev/language/javascript', '/dev/language/powershell',
  '/regulation/incidents', '/scramble/pattern', '/wca/prediction/333', '/tutorial/fto-beginner',
];
const ROUTES = cliRoutes.length ? cliRoutes : ENGLISH ? ENGLISH_ROUTES : DEFAULT_ROUTES;

// A word can span lines inside a perfectly fitting card. Measure the glyphs
// themselves after fonts load. Explicit <wbr> boundaries split text nodes and
// remain legal, as do breaks in URLs, code examples and hyphenated compounds.
const SPLIT_WORDS = () => {
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  const hits = new Map();
  for (let node = walker.nextNode(); node && hits.size < 12; node = walker.nextNode()) {
    const el = node.parentElement;
    if (!/[a-z]{3}/i.test(node.data) || !el.matches(':lang(en)') ||
        el.closest('pre,code,script,style,svg,textarea,[inert],[aria-hidden="true"],nextjs-portal') ||
        !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    range.selectNodeContents(node);
    if (range.getClientRects().length < 2) continue;
    for (const match of node.data.matchAll(/https?:\/\/\S+|[a-z]{3,}/gi)) {
      const word = match[0];
      if (word.includes('://')) continue;
      range.setStart(node, match.index);
      range.setEnd(node, match.index + word.length);
      const rects = Array.from(range.getClientRects()).filter(r => r.width > 0 && r.height > 0);
      if (rects.length < 2 || !rects.some(r => Math.abs(r.top - rects[0].top) > rects[0].height / 2)) continue;
      const selector = el.localName + (el.classList.length ? '.' + el.classList[0] : '');
      hits.set(selector, { selector, word: word.slice(0, 60), width: Math.round(el.getBoundingClientRect().width) });
      break;
    }
  }
  return [...hits.values()];
};

// Runs in-page: reports doc-level scroll + static boxes poking out of a non-scrolling parent.
// Skips display:contents / zero-width parents (degenerate boxes → false positives) and
// scroll-container descendants (tables etc. legitimately scroll).
const DETECTOR = () => {
  const vw = document.documentElement.clientWidth;
  const SKIP = new Set(['td', 'th', 'tr', 'tbody', 'thead', 'table', 'tfoot', 'col', 'colgroup', 'svg', 'path', 'g', 'rect', 'line', 'circle', 'image', 'canvas', 'br', 'hr']);
  const scrollable = new Set();
  document.querySelectorAll('*').forEach((el) => {
    const ox = getComputedStyle(el).overflowX;
    if (ox === 'auto' || ox === 'scroll' || ox === 'hidden' || ox === 'clip') scrollable.add(el);
  });
  const inScroll = (el) => { let p = el.parentElement, n = 0; while (p && n < 12) { if (scrollable.has(p)) return true; p = p.parentElement; n++; } return false; };
  const off = [];
  document.querySelectorAll('body *').forEach((el) => {
    if (SKIP.has(el.tagName.toLowerCase())) return;
    const cs = getComputedStyle(el);
    if (['absolute', 'fixed', 'sticky'].includes(cs.position)) return;
    if (cs.display === 'none' || cs.float !== 'none') return;
    const parent = el.parentElement; if (!parent) return;
    const pcs = getComputedStyle(parent);
    if (pcs.overflowX !== 'visible' || pcs.display === 'contents') return;
    if (inScroll(el)) return;
    const r = el.getBoundingClientRect(), pr = parent.getBoundingClientRect();
    if (r.width === 0 || pr.width < 1) return;   // degenerate parent → skip
    // Segmented controls extend their paint area with equal negative
    // margins and padding. Their labels must still stay inside the track.
    const bleed = Math.min(parseFloat(cs.paddingRight), Math.max(0, -parseFloat(cs.marginRight)));
    const over = r.right - pr.right - bleed;
    if (over > 3) off.push({
      cls: (el.className?.toString?.() || '').trim().slice(0, 55), tag: el.tagName.toLowerCase(),
      w: Math.round(r.width), over: Math.round(over),
      parent: (parent.className?.toString?.() || '').trim().slice(0, 45),
    });
  });
  const map = new Map();
  off.forEach((o) => { const k = o.cls + '|' + o.parent; const e = map.get(k); if (!e || o.over > e.over) map.set(k, o); });
  return {
    docOverflow: document.documentElement.scrollWidth - vw,
    boxOverflow: [...map.values()].sort((a, b) => b.over - a.over).slice(0, 8),
  };
};

// Popup-pass in-page snapshot: every visible absolute/fixed element poking past the
// viewport's left/right edge. Run before + after each trigger click; the DIFF is the
// popup's fault (pre-existing offenders — fixed FABs etc. — are baseline, not popups).
const POPUP_SNAP = () => {
  const vw = document.documentElement.clientWidth;
  const out = [];
  document.querySelectorAll('body *').forEach((el) => {
    const cs = getComputedStyle(el);
    if (cs.position !== 'absolute' && cs.position !== 'fixed') return;
    if (cs.display === 'none' || cs.visibility === 'hidden') return;
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return;
    const overR = Math.round(r.right - vw);
    const overL = Math.round(-r.left);
    if (overR > 3 || overL > 3) out.push({
      cls: (el.className?.toString?.() || el.tagName.toLowerCase()).trim().slice(0, 55),
      w: Math.round(r.width), overR: Math.max(0, overR), overL: Math.max(0, overL),
    });
  });
  return out;
};

// Click every visible popup trigger and report absolute/fixed elements that newly cross
// the viewport edge while it's open. Triggers are tagged with data-ovaudit up front so
// indexes stay stable while popups add/remove DOM. Escape + a synthetic outside
// pointerdown close each popup (covers both close conventions used in this repo).
const TRIGGER_SEL = '[aria-haspopup]:not([aria-haspopup="false"]), button[aria-expanded]';
const MAX_TRIGGERS = 24;
async function popupPass(page, url) {
  const n = await page.evaluate(({ sel, cap }) => {
    const els = [...document.querySelectorAll(sel)].filter((el) => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    }).slice(0, cap);
    els.forEach((el, i) => el.setAttribute('data-ovaudit', String(i)));
    return els.length;
  }, { sel: TRIGGER_SEL, cap: MAX_TRIGGERS });

  const found = new Map();
  const pathOf = (u) => { try { return new URL(u).pathname; } catch { return u; } };
  const wantPath = pathOf(url);
  for (let i = 0; i < n; i++) {
    const before = await page.evaluate(POPUP_SNAP);
    const clicked = await page.evaluate((idx) => {
      const el = document.querySelector(`[data-ovaudit="${idx}"]`);
      if (!el) return false;
      el.scrollIntoView({ block: 'center' });
      el.click();
      return true;
    }, i).catch(() => false);
    if (!clicked) continue;
    await page.waitForTimeout(220);
    if (pathOf(page.url()) !== wantPath) {           // trigger navigated — recover, skip it
      await page.goto(url, { waitUntil: 'networkidle', timeout: 25000 }).catch(() => {});
      await page.waitForTimeout(300);
      await page.evaluate(({ sel, cap }) => {
        const els = [...document.querySelectorAll(sel)].filter((el) => {
          const r = el.getBoundingClientRect();
          return r.width > 0 && r.height > 0;
        }).slice(0, cap);
        els.forEach((el, j) => el.setAttribute('data-ovaudit', String(j)));
      }, { sel: TRIGGER_SEL, cap: MAX_TRIGGERS }).catch(() => {});
      continue;
    }
    const after = await page.evaluate(POPUP_SNAP);
    const baseline = new Set(before.map((o) => o.cls));
    for (const o of after) {
      if (baseline.has(o.cls)) continue;
      const prev = found.get(o.cls);
      if (!prev || o.overR + o.overL > prev.overR + prev.overL) found.set(o.cls, { trigger: i, ...o });
    }
    await page.keyboard.press('Escape').catch(() => {});
    await page.evaluate(() => document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))).catch(() => {});
    await page.waitForTimeout(120);
  }
  return [...found.values()].sort((a, b) => (b.overR + b.overL) - (a.overR + a.overL)).slice(0, 8);
}

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH });
  const ctx = await browser.newContext({ userAgent: 'CubeRoot/1.0 (mobile-layout)', locale: ENGLISH ? 'en-US' : undefined });
  await disableWebRTC(ctx);
  const page = await ctx.newPage();
  page.on('pageerror', () => {});

  const flagged = [];
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: ENGLISH ? (width <= 1024 ? 720 : 840) : 800 });
    console.log(`sweep @${width}px  base=${BASE}  routes=${ROUTES.length}  popupPass=${POPUP}\n`);
    for (const route of ROUTES) {
      let r;
      try {
        const response = await page.goto(BASE + route, { waitUntil: ENGLISH ? 'domcontentloaded' : 'networkidle', timeout: 30000 });
        if (!response?.ok()) throw new Error(`HTTP ${response?.status()}`);
        await page.waitForTimeout(WAIT);
        await page.evaluate(() => document.fonts.ready.then(() => true));
        if (ENGLISH && !await page.locator('html:lang(en)').count()) throw new Error('Expected an English page');
        r = await page.evaluate(DETECTOR);
        r.splitWords = ENGLISH ? await page.evaluate(SPLIT_WORDS) : [];
        r.popupOverflow = POPUP ? await popupPass(page, BASE + route) : [];
      } catch (e) {
        flagged.push({ width, route, error: String(e).slice(0, 120) });
        console.log(`  ERR  ${route}  ${String(e).slice(0, 80)}`);
        continue;
      }
      const bad = r.docOverflow > 2 || r.boxOverflow.length > 0 || r.popupOverflow.length > 0 || r.splitWords.length > 0;
      console.log(`  ${bad ? 'FLAG' : ' ok '} ${route}  docOverflow=${r.docOverflow}px  boxes=${r.boxOverflow.length}  popups=${r.popupOverflow.length} splitWords=${r.splitWords.length}`);
      if (bad) flagged.push({ width, route, ...r });
    }
  }
  await browser.close();

  if (flagged.length) {
    console.log(`\n=== ${flagged.length} FLAGGED ===`);
    console.log(JSON.stringify(flagged, null, 1));
    console.log('\nConfirm flagged boxes and split words visually at the reported width.');
    process.exit(1);
  }
  console.log(`\nAll ${ROUTES.length} routes clean @${WIDTHS.join(', ')}px.`);
})().catch((e) => { console.error('HARNESS ERROR', e); process.exit(1); });
