// The v2 landing page's AI Builds explorer (src/assets/js/landing.js) in a real browser: build tabs, the
// "Other projects" menu, the pair picker, the swap fade, one comet per change, keyboard use, reduced motion,
// axe and the phone layout. Headless Chromium has no GPU, so these check state and geometry, never frame rate.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import { build } from './helpers/build.mjs';
import { serve } from './helpers/serve.mjs';
import { readFileSync } from 'node:fs';

const builds = JSON.parse(readFileSync(new URL('../src/_data/builds.json', import.meta.url), 'utf8'));

let server;
let browser;
before(async () => {
  server = await serve(await build());
  browser = await chromium.launch();
});
after(async () => {
  await browser.close();
  await server.close();
});

const DESK = { width: 1440, height: 900 };
const PHONE = { width: 390, height: 844 };

// Open / in a fresh context, wait for landing.js to enhance it, and collect page and console errors.
async function withPage(opts, fn) {
  const ctx = await browser.newContext({ viewport: DESK, ...opts });
  try {
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto(server.url + '/');
    await page.waitForFunction(() => document.documentElement.classList.contains('lp-on') && window.Landing, null, { timeout: 30000 });
    await fn(page, errors);
  } finally {
    await ctx.close();
  }
}

const state = (page) => page.evaluate(() => window.Landing.state());
// Scroll so the explorer sits under the sticky bar (the hole is then beside it, settled).
async function toExplorer(page) {
  await page.evaluate(() => {
    const s = document.getElementById('lp-stage'), bar = document.getElementById('lp-bar');
    window.scrollTo({ top: s.getBoundingClientRect().top + window.scrollY - bar.offsetHeight, behavior: 'instant' });
  });
  await page.waitForTimeout(250);
}
// Builds showing (laid out and not fading out).
const shownBuilds = (page) => page.evaluate(() => [...document.querySelectorAll('section.lp-build')]
  .filter((e) => e.getClientRects().length && !e.classList.contains('lp-out')).map((e) => e.dataset.build));
const shownPairs = (page, id) => page.evaluate((id) => [...document.querySelectorAll(`section.lp-build[data-build="${id}"] > article.dz`)]
  .filter((e) => e.getClientRects().length && !e.classList.contains('lp-out')).map((e) => +e.dataset.pair), id);
// The text a sighted visitor reads on an element: its text nodes, skipping screen-reader-only and hidden parts.
const visText = (page, sel) => page.evaluate((sel) => {
  const out = [];
  (function walk(n) {
    for (const c of n.childNodes) {
      if (c.nodeType === 3) { const t = c.textContent.trim(); if (t) out.push(t); }
      else if (c.nodeType === 1 && !c.classList.contains('sr-only') && !c.hidden) walk(c);
    }
  })(document.querySelector(sel));
  return out.join(' ');
}, sel);
const active = (page) => page.evaluate(() => {
  const a = document.activeElement;
  return { tag: a.tagName, cls: a.className, build: a.dataset.build || null, pair: a.dataset.pair ?? null, text: a.textContent.trim() };
});
const ringOn = (page) => page.evaluate(() => {
  const a = document.activeElement, cs = getComputedStyle(a);
  return { fv: a.matches(':focus-visible'), outline: cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0 };
});
const fadeLeft = (page) => page.evaluate(() => document.querySelectorAll('.lp-in, .lp-out, .lp-anim').length);

