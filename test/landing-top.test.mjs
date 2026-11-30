// The v2 landing page's top screen and descent (src/assets/js/landing.js + landing.css) in a real browser:
// the rotating capability cards, the black hole's size and its fade-out edges, the scene failing, and no
// horizontal scroll. Headless Chromium has no GPU, so these check state and geometry, never frame rate.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { build } from './helpers/build.mjs';
import { serve } from './helpers/serve.mjs';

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

// Open / in a fresh context; collects page errors and console errors. `setup(page)` runs before navigation;
// `ready` waits for landing.js to enhance the page (false: for tests where it must not).
async function withPage(opts, fn) {
  const { setup, ready = true, ...ctxOpts } = opts;
  const ctx = await browser.newContext({ viewport: DESK, ...ctxOpts });
  try {
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    if (setup) await setup(page);
    await page.goto(server.url + '/');
    if (ready) await page.waitForFunction(() => document.documentElement.classList.contains('lp-on') && window.Landing, null, { timeout: 30000 });
    await fn(page, errors);
  } finally {
    await ctx.close();
  }
}
const card = (page) => page.evaluate(() => window.Landing.state().card);
const box = (page, sel) => page.locator(sel).first().evaluate((e) => e.getBoundingClientRect().toJSON());

test('enhanced: html.lp-on, Landing.state() and Landing.flyTo, one build and one dossier showing', async () => {
  await withPage({}, async (page, errors) => {
    const s = await page.evaluate(() => window.Landing.state());
    assert.deepEqual(Object.keys(s).sort(), ['build', 'card', 'comets', 'flying', 'pair']);
    assert.equal(s.card, 0);
    assert.equal(s.build, 'data-central');
    assert.equal(s.pair, 0);
    assert.equal(await page.evaluate(() => typeof window.Landing.flyTo), 'function');
    const shown = await page.evaluate(() => ({
      builds: [...document.querySelectorAll('section.lp-build')].filter((e) => e.getClientRects().length).map((e) => e.dataset.build),
      dz: [...document.querySelectorAll('article.dz')].filter((e) => e.getClientRects().length).length,
      cards: [...document.querySelectorAll('.lp-card')].filter((e) => getComputedStyle(e).visibility === 'visible').length,
    }));
    assert.deepEqual(shown.builds, ['data-central']);
    assert.equal(shown.dz, 1);
    assert.equal(shown.cards, 1);
    assert.deepEqual(errors, []);
  });
});

test('cards rotate every 4.32 s', async () => {
  await withPage({}, async (page) => {
    // Timed from one change to the next (card 1 -> 2), so the time to page-ready is not counted. landing.js counts
    // each frame as at most 100 ms (a long frame or a throttled tab never skips a card), so under a loaded test run
    // the wall clock can run long: the check sums the same clamped frame times, and the wall clock is only checked
    // for not being early.
    const r = await page.evaluate(() => new Promise((res) => {
      let t1 = 0, last = 0, clamped = 0;
      (function poll(t) {
        const c = window.Landing.state().card;
        if (t1) clamped += Math.min(100, t - last);
        last = t;
        if (c === 1 && !t1) t1 = t;
        if (c === 2) return res({ wall: t - t1, clamped });
        requestAnimationFrame(poll);
      })(performance.now());
    }));
    assert.ok(r.wall >= 4000, `card 1 -> 2 after ${Math.round(r.wall)} ms of wall clock: too early`);
    assert.ok(r.clamped >= 4000 && r.clamped <= 4700, `card 1 -> 2 took ${Math.round(r.clamped)} ms of clamped frame time`);
  });
});

test('hover on the title pauses; hover on empty card area does not', async () => {
  await withPage({}, async (page) => {
    const h2 = await box(page, '.lp-card.on h2');
    await page.mouse.move(h2.x + h2.width / 2, h2.y + h2.height / 2);
    await page.waitForTimeout(5000);
    assert.equal(await card(page), 0, 'paused while the pointer is on the title');
    // 300px left of the text, kept inside #lp-cards (at 1440 the title is wide enough that 300px left of it
    // can fall outside the card area, which would test pointerleave instead).
    const cards = await box(page, '#lp-cards');
    const x = Math.max(cards.x + 8, h2.x - 300);
    assert.ok(x < h2.x - 50 && x > cards.x, 'the point is in the card area, clear of the text');
    await page.mouse.move(x, h2.y + h2.height / 2);
    await page.mouse.move(x + 2, h2.y + h2.height / 2);
    await page.waitForFunction(() => window.Landing.state().card === 1, null, { timeout: 6000 });
  });
});

