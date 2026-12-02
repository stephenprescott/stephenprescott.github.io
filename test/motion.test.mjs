import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { build } from './helpers/build.mjs';
import { serve } from './helpers/serve.mjs';
import { renderMacro } from './helpers/render.mjs';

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

test('landing page: reduced motion leaves no running animations', async () => {
  const ctx = await browser.newContext({ reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  await page.goto(server.url + '/');
  await page.waitForFunction(() => !!window.Landing);
  await page.waitForTimeout(200);
  assert.equal(await page.evaluate(() => document.getAnimations().length), 0);
  await ctx.close();
});

test('landing page loads universe.js and landing.js, and no longer loads motion.js, motion.css or the old landing scripts', async () => {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  const res = await page.goto(server.url + '/');
  assert.equal(res.status(), 200);
  for (const s of ['universe.js', 'landing.js']) assert.equal(await page.locator(`script[src="/assets/js/${s}"]`).count(), 1, s);
  for (const sel of ['link[href="/assets/css/motion.css"]', 'script[src="/assets/js/motion.js"]', 'script[src="/assets/js/roles.js"]', 'script[src="/assets/js/filter.js"]', 'script[src="/assets/js/hero-scene.js"]', 'script[src="/assets/js/landing-chart.js"]', '[data-reveal]']) assert.equal(await page.locator(sel).count(), 0, sel);
  await ctx.close();
});

test('stat: count is opt-in; data-count carries the number', () => {
  assert.ok(!renderMacro('components/stat.njk', 'stat', { value: '12', label: 'L' }).includes('data-count'));
  assert.match(renderMacro('components/stat.njk', 'stat', { value: '12+', label: 'L', count: true }), /data-count="12"/);
});