test('one build shows at a time once enhanced', async () => {
  await withPage({}, async (page, errors) => {
    assert.deepEqual(await shownBuilds(page), ['data-central']);
    assert.deepEqual(await shownPairs(page, 'data-central'), [0]);
    const s = await state(page);
    assert.equal(s.build, 'data-central');
    assert.equal(s.pair, 0);
    assert.equal(s.comets, 0);
    assert.equal(s.flying, 0);
    assert.equal(await page.evaluate(() => typeof window.Landing.select), 'function');
    // the sliding underline sits under the selected tab
    const ind = await page.evaluate(() => {
      const i = document.querySelector('.lp-tabs .ind'), t = document.querySelector('.tb[aria-selected="true"]');
      if (!i) return null;
      const a = i.getBoundingClientRect(), b = t.getBoundingClientRect();
      return { inside: a.left >= b.left - 1 && a.right <= b.right + 1, aria: i.getAttribute('aria-hidden') };
    });
    assert.ok(ind && ind.inside, 'the underline sits under the selected tab');
    assert.equal(ind.aria, 'true');
    assert.deepEqual(errors, []);
  });
});

test('tab click swaps in place with one comet', async () => {
  await withPage({}, async (page, errors) => {
    await toExplorer(page);
    const path = await page.evaluate(() => location.pathname + location.hash);
    const c0 = (await state(page)).comets;
    // during the swap the old build stays where it was, fading out
    const mid = await page.evaluate(() => {
      const old = document.querySelector('section.lp-build.on'), y0 = old.getBoundingClientRect().top;
      document.querySelector('button.tb[data-build="task-telemetry"]').click();
      return { shown: old.getClientRects().length > 0, out: old.classList.contains('lp-out'), inert: old.inert, dy: old.getBoundingClientRect().top - y0 };
    });
    assert.deepEqual(mid, { shown: true, out: true, inert: true, dy: 0 }, 'the old build fades out in place');
    await page.waitForTimeout(450);
    await page.click('button.tb[data-build="ops-telemetry"]');
    await page.waitForTimeout(450);
    assert.equal(await page.evaluate(() => location.pathname + location.hash), path, 'no navigation');
    assert.deepEqual(await shownBuilds(page), ['ops-telemetry']);
    const s = await state(page);
    assert.equal(s.build, 'ops-telemetry');
    assert.equal(s.pair, 0);
    assert.equal(s.comets, c0 + 2, 'one comet per change');
    assert.equal(await page.getAttribute('button.tb[data-build="ops-telemetry"]', 'aria-selected'), 'true');
    assert.equal(await page.getAttribute('button.tb[data-build="data-central"]', 'aria-selected'), 'false');
    assert.equal(await page.getAttribute('button.tb[data-build="ops-telemetry"]', 'tabindex'), '0');
    assert.equal(await page.textContent('#lp-say'), 'Ops Telemetry: Ops Telemetry and Reimagined Ops Calendar');
    // clicking the selected tab again changes nothing and sends no comet
    await page.click('button.tb[data-build="ops-telemetry"]');
    assert.equal((await state(page)).comets, c0 + 2);
    assert.equal(await fadeLeft(page), 0);
    assert.deepEqual(errors, []);
  });
});

test('pair picker swaps the dossier with one comet', async () => {
  await withPage({}, async (page, errors) => {
    await toExplorer(page);
    const c0 = (await state(page)).comets;
    const pk = 'section.lp-build[data-build="data-central"] .pk[data-pair="1"]';
    // during the swap the old dossier stays where it was, fading out, while the new one fades in
    const mid = await page.evaluate((pk) => {
      const old = document.querySelector('section.lp-build.on > article.dz.on'), y0 = old.getBoundingClientRect().top;
      document.querySelector(pk).click();
      return { shown: old.getClientRects().length > 0, out: old.classList.contains('lp-out'), dy: old.getBoundingClientRect().top - y0 };
    }, pk);
    assert.deepEqual(mid, { shown: true, out: true, dy: 0 }, 'the old dossier fades out in place');
    await page.waitForTimeout(450);
    assert.deepEqual(await shownBuilds(page), ['data-central']);
    assert.deepEqual(await shownPairs(page, 'data-central'), [1]);
    const s = await state(page);
    assert.equal(s.pair, 1);
    assert.equal(s.comets, c0 + 1);
    assert.equal(await page.getAttribute(pk, 'aria-checked'), 'true');
    assert.equal(await page.getAttribute(pk, 'tabindex'), '0');
    assert.equal(await page.getAttribute('section.lp-build[data-build="data-central"] .pk[data-pair="0"]', 'aria-checked'), 'false');
    assert.equal(await page.textContent('#lp-say'), 'Data Central: AI Data Lifecycle and AI DLM - Autonomous DLM');
    // a new build starts on its first pair; coming back to Data Central starts it on its first pair again
    await page.click('button.tb[data-build="task-telemetry"]');
    await page.click('button.tb[data-build="data-central"]');
    await page.waitForTimeout(450);
    assert.deepEqual(await shownPairs(page, 'data-central'), [0]);
    assert.equal((await state(page)).pair, 0);
    assert.equal(await fadeLeft(page), 0);
    assert.deepEqual(errors, []);
  });
});