test('focus inside the card pauses', async () => {
  await withPage({}, async (page) => {
    await page.evaluate(() => document.querySelector('.lp-card.on a.lp-prove').focus());
    await page.waitForTimeout(5000);
    assert.equal(await card(page), 0);
    await page.evaluate(() => document.activeElement.blur());
    await page.waitForFunction(() => window.Landing.state().card === 1, null, { timeout: 6000 });
  });
});

test('reduced motion: no rotation and a still hole', async () => {
  await withPage({ reducedMotion: 'reduce' }, async (page, errors) => {
    await page.waitForTimeout(6000);
    assert.equal(await card(page), 0);
    assert.equal(await page.evaluate(() => document.getAnimations().length), 0);
    const a = await page.evaluate(() => document.getElementById('lp-hole').toDataURL());
    await page.waitForTimeout(400);
    const b = await page.evaluate(() => document.getElementById('lp-hole').toDataURL());
    assert.equal(a, b, 'the explorer hole is still');
    // a still hole in the first screen
    assert.equal(await page.locator('#lp-mark canvas').count(), 1);
    assert.deepEqual(errors, []);
  });
});

// Ruling P: reduced motion shows all five cards stacked, as without script; nothing rotates, every "prove it" is reachable.
test('reduced motion: all five cards show, stacked, and Tab reaches all five "prove it" links', async () => {
  await withPage({ reducedMotion: 'reduce' }, async (page, errors) => {
    const r = await page.evaluate(() => {
      const op = (node) => { let o = 1; for (let e = node; e && e.nodeType === 1; e = e.parentElement) o *= parseFloat(getComputedStyle(e).opacity); return o; };
      const cards = [...document.querySelectorAll('.lp-card')];
      const b = cards.map((e) => e.getBoundingClientRect());
      return {
        n: cards.length,
        shown: cards.filter((e) => e.getClientRects().length && op(e) === 1 && getComputedStyle(e).visibility === 'visible').length,
        overlaps: b.flatMap((x, i) => b.slice(i + 1).filter((y) => x.left < y.right && y.left < x.right && x.top < y.bottom && y.top < x.bottom)).length,
      };
    });
    assert.deepEqual(r, { n: 5, shown: 5, overlaps: 0 });
    const reached = new Set();
    for (let i = 0; i < 20; i++) {
      await page.keyboard.press('Tab');
      const a = await page.evaluate(() => {
        const e = document.activeElement, c = e.closest('.lp-card');
        return { prove: e.matches('a.lp-prove') && !!c, card: c ? c.dataset.card : null, text: e.textContent.trim(), visible: e.getClientRects().length > 0 };
      });
      if (a.prove && a.visible) reached.add(a.card);
      if (a.text === 'Résumé') break;
    }
    assert.equal(reached.size, 5, `"prove it" links reached: ${[...reached].join(', ')}`);
    assert.deepEqual(errors, []);
  });
});

// Ruling P: with motion, screen readers get one static list of the five cards; the rotating deck is hidden from them.
test('motion on: a static list of the five cards for screen readers, and the rotating deck is aria-hidden', async () => {
  await withPage({}, async (page, errors) => {
    assert.equal(await page.getAttribute('#lp-cards .lp-deck', 'aria-hidden'), 'true');
    const cards = page.locator('#lp-cards');
    assert.equal(await cards.getByRole('listitem').count(), 5, 'five items in the accessibility tree');
    const links = cards.getByRole('link');
    assert.equal(await links.count(), 5, 'five links in the accessibility tree (none from the deck)');
    const titles = await page.$$eval('.lp-deck .lp-card h2', (hs) => hs.map((h) => h.textContent.trim()));
    for (const [i, t] of titles.entries()) {
      assert.equal(await links.nth(i).getAttribute('href'), await page.locator('.lp-deck a.lp-prove').nth(i).getAttribute('href'));
      assert.match(await links.nth(i).textContent(), new RegExp(`prove it: ${t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`));
    }
    assert.match(await cards.ariaSnapshot(), /listitem/);
    // keyboard focus on a list link shows its card, with the ring on that card's own "prove it"
    for (let i = 0; i < 6; i++) {
      await page.keyboard.press('Tab');
      if (await page.evaluate(() => document.activeElement.matches('.lp-sr-cards a[data-card="2"]'))) break;
    }
    const f = await page.evaluate(() => {
      const on = document.querySelector('.lp-card.on'), a = on.querySelector('a.lp-prove'), cs = getComputedStyle(a);
      return { card: window.Landing.state().card, kf: a.classList.contains('kf'), ring: cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0 };
    });
    assert.deepEqual(f, { card: 2, kf: true, ring: true });
    assert.deepEqual(errors, []);
  });
});

