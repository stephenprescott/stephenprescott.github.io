// The v2 landing page's fly-down, arriving links and the floating AI button (src/assets/js/landing.js, the chat
// partial and shell) in a real browser: the 1.5 s glide for AI Builds and Case Studies, cancelling it, reduced motion,
// arriving with /#builds and /#case-studies, and the AI button opening the real chat on / only.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { build } from './helpers/build.mjs';
import { serve } from './helpers/serve.mjs';

const ENDPOINT = 'https://chat.test/ask';
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type' };

let plain;
let live;
let browser;
before(async () => {
  plain = await serve(await build());
  live = await serve(await build('development', { chatEndpoint: ENDPOINT }));
  browser = await chromium.launch();
});
after(async () => {
  await browser.close();
  await plain.close();
  await live.close();
});

const DESK = { width: 1440, height: 900 };
const PHONE = { width: 390, height: 844 };

// Open a page in a fresh context and collect page and console errors. `server` defaults to the build without chat;
// `path` defaults to /; on / it waits for landing.js to enhance the page.
async function withPage(opts, fn) {
  const { server = plain, path = '/', ...ctxOpts } = opts;
  const ctx = await browser.newContext({ viewport: DESK, ...ctxOpts });
  try {
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await page.route(ENDPOINT, (route) => route.fulfill({ status: 204, headers: CORS }));
    await page.goto(server.url + path);
    if (path.startsWith('/#') || path === '/') {
      await page.waitForFunction(() => document.documentElement.classList.contains('lp-on') && window.Landing, null, { timeout: 30000 });
    }
    await fn(page, errors);
  } finally {
    await ctx.close();
  }
}

// Where AI Builds lands: the explorer just under the sticky bar.
const target = (page) => page.evaluate(() => {
  const s = document.getElementById('lp-stage'), bar = document.getElementById('lp-bar');
  return Math.round(s.getBoundingClientRect().top + window.scrollY - bar.offsetHeight);
});
// Records scrollY on every frame from now on: [{t, y}], t in ms since the call.
const record = (page) => page.evaluate(() => {
  const log = (window.__fly = []), t0 = performance.now();
  (function f() { log.push({ t: performance.now() - t0, y: window.scrollY }); if (log.length < 2000) requestAnimationFrame(f); })();
});
// The first and last frame on which scrollY changed, and the longest gap between two recorded frames from the one
// before the first change to the last change (a slow machine can drop frames mid-glide).
const moved = (page) => page.evaluate(() => {
  const L = window.__fly;
  let first = -1, last = -1, i0 = -1, i1 = -1, gap = 0;
  for (let i = 1; i < L.length; i++) if (L[i].y !== L[i - 1].y) { if (first < 0) { first = L[i].t; i0 = i - 1; } last = L[i].t; i1 = i; }
  for (let i = i0 + 1; i0 >= 0 && i <= i1; i++) gap = Math.max(gap, L[i].t - L[i - 1].t);
  return { first, last, end: L[L.length - 1].y, gap };
});
// Is the element's whole box inside the viewport, below the sticky bar?
const inView = (page, sel) => page.evaluate((sel) => {
  const e = document.querySelector(sel), r = e.getBoundingClientRect(), bar = document.getElementById('lp-bar').getBoundingClientRect();
  return { shown: e.getClientRects().length > 0, top: Math.round(r.top), bottom: Math.round(r.bottom), barBottom: Math.round(bar.bottom), vh: window.innerHeight,
    ok: e.getClientRects().length > 0 && r.top >= bar.bottom - 1 && r.bottom <= window.innerHeight + 1 };
}, sel);
const active = (page) => page.evaluate(() => {
  const a = document.activeElement;
  return { cls: a.className, selected: a.getAttribute('aria-selected'), build: (a.closest('section.lp-build') || {}).dataset?.build || null,
    shown: a.getClientRects().length > 0 };
});
const say = (page) => page.evaluate(() => document.getElementById('lp-say').textContent);