test('Landing.select(buildId, pairIndex) shows that build and pair without a comet', async () => {
  await withPage({}, async (page, errors) => {
    await toExplorer(page);
    assert.equal(await page.evaluate(() => window.Landing.select('data-central', 2)), true);
    await page.waitForTimeout(450);
    assert.deepEqual(await shownPairs(page, 'data-central'), [2]);
    assert.equal(await page.evaluate(() => window.Landing.select('pulse-ledger')), true);
    await page.waitForTimeout(450);
    assert.deepEqual(await shownBuilds(page), ['pulse-ledger']);
    const s = await state(page);
    assert.equal(s.build, 'pulse-ledger');
    assert.equal(s.pair, 0);
    assert.equal(s.comets, 0);
    assert.equal(await visText(page, '.tb-other'), 'Other projects · Pulse Ledger');
    assert.equal(await page.evaluate(() => window.Landing.select('no-such-build')), false);
    assert.equal((await state(page)).build, 'pulse-ledger');
    assert.deepEqual(errors, []);
  });
});

test('Other projects menu: keyboard, Esc, click outside, and no comet on opening', async () => {
  await withPage({}, async (page, errors) => {
    await toExplorer(page);
    const trig = 'button.tb-other';
    // reach the trigger by the row's arrow keys: landing on it opens nothing and changes nothing
    await page.focus('button.tb[data-build="data-central"]');
    await page.keyboard.press('End');
    assert.match((await active(page)).cls, /tb-other/);
    assert.equal((await state(page)).build, 'data-central');
    assert.equal(await page.isVisible('#lp-other'), false);
    const c0 = (await state(page)).comets;

    await page.keyboard.press('Enter');
    assert.equal(await page.isVisible('#lp-other'), true, 'Enter opens it');
    assert.equal(await page.getAttribute(trig, 'aria-expanded'), 'true');
    assert.equal((await active(page)).text, 'Role Telemetry');
    assert.equal((await state(page)).comets, c0, 'opening the menu fires no comet');
    await page.keyboard.press('ArrowDown');
    assert.equal((await active(page)).text, 'Pulse Ledger', 'ArrowDown moves focus');
    await page.keyboard.press('ArrowDown');
    assert.equal((await active(page)).text, 'Role Telemetry', 'and wraps');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(450);
    assert.deepEqual(await shownBuilds(page), ['role-telemetry']);
    assert.equal((await state(page)).build, 'role-telemetry');
    assert.equal(await page.isVisible('#lp-other'), false, 'choosing closes it');
    assert.equal(await page.getAttribute(trig, 'aria-expanded'), 'false');
    assert.match((await active(page)).cls, /tb-other/, 'focus returns to the trigger');
    assert.equal(await visText(page, trig), 'Other projects · Role Telemetry');
    assert.equal(await page.getAttribute(trig, 'aria-selected'), 'true');
    assert.equal(await page.getAttribute(trig, 'tabindex'), '0');
    assert.equal(await page.getAttribute('#lp-other [data-build="role-telemetry"]', 'aria-checked'), 'true');
    assert.equal(await page.textContent('#lp-say'), 'Role Telemetry: Jobscan');

    // Esc closes it without choosing, and focus returns to the trigger
    await page.keyboard.press('ArrowDown');
    assert.equal(await page.isVisible('#lp-other'), true, 'ArrowDown on the trigger opens it');
    assert.equal((await active(page)).text, 'Role Telemetry', 'focus starts on the chosen item');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Escape');
    assert.equal(await page.isVisible('#lp-other'), false);
    assert.match((await active(page)).cls, /tb-other/);
    assert.equal((await state(page)).build, 'role-telemetry');

    // clicking outside closes it
    await page.click(trig);
    assert.equal(await page.isVisible('#lp-other'), true, 'a click opens it');
    await page.mouse.click(700, 860);
    assert.equal(await page.isVisible('#lp-other'), false, 'a click outside closes it');
    assert.equal((await state(page)).build, 'role-telemetry');

    // a click on an item chooses it
    await page.click(trig);
    await page.click('#lp-other [data-build="pulse-ledger"]');
    await page.waitForTimeout(450);
    assert.deepEqual(await shownBuilds(page), ['pulse-ledger']);
    assert.equal(await visText(page, trig), 'Other projects · Pulse Ledger');

    // a main tab afterwards resets the trigger
    await page.click('button.tb[data-build="task-telemetry"]');
    await page.waitForTimeout(450);
    assert.equal(await visText(page, trig), 'Other projects');
    assert.equal(await page.getAttribute(trig, 'aria-selected'), 'false');
    assert.equal(await page.getAttribute('#lp-other [data-build="pulse-ledger"]', 'aria-checked'), 'false');
    assert.deepEqual(errors, []);
  });
});

