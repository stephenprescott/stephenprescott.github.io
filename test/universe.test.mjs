// The black-hole scene module (src/assets/js/universe.js) in a real browser, on a small fixture page
// written into the build output. Headless Chromium has no GPU, so these check API and pixel change, not frame rate.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { build } from './helpers/build.mjs';
import { serve } from './helpers/serve.mjs';

let out;
let server;
let browser;
before(async () => {
  out = await build();
  writeFileSync(join(out, 'universe-fixture.html'), `<!doctype html><html><head><meta charset="utf-8"><title>fixture</title>
<style>html,body{margin:0;background:#000}#hole{position:absolute;left:0;top:0;width:800px;height:600px;display:block}#sky{position:fixed;inset:0;width:100%;height:100%;display:block}</style></head>
<body><canvas id="sky"></canvas><canvas id="hole"></canvas>
<script src="/assets/js/universe.js"></script>
<script>
window.sky = Universe.mountSky(document.getElementById('sky'), { lens: true });
window.hole = Universe.mountHole(document.getElementById('hole'), { size: 1, tilt: -7, cx: .5, cy: .5, infall: 75, comets: false });
window.sky.start(); window.hole.start();
</script></body></html>`);
  server = await serve(out);
  browser = await chromium.launch();
});
after(async () => {
  await browser.close();
  await server.close();
});

async function withPage(opts, fn) {
  const ctx = await browser.newContext({ viewport: { width: 1000, height: 700 }, ...opts });
  try {
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto(server.url + '/universe-fixture.html');
    await fn(page, errors);
  } finally {
    await ctx.close();
  }
}

// pixels of the hole canvas in a box round the core, as a string (runs in the page)
const corePixelsInPage = () => {
  const c = document.getElementById('hole');
  const r = window.hole.coreRect();
  const b = c.getBoundingClientRect();
  const k = c.width / b.width;
  const x = Math.max(0, Math.floor((r.clientX - b.left - 120) * k));
  const y = Math.max(0, Math.floor((r.clientY - b.top - 120) * k));
  const w = Math.max(1, Math.min(c.width - x, Math.floor(240 * k)));
  const h = Math.max(1, Math.min(c.height - y, Math.floor(240 * k)));
  return Array.from(c.getContext('2d').getImageData(x, y, w, h).data).join(',');
};
const corePixels = (page) => page.evaluate(corePixelsInPage);

test('exposes mountSky and mountHole', async () => {
  await withPage({}, async (page) => {
    const api = await page.evaluate(() => ({
      sky: typeof Universe.mountSky,
      hole: typeof Universe.mountHole,
      skyH: Object.keys(window.sky).sort(),
      holeH: Object.keys(window.hole).sort(),
    }));
    assert.equal(api.sky, 'function');
    assert.equal(api.hole, 'function');
    for (const k of ['start', 'stop', 'destroy']) assert.ok(api.skyH.includes(k), `sky.${k}`);
    for (const k of ['pulse', 'start', 'stop', 'setHover', 'coreRect', 'destroy']) assert.ok(api.holeH.includes(k), `hole.${k}`);
  });
});

test('pulse with comet and from does not throw and draws', async () => {
  await withPage({}, async (page, errors) => {
    await page.waitForTimeout(500);
    const a = await corePixels(page);
    await page.evaluate(() => window.hole.pulse({ comet: true, from: { clientX: 700, clientY: 100 }, speed: 1.8 }));
    await page.waitForFunction(({ fn, was }) => new Function("return (" + fn + ")()")() !== was, { fn: corePixelsInPage.toString(), was: a }, { timeout: 2000 });
    // keep watching while the comet lands, spirals in and strikes (the module has no signal for it)
    await page.waitForTimeout(6000);
    assert.deepEqual(errors, []);
  });
});

test('reduced motion draws one still frame', async () => {
  await withPage({ reducedMotion: 'reduce' }, async (page) => {
    await page.waitForTimeout(500);
    const a = await page.evaluate(() => document.getElementById('hole').toDataURL());
    await page.waitForTimeout(500);
    const b = await page.evaluate(() => document.getElementById('hole').toDataURL());
    assert.equal(a, b, 'identical 500ms apart');
    assert.ok(a.length > 5000, 'the canvas holds a picture');
  });
});

test('no console errors', async () => {
  await withPage({}, async (page, errors) => {
    await page.waitForTimeout(1500);
    assert.deepEqual(errors, []);
  });
});