test('AI Builds glides for 1.5 s and lands on the build tabs, focus on the selected tab', async () => {
  for (const vp of [DESK, PHONE]) {
    await withPage({ viewport: vp }, async (page, errors) => {
      const to = await target(page);
      await record(page);
      await page.click('a[data-go="builds"]');
      await page.waitForTimeout(500);
      assert.equal(await page.evaluate(() => document.documentElement.style.scrollBehavior), 'auto', 'smooth scrolling is off during the flight');
      // wait for the glide to end (it restores scroll-behavior), then two more recorded frames so its last move is logged
      await page.waitForFunction(() => document.documentElement.style.scrollBehavior === '', null, { timeout: 6000 });
      const n = await page.evaluate(() => window.__fly.length);
      await page.waitForFunction((n) => window.__fly.length >= n + 2, n);
      const m = await moved(page);
      const dur = m.last - m.first;
      // The glide follows the clock, not frames: it lands on the first frame at or after 1.5 s, and its eased start and
      // end move under a pixel for a few frames, so with smooth frames the moves seen span about 1.35-1.5 s (window
      // 1200-1600 ms). A late frame can stretch or shrink that by up to one frame gap at each end, so on a slow runner
      // (CI once measured 1664 ms) the window widens by the longest gap seen beyond 50 ms.
      const slack = Math.max(0, m.gap - 50);
      assert.ok(dur >= 1200 - 2 * slack && dur <= 1600 + slack,
        `${vp.width}: the scroll moved for ${Math.round(dur)} ms (longest frame gap ${Math.round(m.gap)} ms)`);
      assert.ok(Math.abs(m.end - to) <= 1, `${vp.width}: landed at ${m.end}, target ${to}`);
      assert.equal(await page.evaluate(() => document.documentElement.style.scrollBehavior), '', 'restored after the flight');
      const tabs = await inView(page, '.lp-tabs');
      assert.ok(tabs.ok, `${vp.width}: tab row in view ${JSON.stringify(tabs)}`);
      const a = await active(page);
      assert.match(a.cls, /\btb\b/);
      assert.equal(a.selected, 'true');
      assert.deepEqual(errors, []);
    });
  }
});

// The focused control after a link: the selected tab, and which build it chooses.
const focusTab = (page) => page.evaluate(() => {
  const a = document.activeElement;
  return { cls: a.className, selected: a.getAttribute('aria-selected'), build: a.dataset.build || null, shown: a.getClientRects().length > 0 };
});

// Case Studies is its own tab (no pair, no foot): the link selects it and glides to the tab row.
test('Case Studies selects its tab from another build, glides to the tab row after the swap, focus on the tab', async () => {
  for (const vp of [DESK, PHONE]) {
    await withPage({ viewport: vp }, async (page, errors) => {
      assert.equal(await page.evaluate(() => window.Landing.select('role-telemetry')), true);
      await page.waitForTimeout(400);
      const to = await target(page);
      await record(page);
      await page.click('a[data-go="cases"]');
      await page.waitForTimeout(60);
      assert.equal((await page.evaluate(() => window.Landing.state())).build, 'case-studies', 'switched to the Case Studies tab first');
      await page.waitForTimeout(2200);
      const m = await moved(page);
      assert.ok(m.first >= 360, `${vp.width}: the glide waits for the swap (started at ${Math.round(m.first)} ms)`);
      assert.ok(Math.abs(m.end - to) <= 1, `${vp.width}: landed at ${m.end}, target ${to}`);
      const a = await focusTab(page);
      assert.match(a.cls, /\btb\b/, `focus on ${a.cls}`);
      assert.equal(a.build, 'case-studies');
      assert.equal(a.selected, 'true');
      const tabs = await inView(page, '.lp-tabs');
      assert.ok(tabs.ok, `${vp.width}: tab row in view ${JSON.stringify(tabs)}`);
      assert.equal((await inView(page, '#case-studies')).shown, true, 'the case studies are shown');
      assert.equal(await say(page), 'Case Studies: ');
      assert.deepEqual(errors, []);
    });
  }
});

test('Case Studies from the Case Studies tab itself glides at once and stays on it', async () => {
  await withPage({}, async (page) => {
    await page.evaluate(() => window.Landing.select('case-studies'));
    await page.waitForTimeout(400);
    const to = await target(page);
    await record(page);
    await page.click('a[data-go="cases"]');
    await page.waitForTimeout(1800);
    assert.equal((await page.evaluate(() => window.Landing.state())).build, 'case-studies');
    const m = await moved(page);
    assert.ok(Math.abs(m.end - to) <= 1, `landed at ${m.end}, target ${to}`);
    const a = await focusTab(page);
    assert.equal(a.build, 'case-studies');
    assert.equal(a.selected, 'true');
  });
});