test('keyboard reaches everything, with a ring only for keyboard focus', async () => {
  await withPage({}, async (page, errors) => {
    await toExplorer(page);
    // mouse clicks show no outline
    await page.click('button.tb[data-build="task-telemetry"]');
    assert.equal((await active(page)).build, 'task-telemetry');
    assert.deepEqual(await ringOn(page), { fv: false, outline: false });
    await page.click('button.tb[data-build="data-central"]');
    await page.waitForTimeout(400);
    assert.deepEqual(await ringOn(page), { fv: false, outline: false });

    // Tab order: from the link row into the first tab, the pair picker, the tool window, the case-study link (the
    // last two only where the first pair has them, read from builds.json)
    await page.focus('#lp-links a[data-go="cases"]');
    const p0 = builds[0].pairs[0];
    const steps = [
      (a) => a.build === builds[0].id && /\btb\b/.test(a.cls),
      ...(builds[0].pairs.length > 1 ? [(a) => /\bpk\b/.test(a.cls) && a.pair === '0'] : []),
      ...(p0.tool.open ? [(a) => /\btw\b/.test(a.cls)] : []),
      ...(p0.caseStudy && p0.caseStudy.href ? [(a) => /\bdz-read\b/.test(a.cls)] : []),
    ];
    for (const [i, ok] of steps.entries()) {
      await page.keyboard.press('Tab');
      const a = await active(page);
      assert.ok(ok(a), `Tab step ${i + 1}: ${JSON.stringify(a)}`);
      assert.deepEqual(await ringOn(page), { fv: true, outline: true }, `Tab step ${i + 1} shows a ring`);
    }

    // arrows move along the tabs, and selection follows focus
    await page.focus('button.tb[data-build="data-central"]');
    await page.keyboard.press('ArrowRight');
    assert.equal((await active(page)).build, 'task-telemetry');
    assert.equal((await state(page)).build, 'task-telemetry');
    assert.deepEqual(await ringOn(page), { fv: true, outline: true });
    await page.keyboard.press('ArrowLeft');
    assert.equal((await active(page)).build, 'data-central');
    assert.equal((await state(page)).build, 'data-central');
    await page.keyboard.press('End');
    assert.match((await active(page)).cls, /tb-other/);
    assert.equal((await state(page)).build, 'data-central', 'landing on Other projects changes nothing');
    // ArrowLeft from "Other projects": the last main build
    const lastMain = builds.filter((b) => b.group === 'main').at(-1).id;
    await page.keyboard.press('ArrowLeft');
    assert.equal((await active(page)).build, lastMain);
    assert.equal((await state(page)).build, lastMain);
    await page.keyboard.press('Home');
    assert.equal((await active(page)).build, 'data-central');
    assert.equal((await state(page)).build, 'data-central');

    // the pair picker takes arrows too
    await page.keyboard.press('Tab');
    assert.equal((await active(page)).pair, '0');
    await page.keyboard.press('ArrowDown');
    assert.equal((await active(page)).pair, '1');
    assert.equal((await state(page)).pair, 1);
    assert.deepEqual(await ringOn(page), { fv: true, outline: true });
    await page.keyboard.press('ArrowLeft');
    assert.equal((await state(page)).pair, 0);
    assert.deepEqual(errors, []);
  });
});