test('disk size: about 420px across at 1440 x 900', async () => {
  await withPage({}, async (page) => {
    const d = await page.evaluate(() => window.Landing._hole().coreRect().disk * 2);
    assert.ok(d >= 390 && d <= 450, `disk ${d}`);
  });
});

test('no straight edge right of the hole: inline mask, canvas reaches past the glow', async () => {
  await withPage({}, async (page) => {
    const check = async (where) => {
      const r = await page.evaluate(() => {
        const cv = document.getElementById('lp-hole');
        const c = window.Landing._hole().coreRect();
        return { mask: cv.style.maskImage || cv.style.webkitMaskImage, w: cv.offsetWidth, need: c.x + 2.3 * c.disk };
      });
      assert.match(r.mask, /linear-gradient/, `${where}: inline mask`);
      assert.ok(r.w >= r.need, `${where}: canvas ${r.w}px wide, glow reaches ${Math.round(r.need)}px`);
    };
    await check('top');
    await page.evaluate(() => document.getElementById('builds').scrollIntoView({ behavior: 'instant' }));
    await page.waitForTimeout(300);
    await check('at #builds');
  });
});

test('the descent: scrolling fades the hero, shows the explorer and settles the hole beside it', async () => {
  await withPage({}, async (page) => {
    const top = await page.evaluate(() => ({ hero: +getComputedStyle(document.getElementById('top')).opacity, ex: +getComputedStyle(document.getElementById('builds')).opacity }));
    assert.equal(top.hero, 1);
    assert.equal(top.ex, 0);
    // past the end of the descent (the explorer's top reaching the sticky bar)
    await page.evaluate(() => window.scrollTo({ top: document.getElementById('builds').getBoundingClientRect().top + window.scrollY, behavior: 'instant' }));
    await page.waitForTimeout(400);
    const r = await page.evaluate(() => {
      const c = window.Landing._hole().coreRect();
      return {
        hero: +getComputedStyle(document.getElementById('top')).opacity,
        ex: +getComputedStyle(document.getElementById('builds')).opacity,
        stuck: document.getElementById('lp-bar').classList.contains('stuck'),
        holeX: c.clientX, exRight: document.getElementById('builds').getBoundingClientRect().right,
        transform: document.getElementById('lp-hole').style.transform,
      };
    });
    assert.equal(r.hero, 0);
    assert.equal(r.ex, 1);
    assert.equal(r.stuck, true, 'the link row is the sticky bar');
    assert.equal(r.transform, '', 'the hole has settled');
    assert.ok(r.holeX > r.exRight, 'the hole sits right of the explorer');
  });
});

// Everything readable: every card, title, build, dossier and link shown at full opacity, and the cards not overlapping
// (runs in the page; true once it holds).
const readableInPage = () => {
  const op = (node) => { let o = 1; for (let e = node; e && e.nodeType === 1; e = e.parentElement) o *= parseFloat(getComputedStyle(e).opacity); return o; };
  const vis = (sel) => { const l = [...document.querySelectorAll(sel)]; return l.length > 0 && l.every((e) => e.getClientRects().length > 0 && op(e) === 1 && getComputedStyle(e).visibility === 'visible'); };
  const b = [...document.querySelectorAll('.lp-card')].map((e) => e.getBoundingClientRect());
  const apart = b.every((x, i) => b.every((y, j) => j <= i || !(x.left < y.right && y.left < x.right && x.top < y.bottom && y.top < x.bottom)));
  return b.length === 5 && apart && ['.lp-card', '.lp-card h2', '.lp-card p', 'section.lp-build', 'article.dz', '#lp-links a'].every(vis);
};