test('wheel cancels the glide', async () => {
  await withPage({}, async (page) => {
    const to = await target(page);
    await page.click('a[data-go="builds"]');
    await page.waitForTimeout(500);
    await page.mouse.move(700, 450);
    await page.mouse.wheel(0, 20);
    await page.waitForTimeout(300);
    const y1 = await page.evaluate(() => window.scrollY);
    await page.waitForTimeout(1300);
    const y2 = await page.evaluate(() => window.scrollY);
    assert.ok(y1 < to - 100, `stopped short: ${y1} of ${to}`);
    assert.equal(y2, y1, 'scrollY does not change after the wheel');
    assert.equal(await page.evaluate(() => document.documentElement.style.scrollBehavior), '');
  });
});

// The links move focus onto a tab (a button) or the case-study link first, so a scroll key pressed during the glide
// has a control as its target: it must still cancel, unless that control uses the key itself.
test('PageDown cancels the glide, with focus on the tab or on the case-study link', async () => {
  for (const go of ['builds', 'cases']) {
    await withPage({}, async (page) => {
      if (go === 'cases') { await page.evaluate(() => window.Landing.select('applied-productivity')); await page.waitForTimeout(400); }
      await page.click(`a[data-go="${go}"]`);
      await page.waitForTimeout(500);
      const focus = (await active(page)).cls;
      await page.keyboard.press('PageDown');
      await page.waitForTimeout(600);
      const y1 = await page.evaluate(() => window.scrollY);
      await page.waitForTimeout(1000);
      const y2 = await page.evaluate(() => window.scrollY);
      assert.equal(y2, y1, `${go} (focus on ${focus}): scrollY does not change after PageDown`);
      assert.equal(await page.evaluate(() => document.documentElement.style.scrollBehavior), '', `${go}: the glide stopped`);
    });
  }
});

test('a key the focused tab uses (End) does not cancel the glide', async () => {
  await withPage({}, async (page) => {
    const to = await target(page);
    await page.click('a[data-go="builds"]');
    await page.waitForTimeout(400);
    await page.keyboard.press('End');
    await page.waitForTimeout(1500);
    assert.equal(await page.evaluate(() => window.scrollY), to, 'the glide still landed');
  });
});

test('a second click restarts the glide; flyTo returns a promise that settles when it lands', async () => {
  await withPage({}, async (page) => {
    const r = await page.evaluate(async () => {
      let gap = 0, last = performance.now(), run = true;
      (function f() { const now = performance.now(); gap = Math.max(gap, now - last); last = now; if (run) requestAnimationFrame(f); })();
      const t0 = performance.now();
      const p = window.Landing.flyTo(600);
      const isP = p instanceof Promise;
      await p;
      run = false;
      return { isP, t: performance.now() - t0, y: window.scrollY, gap };
    });
    assert.equal(r.isP, true);
    // it settles on the first frame at or after 1.5 s, so a late frame can push it past 1.8 s on a slow runner: the
    // upper limit widens by the longest frame gap beyond 250 ms
    assert.ok(r.t >= 1400 && r.t <= 1800 + Math.max(0, r.gap - 250),
      `settled after ${Math.round(r.t)} ms (longest frame gap ${Math.round(r.gap)} ms)`);
    assert.equal(r.y, 600);
    const to = await target(page);
    await page.click('a[data-go="builds"]');
    await page.waitForTimeout(400);
    await page.click('a[data-go="builds"]');
    await page.waitForTimeout(1700);
    assert.equal(await page.evaluate(() => window.scrollY), to);
  });
});

test('reduced motion jumps instantly', async () => {
  await withPage({ reducedMotion: 'reduce' }, async (page) => {
    const to = await target(page);
    await page.click('a[data-go="builds"]');
    await page.waitForTimeout(80);
    assert.equal(await page.evaluate(() => window.scrollY), to);
    assert.match((await active(page)).cls, /\btb\b/);
    await page.evaluate(() => { window.scrollTo({ top: 0, behavior: 'instant' }); window.Landing.select('role-telemetry'); });
    await page.waitForTimeout(80);
    await page.click('a[data-go="cases"]');
    await page.waitForTimeout(80);
    assert.equal((await page.evaluate(() => window.Landing.state())).build, 'case-studies');
    const a = await focusTab(page);
    assert.equal(a.build, 'case-studies');
    assert.equal(a.selected, 'true');
    assert.equal(await page.evaluate(() => window.scrollY), await target(page), 'at the tab row at once');
    assert.ok((await inView(page, '.lp-tabs')).ok, 'tab row in view at once');
  });
});