// effective opacity: the element's own times every ancestor's
const opacity = (page) => page.evaluate(() => {
  let o = 1;
  for (let e = document.activeElement; e && e.nodeType === 1; e = e.parentElement) o *= parseFloat(getComputedStyle(e).opacity);
  return o;
});
// wait until scrollY has held still for 20 frames and no swap is fading
const settled = (page) => page.evaluate(() => new Promise((res) => {
  let last = -1, same = 0;
  const t0 = performance.now();
  (function f() {
    const y = window.scrollY;
    same = y === last ? same + 1 : 0; last = y;
    if ((same >= 20 && !document.querySelector('.lp-in, .lp-out, .lp-anim')) || performance.now() - t0 > 4000) return res();
    requestAnimationFrame(f);
  })();
}));

// Ruling O: tabbing in from the link row must not leave the focused control faded by the scroll-linked descent.
// The first build's tab, its pair picker (when it has one), then a tool window: if its first pair has no tool link,
// the picker's arrows first choose the first pair that has one (all read from builds.json).
test('Tab from the top into the explorer: the page glides down and each focused control is fully opaque', async () => {
  const first = builds[0];
  const withTool = first.pairs.findIndex((p) => p.tool.open);
  for (const viewport of [{ width: 1440, height: 900 }, { width: 1366, height: 768 }]) {
    await withPage({ viewport }, async (page, errors) => {
      const at = `${viewport.width}x${viewport.height}`;
      let a;
      for (let i = 0; i < 25; i++) {
        await page.keyboard.press('Tab');
        a = await active(page);
        if (a.build === first.id && /\btb\b/.test(a.cls)) break;
      }
      assert.ok(a.build === first.id && /\btb\b/.test(a.cls), `${at}: Tab reached the first build tab (${JSON.stringify(a)})`);
      await settled(page);
      assert.equal(await opacity(page), 1, `${at}: the build tab is fully opaque`);
      if (first.pairs.length > 1) {
        await page.keyboard.press('Tab');
        a = await active(page);
        assert.ok(/\bpk\b/.test(a.cls), `${at}: Tab reached the pair picker (${JSON.stringify(a)})`);
        await settled(page);
        assert.equal(await opacity(page), 1, `${at}: the pair picker is fully opaque`);
        for (let k = 0; k < withTool; k++) await page.keyboard.press('ArrowRight');
      }
      if (withTool >= 0) {
        await settled(page);
        await page.keyboard.press('Tab');
        a = await active(page);
        assert.ok(/\btw\b/.test(a.cls), `${at}: Tab reached the tool window (${JSON.stringify(a)})`);
        await settled(page);
        assert.equal(await opacity(page), 1, `${at}: the tool window is fully opaque`);
      }
      assert.deepEqual(errors, []);
    });
  }
});