// The fail-safe: whichever way the scripts fail, the page falls back to the static layout within about 4 s.
const failures = [
  ['universe.js blocked', '**/assets/js/universe.js', (route) => route.abort()],
  ['landing.js blocked', '**/assets/js/landing.js', (route) => route.abort()],
  ['landing.js throws during setup', '**/assets/js/landing.js', (route) => route.fulfill({ contentType: 'text/javascript', body: "document.documentElement.classList.add('lp-on'); throw new Error('setup failed');" })],
  ['landing.js never enhances', '**/assets/js/landing.js', (route) => route.fulfill({ contentType: 'text/javascript', body: '/* nothing */' })],
];
for (const [name, url, handler] of failures) {
  test(`fail-safe (${name}): all five cards and every build readable within 4 s, no other errors`, async () => {
    await withPage({ ready: false, setup: (page) => page.route(url, handler) }, async (page, errors) => {
      await page.waitForFunction(new Function('return (' + readableInPage.toString() + ')()'), null, { timeout: 4000 + (/never/.test(name) ? 1500 : 0), polling: 100 });
      const cls = await page.evaluate(() => [...document.documentElement.classList]);
      assert.ok(!cls.includes('lp-on') && !cls.includes('lp-js') && cls.includes('lp-off'), cls.join(' '));
      assert.ok(cls.includes('js'), 'html.js stays (the shell and the chat key on it)');
      assert.deepEqual(errors.filter((e) => !/Failed to load resource|setup failed/.test(e)), []);
    });
  });
}

test('fail-safe: an error from landing.js after the page is ready leaves it enhanced', async () => {
  await withPage({}, async (page, errors) => {
    // make landing.js's own code throw: its next layout() reads getComputedStyle(bar).marginTop
    await page.evaluate(() => {
      const gcs = window.getComputedStyle;
      window.getComputedStyle = () => null;
      window.dispatchEvent(new Event('resize'));
      setTimeout(() => { window.getComputedStyle = gcs; }, 400);
    });
    await page.waitForTimeout(900);
    assert.ok(errors.some((e) => /marginTop|null/.test(e)), `landing.js threw: ${errors.join(' | ')}`);
    const cls = await page.evaluate(() => [...document.documentElement.classList]);
    assert.ok(cls.includes('lp-on') && cls.includes('lp-js') && cls.includes('js') && !cls.includes('lp-off'), cls.join(' '));
  });
});

// The link row scrolled away, or opaque: never transparent over the explorer (runs in the page).
const barClearInPage = () => {
  const bar = document.getElementById('lp-bar'), r = bar.getBoundingClientRect();
  return r.bottom <= 0 || getComputedStyle(bar, '::before').opacity === '1';
};
test('without the landing script the link row does not sit over the content when scrolled', async () => {
  for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }, { width: 320, height: 640 }]) {
    for (const opts of [{ javaScriptEnabled: false }, { setup: (page) => page.route('**/assets/js/universe.js', (route) => route.abort()) }]) {
      await withPage({ ready: false, viewport, ...opts }, async (page) => {
        await page.waitForLoadState('load');
        await page.evaluate(() => window.scrollTo({ top: 1600, behavior: 'instant' }));
        await page.waitForTimeout(150);
        assert.equal(await page.evaluate(barClearInPage), true, `${viewport.width} js=${opts.javaScriptEnabled !== false}`);
      });
    }
  }
});

test('the sticky bar keeps its background after a resize while scrolled', async () => {
  for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
    await withPage({ viewport }, async (page) => {
      await page.evaluate(() => window.scrollTo({ top: document.getElementById('builds').getBoundingClientRect().top + window.scrollY, behavior: 'instant' }));
      await page.waitForTimeout(200);
      await page.setViewportSize({ width: viewport.width, height: viewport.height - 56 });
      await page.waitForTimeout(400);
      await page.evaluate(() => window.scrollBy({ top: -200, behavior: 'instant' }));
      await page.waitForTimeout(200);
      const r = await page.evaluate(() => {
        const bar = document.getElementById('lp-bar');
        return { top: bar.getBoundingClientRect().top, stuck: bar.classList.contains('stuck') };
      });
      assert.ok(Math.abs(r.top) < 1, `${viewport.width}: the bar is stuck at the top (${r.top})`);
      assert.equal(r.stuck, true, `${viewport.width}: .stuck`);
      await page.waitForFunction(() => getComputedStyle(document.getElementById('lp-bar'), '::before').opacity === '1', null, { timeout: 1000 });
    });
  }
});