test('arriving with /#builds lands with the tab row in view and the hero faded, without announcing', async () => {
  for (const vp of [DESK, PHONE]) {
    await withPage({ viewport: vp, path: '/#builds' }, async (page, errors) => {
      await page.waitForLoadState('load');
      await page.waitForTimeout(800);
      const tabs = await inView(page, '.lp-tabs');
      assert.ok(tabs.ok, `${vp.width}: tab row in view ${JSON.stringify(tabs)}`);
      assert.ok(Math.abs((await page.evaluate(() => window.scrollY)) - (await target(page))) <= 1, 'at the explorer');
      const op = await page.evaluate(() => +getComputedStyle(document.getElementById('top')).opacity);
      assert.ok(op < 0.05, `hero opacity ${op}`);
      assert.equal(await say(page), '', 'nothing announced on arrival');
      assert.deepEqual(errors, []);
    });
  }
});

test('arriving: a late re-scroll by the browser (its fragment, after load) lands again', async () => {
  for (const path of ['/#builds', '/#case-studies']) {
    await withPage({ path }, async (page) => {
      await page.waitForLoadState('load');
      await page.waitForTimeout(300);
      const t = await target(page);
      await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), t - 22);
      await page.waitForTimeout(200);
      assert.equal(await page.evaluate(() => window.scrollY), t, `${path}: back at the explorer`);
      await page.waitForTimeout(2000);
      await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), t - 22);
      await page.waitForTimeout(200);
      assert.equal(await page.evaluate(() => window.scrollY), t - 22, `${path}: left alone 2 s after load`);
    });
  }
});

test('arriving with /#case-studies lands on the Case Studies tab with the tab row in view, without announcing', async () => {
  for (const vp of [DESK, PHONE]) {
    await withPage({ viewport: vp, path: '/#case-studies' }, async (page, errors) => {
      await page.waitForLoadState('load');
      await page.waitForTimeout(800);
      assert.equal((await page.evaluate(() => window.Landing.state())).build, 'case-studies');
      const tabs = await inView(page, '.lp-tabs');
      assert.ok(tabs.ok, `${vp.width}: tab row in view ${JSON.stringify(tabs)}`);
      assert.equal((await inView(page, '#case-studies')).shown, true, `${vp.width}: the case studies are shown`);
      assert.ok(Math.abs((await page.evaluate(() => window.scrollY)) - (await target(page))) <= 1, `at the explorer ${vp.width}: ${await page.evaluate(() => window.scrollY)} vs ${await target(page)}, max ${await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)}`);
      assert.equal(await say(page), '', 'nothing announced on arrival');
      // select's quiet option (used on arrival) leaves the live region alone; without it, the place is said
      await page.evaluate(() => window.Landing.select('applied-productivity', 1, { quiet: true }));
      await page.waitForTimeout(200);
      assert.equal(await say(page), '', 'quiet select');
      await page.evaluate(() => window.Landing.select('data-central', 0));
      await page.waitForTimeout(200);
      assert.match(await say(page), /^Data Lifecycle: /);
      assert.deepEqual(errors, []);
    });
  }
});

test('a hash change to #case-studies glides to the Case Studies tab from another build', async () => {
  await withPage({}, async (page) => {
    await page.evaluate(() => window.Landing.select('role-telemetry'));
    await page.waitForTimeout(400);
    await page.evaluate(() => { location.hash = '#case-studies'; });
    await page.waitForTimeout(2400);
    assert.equal((await page.evaluate(() => window.Landing.state())).build, 'case-studies');
    const v = await inView(page, '.lp-tabs');
    assert.ok(v.ok, JSON.stringify(v));
    assert.equal((await inView(page, '#case-studies')).shown, true);
  });
});