// The reverse: Shift+Tab from the explorer back up past the link row into the cards glides to the top, so the
// focused card link is not left faded by the hero's scroll-linked fade.
test('Shift+Tab from the explorer into the cards: the page glides to the top and the card link is fully opaque', async () => {
  for (const viewport of [{ width: 1440, height: 900 }, { width: 1366, height: 768 }]) {
    await withPage({ viewport }, async (page, errors) => {
      const at = `${viewport.width}x${viewport.height}`;
      let a;
      for (let i = 0; i < 25; i++) {
        await page.keyboard.press('Tab');
        a = await active(page);
        if (a.build === builds[0].id && /\btb\b/.test(a.cls)) break;
      }
      assert.ok(a.build === builds[0].id && /\btb\b/.test(a.cls), `${at}: Tab reached the first build tab (${JSON.stringify(a)})`);
      await settled(page);
      assert.ok(await page.evaluate(() => window.scrollY) > 2, `${at}: the explorer is scrolled into view`);
      const inCards = () => page.evaluate(() => {
        const e = document.activeElement;
        return e.tagName === 'A' && !!e.closest('#lp-cards');
      });
      let reached = false;
      for (let i = 0; i < 15 && !reached; i++) {
        await page.keyboard.press('Shift+Tab');
        reached = await inCards();
      }
      assert.ok(reached, `${at}: Shift+Tab reached a card link (${JSON.stringify(await active(page))})`);
      await settled(page);
      assert.equal(await page.evaluate(() => window.scrollY), 0, `${at}: the page glided to the top`);
      assert.equal(await opacity(page), 1, `${at}: the focused card link is fully opaque`);
      assert.deepEqual(errors, []);
    });
  }
});

test('rapid clicks: the last build wins, the fade settles, at most one comet in flight', async () => {
  await withPage({}, async (page, errors) => {
    await toExplorer(page);
    const r = await page.evaluate(async () => {
      let maxFly = 0, run = true;
      (function sample() { maxFly = Math.max(maxFly, window.Landing.state().flying); if (run) requestAnimationFrame(sample); })();
      const ids = ['task-telemetry', 'ops-telemetry', 'baseline-telemetry', 'telemetry-debrief', 'data-central', 'ops-telemetry'];
      // the point is clicks landing mid-swap: count those made while the previous change is still fading (.3 s)
      let midFade = 0;
      const t0 = performance.now();
      for (const [k, id] of ids.entries()) {
        if (k > 0 && document.querySelector('.lp-out, .lp-anim')) midFade++;
        document.querySelector(`button.tb[data-build="${id}"]`).click();
        maxFly = Math.max(maxFly, window.Landing.state().flying);
        if (k < ids.length - 1) await new Promise((res) => setTimeout(res, 8));
      }
      const took = performance.now() - t0;
      await new Promise((res) => setTimeout(res, 1000));
      run = false;
      return { took, maxFly, midFade };
    });
    // not a wall-clock limit (a slow runner once took 320 ms for all six): each click after the first came mid-fade
    assert.equal(r.midFade, 5, `clicks 2-6 landed during the previous fade (${r.midFade} of 5; six clicks took ${Math.round(r.took)} ms)`);
    assert.ok(r.maxFly <= 1, `flying reached ${r.maxFly}`);
    assert.deepEqual(await shownBuilds(page), ['ops-telemetry']);
    assert.equal((await state(page)).build, 'ops-telemetry');
    assert.equal(await fadeLeft(page), 0, 'no element still carries a fade class after 1 s');
    assert.equal(await page.evaluate(() => document.querySelectorAll('section.lp-build[inert], article.dz[inert], section.lp-build[aria-hidden]').length), 0);
    assert.deepEqual(errors, []);
  });
});