// A phone's URL bar showing or hiding changes only the viewport height, by less than ~120px: nothing may jump.
test('phone (390): the URL bar hiding or showing (780 <-> 844 tall) moves nothing, and an open menu stays open', async () => {
  await withPage({ viewport: { width: 390, height: 780 }, hasTouch: true }, async (page, errors) => {
    const where = () => page.evaluate(() => {
      const name = document.querySelector('section.lp-build.on h2.lp-bname'), m = document.getElementById('lp-other');
      return {
        pad: document.getElementById('top').style.paddingTop,
        nameY: Math.round(name.getBoundingClientRect().top + window.scrollY),
        open: !m.hidden && document.querySelector('button.tb-other').getAttribute('aria-expanded') === 'true',
        focusInMenu: m.contains(document.activeElement),
      };
    });
    // the menu open, with focus inside it, its panel in view
    await page.evaluate(() => {
      const t = document.querySelector('.lp-tabs'), bar = document.getElementById('lp-bar');
      window.scrollTo({ top: t.getBoundingClientRect().top + window.scrollY - bar.offsetHeight - 24, behavior: 'instant' });
    });
    await page.waitForTimeout(250);
    await page.click('button.tb-other');
    await page.waitForTimeout(250);
    const r0 = await where();
    assert.equal(r0.open, true, 'the menu is open');
    assert.equal(r0.focusInMenu, true, 'focus is in the menu');
    for (const height of [844, 780]) {
      await page.setViewportSize({ width: 390, height });
      await page.waitForTimeout(450);
      const r = await where();
      assert.equal(r.pad, r0.pad, `${height}: hero padding`);
      assert.equal(r.nameY, r0.nameY, `${height}: the first build's name`);
      assert.equal(r.open, true, `${height}: the menu stays open`);
      assert.equal(r.focusInMenu, true, `${height}: focus stays in the menu`);
      const m = await page.evaluate(() => { const b = document.getElementById('lp-other').getBoundingClientRect(); return { l: b.left, r: b.right, w: document.documentElement.clientWidth }; });
      assert.ok(m.l >= 0 && m.r <= m.w, `${height}: the menu panel stays on screen ${JSON.stringify(m)}`);
    }
    assert.deepEqual(errors, []);
  });
});

test('keyboard focus shows a ring on the link row', async () => {
  await withPage({}, async (page) => {
    const ring = () => page.evaluate(() => { const s = getComputedStyle(document.activeElement); return { el: document.activeElement.textContent.trim(), style: s.outlineStyle, w: parseFloat(s.outlineWidth) }; });
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press('Tab');
      const r = await ring();
      if (r.el === 'Résumé') break;
    }
    const seenNames = [];
    for (let i = 0; i < 5; i++) {
      const r = await ring();
      seenNames.push(r.el);
      assert.ok(r.style !== 'none' && r.w > 0, `${r.el}: keyboard focus ring (${r.style} ${r.w})`);
      await page.keyboard.press('Tab');
    }
    assert.deepEqual(seenNames, ['Résumé', 'LinkedIn', 'Email', 'AI Builds', 'Case Studies']);
  });
});

test('no horizontal scroll at 320, 390, 1024 and 1440', async () => {
  for (const width of [320, 390, 1024, 1440]) {
    await withPage({ viewport: { width, height: 844 } }, async (page) => {
      for (const y of [0, 'builds', 'end']) {
        await page.evaluate((y) => {
          if (y === 'builds') document.getElementById('builds').scrollIntoView({ behavior: 'instant' });
          else window.scrollTo({ top: y === 'end' ? document.documentElement.scrollHeight : 0, behavior: 'instant' });
        }, y);
        await page.waitForTimeout(150);
        const r = await page.evaluate(() => {
          window.scrollTo({ left: 400, behavior: 'instant' });
          return { sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, sx: window.scrollX };
        });
        assert.equal(r.sx, 0, `${width} @ ${y}: scrolled sideways`);
        assert.ok(r.sw <= r.cw, `${width} @ ${y}: scrollWidth ${r.sw} > ${r.cw}`);
      }
    });
  }
});

test('phone (390 x 844): the hole sits above the explorer and the canvas reaches up past its glow', async () => {
  await withPage({ viewport: { width: 390, height: 844 } }, async (page) => {
    await page.evaluate(() => document.getElementById('builds').scrollIntoView({ behavior: 'instant' }));
    await page.waitForTimeout(300);
    const r = await page.evaluate(() => {
      const cv = document.getElementById('lp-hole'), c = window.Landing._hole().coreRect();
      return { mask: cv.style.maskImage, top: parseFloat(cv.style.top), disk: c.disk, holeY: c.clientY, tabs: document.querySelector('.lp-tabsw').getBoundingClientRect().top };
    });
    assert.equal(r.mask, '', 'phones keep the CSS bottom fade');
    assert.ok(-r.top >= 1.4 * r.disk - 1, 'canvas extended upward by 1.4 disk radii');
    assert.ok(r.holeY < r.tabs, 'the hole is above the tabs');
  });
});