test('after the fail-safe gives up (html.lp-off), the links are plain anchors', async () => {
  await withPage({}, async (page) => {
    await page.evaluate(() => { const r = document.documentElement; r.classList.remove('lp-js', 'lp-on'); r.classList.add('lp-off'); });
    await page.click('a[data-go="builds"]');
    await page.waitForTimeout(100);
    assert.equal(await page.evaluate(() => location.hash), '#builds', 'the browser followed the link');
    assert.equal(await page.evaluate(() => document.documentElement.style.scrollBehavior), '');
  });
});

test('AI button: on / it replaces the launcher and opens the real chat with its own prompt', async () => {
  await withPage({ server: live }, async (page, errors) => {
    await page.waitForSelector('.lp-fab', { state: 'visible' });
    assert.equal(await page.locator('[data-chat-launcher]').count(), 0, 'no old launcher on /');
    const fab = await page.$eval('.lp-fab', (b) => ({
      label: b.getAttribute('aria-label'), tip: b.querySelector('.lp-tip').textContent.trim(), open: b.hasAttribute('data-chat-open'),
      pos: getComputedStyle(b).position,
    }));
    assert.deepEqual(fab, { label: 'Ask my AI', tip: 'Ask my AI', open: true, pos: 'fixed' });
    await page.click('.lp-fab');
    assert.equal(await page.locator('[data-chat-panel]').isVisible(), true);
    assert.equal(await page.getAttribute('[data-chat-panel] input[data-chat-input]', 'placeholder'), 'Ask me about my experience');
    assert.equal(await page.evaluate(() => document.activeElement.matches('[data-chat-input]')), true);
    assert.equal(await page.getAttribute('.lp-fab', 'aria-expanded'), 'true');
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('[data-chat-panel]').isVisible(), false);
    assert.equal(await page.evaluate(() => document.activeElement.matches('.lp-fab')), true, 'focus back on the AI button');
    assert.equal(await page.getAttribute('.lp-fab', 'aria-expanded'), 'false');
    assert.deepEqual(errors, []);
  });
});

test('AI button on a phone never sits on the explorer: it parks at the foot of the page', async () => {
  await withPage({ server: live, viewport: PHONE }, async (page) => {
    await page.waitForSelector('.lp-fab', { state: 'visible' });
    const max = await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight);
    const bad = [];
    for (let y = 0; y <= max + 150; y += 150) {
      await page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' }), Math.min(y, max));
      await page.waitForTimeout(80);
      const hit = await page.evaluate(() => {
        const f = document.querySelector('.lp-fab').getBoundingClientRect();
        if (f.bottom < 0 || f.top > window.innerHeight) return null;
        const over = (e) => { const r = e.getBoundingClientRect(); return r.width && Math.min(r.right, f.right) > Math.max(r.left, f.left) && Math.min(r.bottom, f.bottom) > Math.max(r.top, f.top); };
        const parts = [...document.querySelectorAll('section.lp-build.on > *:not(article.dz), section.lp-build.on article.dz.on > *')].filter(over);
        return parts.length ? parts.map((e) => e.className).join(',') : null;
      });
      if (hit) bad.push(`scroll ${Math.min(y, max)}: ${hit}`);
    }
    assert.deepEqual(bad, []);
    assert.equal(await page.evaluate(() => document.querySelector('.lp-fab').classList.contains('park')), true, 'parked at the end');
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await page.waitForTimeout(150);
    assert.equal(await page.evaluate(() => document.querySelector('.lp-fab').classList.contains('park')), false, 'floating at the top');
  });
});

test('no endpoint: no AI button and no chat markup', async () => {
  await withPage({}, async (page) => {
    assert.equal(await page.locator('.lp-fab').count(), 0);
    assert.equal(await page.locator('[data-chat]').count(), 0);
    assert.equal(await page.locator('[data-chat-open]').count(), 0);
  });
});

test('/projects/ keeps the old launcher and the "Ask a question" prompt', async () => {
  await withPage({ server: live, path: '/projects/' }, async (page, errors) => {
    await page.waitForSelector('[data-chat-launcher]', { state: 'visible' });
    assert.equal(await page.locator('.lp-fab').count(), 0);
    assert.equal(await page.getAttribute('[data-chat-input]', 'placeholder'), 'Ask a question');
    await page.click('[data-chat-launcher]');
    assert.equal(await page.locator('[data-chat-panel]').isVisible(), true);
    assert.deepEqual(errors, []);
  });
});