test('reduced motion: tab clicks swap instantly and send no comets', async () => {
  await withPage({ reducedMotion: 'reduce' }, async (page, errors) => {
    await toExplorer(page);
    const r = await page.evaluate(() => {
      document.querySelector('button.tb[data-build="ops-telemetry"]').click();
      const shown = [...document.querySelectorAll('section.lp-build')].filter((e) => e.getClientRects().length).map((e) => e.dataset.build);
      return { shown, fade: document.querySelectorAll('.lp-in, .lp-out, .lp-anim').length };
    });
    assert.deepEqual(r.shown, ['ops-telemetry'], 'swapped in the same task');
    assert.equal(r.fade, 0);
    await page.click('button.tb[data-build="data-central"]');
    await page.click('section.lp-build[data-build="data-central"] .pk[data-pair="2"]');
    await page.click('button.tb-other');
    await page.click('#lp-other [data-build="role-telemetry"]');
    assert.deepEqual(await shownBuilds(page), ['role-telemetry']);
    assert.equal((await state(page)).comets, 0);
    assert.equal(await page.evaluate(() => document.getAnimations().length), 0);
    assert.deepEqual(errors, []);
  });
});

test('axe: no serious or critical violations with the menu closed and open', async () => {
  await withPage({}, async (page) => {
    await toExplorer(page);
    const run = async (label) => {
      const { violations } = await new AxeBuilder({ page }).analyze();
      const bad = violations.filter((v) => ['serious', 'critical'].includes(v.impact));
      assert.deepEqual(bad.map((v) => `${label} ${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`), []);
    };
    await run('closed');
    await page.click('button.tb-other');
    await page.waitForTimeout(250);
    assert.equal(await page.isVisible('#lp-other'), true);
    await run('open');
  });
});

test('phone (390 x 844): the tabs scroll sideways and the menu panel is fully on screen', async () => {
  await withPage({ viewport: PHONE, hasTouch: true }, async (page, errors) => {
    await page.evaluate(() => {
      const t = document.querySelector('.lp-tabs'), bar = document.getElementById('lp-bar');
      window.scrollTo({ top: t.getBoundingClientRect().top + window.scrollY - bar.offsetHeight - 24, behavior: 'instant' });
    });
    await page.waitForTimeout(250);
    const row = await page.evaluate(() => {
      const t = document.querySelector('.lp-tabs'), cs = getComputedStyle(t);
      return { over: t.scrollWidth > t.clientWidth + 4, ox: cs.overflowX, fr: document.querySelector('.lp-tabsw').classList.contains('fr') };
    });
    assert.ok(row.over, 'the tab row overflows');
    assert.equal(row.ox, 'auto');
    assert.ok(row.fr, 'the right edge fades while more tabs are off to the right');
    // choosing a far tab brings it into the row's view
    await page.evaluate(() => document.querySelector('button.tb[data-build="telemetry-debrief"]').click());
    await page.waitForTimeout(800);
    const far = await page.evaluate(() => {
      const t = document.querySelector('.lp-tabs'), b = document.querySelector('button.tb[data-build="telemetry-debrief"]').getBoundingClientRect(), w = t.getBoundingClientRect();
      return { sl: t.scrollLeft, inView: b.left >= w.left - 1 && b.right <= w.right + 1, fl: document.querySelector('.lp-tabsw').classList.contains('fl') };
    });
    assert.ok(far.sl > 0, 'the row scrolled');
    assert.ok(far.inView, 'the chosen tab is in view');
    assert.ok(far.fl, 'the left edge fades once scrolled');
    // the menu panel opens fully on screen
    await page.click('button.tb-other');
    await page.waitForTimeout(250);
    const m = await page.evaluate(() => {
      const r = document.getElementById('lp-other').getBoundingClientRect();
      return { l: r.left, r: r.right, t: r.top, b: r.bottom, w: document.documentElement.clientWidth, h: window.innerHeight };
    });
    assert.ok(m.l >= 0 && m.r <= m.w && m.t >= 0 && m.b <= m.h, `menu at ${JSON.stringify(m)}`);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), true, 'no horizontal page scroll');
    assert.deepEqual(errors, []);
  });
});

