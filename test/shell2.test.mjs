import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import * as cheerio from 'cheerio';
import { chromium } from 'playwright';
import { build } from './helpers/build.mjs';
import { renderMacro, renderTemplate } from './helpers/render.mjs';

const root = resolve(import.meta.dirname, '..');
const site = JSON.parse(readFileSync(join(root, 'src/_data/site.json'), 'utf8'));
const chat = JSON.parse(readFileSync(join(root, 'src/_data/chat.json'), 'utf8'));
const $ = (html) => cheerio.load(html);
const C = 'components/';

test('shellNav: Main nav, brand, the landing link cluster (Résumé a.cv · LinkedIn · Email | AI Builds · Case Studies), no theme toggle', () => {
  const d = $(renderMacro(C + 'shell-nav.njk', 'shellNav', { site }));
  assert.equal(d('nav[aria-label="Main"]').length, 1);
  assert.equal(d('a.sh-brand').attr('href'), '/');
  const nav = d('nav[aria-label="Main"] a');
  assert.deepEqual(nav.map((_, a) => d(a).text()).get(), ['Résumé', 'LinkedIn', 'Email', 'AI Builds', 'Case Studies']);
  assert.ok(nav.eq(0).is('a.cv'));
  assert.equal(nav.eq(0).attr('href'), '/resume/');
  assert.equal(nav.eq(1).attr('href'), site.social[0].href);
  assert.equal(nav.eq(2).attr('href'), site.social[1].href);
  assert.equal(nav.eq(3).attr('href'), '/#builds');
  assert.equal(nav.eq(4).attr('href'), '/#case-studies');
  assert.equal(d('a[href="/resume/"]').length, 1, 'one Résumé link');
  assert.equal(d('.sh-res').length, 0, 'no separate pill');
  assert.equal(d('[aria-hidden="true"].sh-vr').length, 1, 'a hairline between the two groups');
  assert.equal(d('.sh-menu-btn').attr('aria-controls'), 'sh-links');
  assert.equal(d('#sh-links').length, 1);
  assert.equal(d('[data-theme-toggle]').length, 0);
});

test('shellFooter: legal line, LinkedIn and mailto links; only the legal line when the links are hidden', () => {
  const d = $(renderMacro(C + 'shell-footer.njk', 'shellFooter', { site }));
  assert.ok(d('footer').text().includes('© 2026 Stephen Groff.'));
  assert.equal(d('a[href*="linkedin.com"]').length, 1);
  assert.equal(d('a[href^="mailto:"]').length, 1);
  const bare = $(renderMacro(C + 'shell-footer.njk', 'shellFooter', { site, hideLinks: true }));
  assert.equal(bare('footer a').length, 0);
  assert.equal(bare('footer').text().trim(), '© 2026 Stephen Groff.');
});

test('shell layout: dark shell head, shell.css only, no theme script, deferred page scripts', () => {
  const html = renderTemplate('layouts/shell.njk', { site, chat, title: 'Test', content: '<p>hi</p>', scripts: ['/assets/js/x.js'], page: { url: '/x/' } });
  const d = $(html);
  assert.equal(d('html').attr('lang'), 'en');
  assert.ok(d('html').hasClass('sh'));
  assert.equal(d('html').attr('data-theme'), undefined);
  assert.ok(!html.includes('ws-theme'));
  assert.deepEqual(d('link[rel=stylesheet]').map((_, l) => d(l).attr('href')).get(), ['/assets/css/shell.css']);
  assert.ok(d('body').hasClass('sh-root'));
  assert.equal(d('a.sh-skip').attr('href'), '#main');
  assert.equal(d('main#main').text().trim(), 'hi');
  assert.equal(d('footer.sh-foot').length, 1);
  assert.equal(d('script[src="/assets/js/x.js"][defer]').length, 1);
  assert.equal(d('script[type="application/ld+json"]').length, 0);
});

test('shell layout: JSON-LD only on /', () => {
  const home = renderTemplate('layouts/shell.njk', { site, chat, content: '', page: { url: '/' } });
  assert.equal($(home)('script[type="application/ld+json"]').length, 1);
});

test('shell layout: chat panel, chat.js and chat.css only when chatEndpoint is set', () => {
  const base = { site, chat, title: 'Test', content: '', page: { url: '/x/' } };
  const on = $(renderTemplate('layouts/shell.njk', { ...base, chatEndpoint: 'https://chat.example/ask' }));
  assert.equal(on('[data-chat]').length, 1);
  assert.equal(on('script[src="/assets/js/chat.js"]').length, 1);
  assert.equal(on('link[href="/assets/css/chat.css"]').length, 1);
  const off = $(renderTemplate('layouts/shell.njk', base));
  assert.equal(off('[data-chat]').length, 0);
  assert.equal(off('script[src="/assets/js/chat.js"]').length, 0);
  assert.equal(off('link[href="/assets/css/chat.css"]').length, 0);
});

test('built site ships shell.css, Space Grotesk files and licence; shell.css is clean', async () => {
  const dir = await build();
  for (const w of [300, 400, 500, 600, 700]) {
    assert.ok(existsSync(join(dir, `assets/css/fonts/space-grotesk-latin-${w}-normal.woff2`)), String(w));
  }
  assert.ok(existsSync(join(dir, 'assets/css/fonts/space-grotesk-LICENSE.txt')));
  const css = readFileSync(join(dir, 'assets/css/shell.css'), 'utf8');
  assert.match(css, /Space Grotesk/);
  for (const bad of ['Gelasio', 'font-style:italic', 'background-clip:text']) assert.ok(!css.includes(bad), bad);
});

test('focus styles: skip link keeps dark text, pills and circles keep their radius', async () => {
  const html = renderTemplate('layouts/shell.njk', { site, chat, title: 'T', content: '<a class="sh-btn" href="#x">Go</a>', page: { url: '/x/' } });
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1200, height: 800 } });
    await page.setContent(html);
    await page.addStyleTag({ path: join(root, 'src/assets/css/shell.css') });
    const style = (sel) => page.$eval(sel, (el) => { const c = getComputedStyle(el); return { color: c.color, radius: c.borderTopLeftRadius }; });
    await page.keyboard.press('Tab');
    assert.ok(await page.$eval('.sh-skip', (el) => el === document.activeElement));
    assert.equal((await style('.sh-skip')).color, 'rgb(13, 17, 23)');
    assert.ok(parseFloat((await style('.sh-skip')).radius) >= 999);
    await page.focus('.sh-btn');
    assert.ok(parseFloat((await style('.sh-btn')).radius) >= 999, '.sh-btn radius');
    // the cluster's links show a visible ring on keyboard focus
    for (const sel of ['#sh-links a.cv', '#sh-links .sh-ql-go a']) {
      await page.focus(sel);
      assert.notEqual(await page.$eval(sel, (el) => getComputedStyle(el).outlineStyle), 'none', `${sel} ring`);
    }
    await page.$eval('.sh-menu-btn', (el) => { el.hidden = false; el.style.display = 'inline-flex'; });
    await page.focus('.sh-menu-btn');
    assert.equal((await style('.sh-menu-btn')).radius, '50%');
  } finally {
    await browser.close();
  }
});