test('pair picker: its right edge fades whenever it overflows, at every width, and not once scrolled to its end', async () => {
  const multi = builds.find((b) => b.pairs.length > 1);
  if (!multi) return;
  for (const width of [900, 1440, 390]) {
    await withPage({ viewport: { width, height: 900 } }, async (page) => {
      await page.evaluate((id) => window.Landing.select(id, 0, { quiet: true }), multi.id);
      await toExplorer(page);
      const read = () => page.evaluate((id) => {
        const k = document.querySelector(`section.lp-build[data-build="${id}"] .lp-pairs`), cs = getComputedStyle(k);
        return { over: k.scrollWidth > k.clientWidth + 2, mask: (cs.maskImage || cs.webkitMaskImage) !== 'none' };
      }, multi.id);
      const r = await read();
      assert.equal(r.mask, r.over, `${width}: faded ${r.mask}, overflowing ${r.over}`);
      if (r.over) {
        await page.evaluate((id) => { const k = document.querySelector(`section.lp-build[data-build="${id}"] .lp-pairs`); k.scrollLeft = k.scrollWidth; }, multi.id);
        await page.waitForTimeout(150);
        assert.equal((await read()).mask, false, `${width}: no fade at its end`);
      }
      if (width === 900) assert.equal(r.over, true, '900: the picker overflows (the case this checks)');
    });
  }
});

test('after the fail-safe gives up (html.lp-off), the explorer controls do nothing', async () => {
  await withPage({}, async (page, errors) => {
    await toExplorer(page);
    await page.evaluate(() => {
      const r = document.documentElement;
      r.classList.remove('lp-js', 'lp-on'); r.classList.add('lp-off');
    });
    const c0 = (await state(page)).comets;
    await page.evaluate(() => {
      document.querySelector('button.tb[data-build="ops-telemetry"]').click();
      document.querySelector('.pk[data-pair="1"]').click();
      document.querySelector('button.tb-other').click();
    });
    assert.equal(await page.evaluate(() => window.Landing.select('task-telemetry')), false);
    const s = await state(page);
    assert.equal(s.build, 'data-central');
    assert.equal(s.pair, 0);
    assert.equal(s.comets, c0);
    assert.equal(await page.evaluate(() => document.getElementById('lp-other').hidden), true);
    assert.deepEqual(errors, []);
  });
});

test('fail-safe after the builds are wrapped: the stacked builds keep their 30px gaps', async () => {
  const ctx = await browser.newContext({ viewport: DESK });
  try {
    const page = await ctx.newPage();
    // landing.js throws during setup, after it has made the .lp-stk box (and before the scene and layout code)
    await page.route('**/assets/js/landing.js', async (route) => {
      const res = await route.fetch();
      const body = await res.text();
      const at = "tabsEl.appendChild(ind);";
      assert.ok(body.includes(at), 'the injection point exists');
      await route.fulfill({ response: res, body: body.replace(at, at + " throw new Error('setup failed after the wrapper');") });
    });
    await page.goto(server.url + '/');
    await page.waitForFunction(() => document.documentElement.classList.contains('lp-off'), null, { timeout: 4000 });
    const r = await page.evaluate(() => {
      const s = [...document.querySelectorAll('section.lp-build')];
      const gaps = s.slice(1).map((e, i) => Math.round(e.getBoundingClientRect().top - s[i].getBoundingClientRect().bottom));
      return { wrapped: !!document.querySelector('.lp-stk'), shown: s.filter((e) => e.getClientRects().length).length, gaps };
    });
    assert.equal(r.wrapped, true, 'the wrapper was made before the throw');
    assert.equal(r.shown, builds.length, 'every build shows');
    assert.deepEqual(r.gaps, builds.slice(1).map(() => 30));
  } finally {
    await ctx.close();
  }
});
