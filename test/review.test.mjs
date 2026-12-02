import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { chromium } from 'playwright';
import { build } from './helpers/build.mjs';
import { serve } from './helpers/serve.mjs';
import { renderMacro, renderTemplate } from './helpers/render.mjs';

const root = resolve(import.meta.dirname, '..');
const data = (f) => JSON.parse(readFileSync(join(root, 'src/_data', f), 'utf8'));
const site = data('site.json');
const projects = data('projects.json');
const builds = data('builds.json');
const css = ['tokens.css', 'bundle.css', 'site.css'].map((f) => readFileSync(join(root, 'src/assets/css', f), 'utf8')).join('\n');

let dir;
let server;
let browser;
before(async () => {
  dir = await build();
  server = await serve(dir);
  browser = await chromium.launch();
});
after(async () => {
  await browser.close();
  await server.close();
});

test('résumé without JavaScript: every role is in the page, the first role is open, footer links show', async () => {
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto(server.url + '/resume/');
  assert.equal(await page.locator('.sh-foot-links a').first().isVisible(), true);
  assert.equal(await page.locator('details.rs-role').count(), 5);
  assert.equal(await page.locator('details.rs-role[open]').count(), 1);
  assert.equal(await page.locator('details.rs-role').first().locator('.rs-bullets li').first().isVisible(), true);
  assert.equal(await page.locator('[data-rs-toggle-all]').isVisible(), false);
  await ctx.close();
});

test('case-study title and summary are escaped exactly once in <title>, description and og tags', () => {
  const html = renderTemplate('layouts/shell.njk', {
    site, page: { url: '/projects/x/' }, content: '',
    cs: { title: `R&D it's "big"`, summary: `A & B's <summary>` },
  });
  assert.match(html, /<title>R&amp;D it&#39;s &quot;big&quot; — Stephen Groff<\/title>/);
  assert.match(html, /<meta name="description" content="A &amp; B&#39;s &lt;summary&gt;">/);
  assert.match(html, /<meta property="og:title" content="R&amp;D it&#39;s &quot;big&quot;">/);
  assert.doesNotMatch(html, /&amp;amp;|&amp;#39;/);
});

test('built case-study page has single-escaped title for a title with special characters', async () => {
  const html = readFileSync(join(dir, 'projects/data-central/index.html'), 'utf8');
  assert.match(html, /<title>Data Central: the journey of one row — Stephen Groff<\/title>/);
});

test('sitemap lists every case study, not just the first', () => {
  const xml = readFileSync(join(dir, 'sitemap.xml'), 'utf8');
  const slugs = projects.filter((p) => p.caseStudy).map((p) => p.slug);
  assert.ok(slugs.length >= 2);
  for (const s of slugs) assert.ok(xml.includes(`${site.url}/projects/${s}/`), s);
});

test('a project card links to its case study when it has one and no explicit href', () => {
  const html = renderMacro('components/project-grid.njk', 'projectGrid', {
    projects: [
      { slug: 'x', title: 'X', tags: [], caseStudy: {} },
      { slug: 'y', title: 'Y', tags: [], caseStudy: {}, href: 'https://example.org/y' },
      { slug: 'z', title: 'Z', tags: [] },
    ],
  });
  assert.match(html, /href="\/projects\/x\/"/);
  assert.match(html, /href="https:\/\/example\.org\/y"/);
  assert.doesNotMatch(html, /href="\/projects\/z\/"/);
});

test('Résumé link renders in the shell nav only when site.resume is set', () => {
  const base = { page: { url: '/projects/' }, content: '', title: 'Projects' };
  const withResume = renderTemplate('layouts/shell.njk', { ...base, site: { ...site, resume: '/resume/' } });
  assert.match(withResume, /<a class="cv" href="\/resume\/">Résumé<\/a>/);
  const without = renderTemplate('layouts/shell.njk', { ...base, site: { ...site, resume: '' } });
  assert.doesNotMatch(without, /Résumé/);
});

test('375px: nav, footer, breadcrumb and mailto links meet the 44px touch target', async () => {
  const ctx = await browser.newContext({ viewport: { width: 375, height: 800 } });
  const lacking = [];
  for (const [path, sels] of [
    ['/resume/', ['.sh-brand', '.sh-foot-links a', '.rs-contact a', '.rs-pdf', '.rs-jump a', '.rs-role summary', '.rs-more']],
    ['/', ['#lp-links a', '.tb', '.pk', 'a.tw', '.dz-read']],
    ['/projects/', ['.sh-brand', '.sh-menu-btn', '.sh-foot-links a', '.sh-links a']],
    ['/projects/data-central/', ['.sh-brand', '.sh-foot-links a', '.ws-crumbs .ws-link']],
  ]) {
    const page = await ctx.newPage();
    await page.goto(server.url + path);
    if (sels.includes('.sh-links a')) await page.click('.sh-menu-btn'); // the collapsed menu's links
    if (path === '/') await page.waitForFunction(() => window.Landing, null, { timeout: 30000 });
    for (const sel of sels) {
      // on / one dossier shows at a time: first show a pair that has this link (read from builds.json)
      const has = path === '/' && { 'a.tw': (p) => p.tool.open, '.dz-read': (p) => p.caseStudy && p.caseStudy.href }[sel];
      if (has) {
        const b = builds.find((x) => x.pairs.some(has));
        await page.evaluate(([id, i]) => window.Landing.select(id, i, { quiet: true }), [b.id, b.pairs.findIndex(has)]);
        await page.waitForTimeout(400);
      }
      const heights = await page.$$eval(sel, (els) => els.filter((e) => e.offsetParent).map((e) => e.getBoundingClientRect().height));
      assert.ok(heights.length > 0, `${path} ${sel} not found`);
      for (const h of heights) if (h < 43.5) lacking.push(`${path} ${sel} ${h}`);
    }
    await page.close();
  }
  assert.deepEqual(lacking, []);
  await ctx.close();
});

test('phones (JS on, 390 and 320): Résumé stays in the bar beside the menu button; the menu holds the other four links', async () => {
  const lacking = [];
  for (const width of [390, 320]) {
    const ctx = await browser.newContext({ viewport: { width, height: 800 } });
    for (const path of ['/projects/', '/projects/data-central/', '/404.html']) {
      const page = await ctx.newPage();
      await page.goto(server.url + path);
      const at = `${width} ${path}`;
      const box = (sel) => page.$eval(sel, (e) => e.getBoundingClientRect().toJSON());
      const others = ['LinkedIn', 'Email', 'AI Builds', 'Case Studies'];
      const visible = async (label) => page.locator('#sh-links').getByRole('link', { name: label, exact: true }).isVisible();
      // closed: Résumé shows in the bar, between the name and the menu button, and the other four are hidden
      if (!(await page.locator('#sh-links a.cv').isVisible())) lacking.push(`${at} Résumé hidden`);
      const [cv, bar, brand, btn] = await Promise.all(['#sh-links a.cv', '.sh-nav', '.sh-brand', '.sh-menu-btn'].map(box));
      if (cv.top < bar.top - 0.5 || cv.bottom > bar.bottom + 0.5) lacking.push(`${at} Résumé not in the bar ${JSON.stringify(cv)}`);
      if (cv.left < brand.right || cv.right > btn.left) lacking.push(`${at} Résumé overlaps the name or the button`);
      if (cv.height < 43.5) lacking.push(`${at} Résumé target ${cv.height}`);
      for (const l of others) if (await visible(l)) lacking.push(`${at} ${l} visible with the menu closed`);
      // open: the four show in the menu, Résumé stays in the bar
      await page.click('.sh-menu-btn');
      for (const l of others) if (!(await visible(l))) lacking.push(`${at} ${l} not in the open menu`);
      const cvOpen = await box('#sh-links a.cv');
      if (Math.abs(cvOpen.top - cv.top) > 0.5) lacking.push(`${at} Résumé moved when the menu opened`);
      const { sw, iw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth }));
      if (sw > iw) lacking.push(`${at} scrollWidth ${sw}`);
      await page.close();
    }
    await ctx.close();
  }
  assert.deepEqual(lacking, []);
});

test('phone (390): the shell menu button on /projects/ flips aria-expanded and shows, then hides, the four links', async () => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 800 } });
  try {
    const page = await ctx.newPage();
    await page.goto(server.url + '/projects/');
    const four = ['LinkedIn', 'Email', 'AI Builds', 'Case Studies'];
    const shown = () => Promise.all(four.map((l) => page.locator('#sh-links').getByRole('link', { name: l, exact: true }).isVisible()));
    const btn = page.locator('.sh-menu-btn');
    assert.equal(await btn.getAttribute('aria-expanded'), 'false');
    assert.deepEqual(await shown(), [false, false, false, false], 'closed: the four are hidden');
    await btn.click();
    assert.equal(await btn.getAttribute('aria-expanded'), 'true');
    assert.deepEqual(await shown(), [true, true, true, true], 'open: the four show');
    await btn.click();
    assert.equal(await btn.getAttribute('aria-expanded'), 'false');
    assert.deepEqual(await shown(), [false, false, false, false], 'closed again: the four are hidden');
  } finally {
    await ctx.close();
  }
});

const W = 'Antidisestablishmentarianism'.repeat(3);
const C = 'components/';
const cases = {
  hero: () => renderMacro(C + 'hero.njk', 'hero', { eyebrow: W, title: W, body: W }),
  sectionHeading: () => renderMacro(C + 'section-heading.njk', 'sectionHeading', { eyebrow: W, title: W }),
  featureCard: () => renderMacro(C + 'feature-card.njk', 'featureCard', { eyebrow: W, title: W, body: W }),
  articleList: () => renderMacro(C + 'article-list.njk', 'articleList', { items: [{ title: W, meta: W, href: '/a/' }] }),
  caseStudyHeader: () => renderMacro(C + 'case-study-header.njk', 'caseStudyHeader', { eyebrow: W, title: W, summary: W, meta: [{ label: W, value: W }] }),
  caseStudySection: () => renderMacro(C + 'case-study-section.njk', 'caseStudySection', { label: W, title: W, $caller: `<p>${W}</p>` }),
  projectNav: () => renderMacro(C + 'project-nav.njk', 'projectNav', { prev: { title: W, href: '/p/' }, next: { title: W, href: '/n/' } }),
  stat: () => renderMacro(C + 'stat.njk', 'stat', { value: W, label: W, note: W }),
  skillGroup: () => renderMacro(C + 'skill-group.njk', 'skillGroup', { title: W, skills: [W] }),
  timeline: () => renderMacro(C + 'timeline.njk', 'timeline', { items: [{ period: W, title: W, org: W, body: W }] }),
  navbar: () => renderMacro(C + 'navbar.njk', 'navbar', { brand: W, links: [{ label: W, href: '#' }] }),
  footer: () => renderMacro(C + 'footer.njk', 'footer', { brand: W, columns: [{ title: W, links: [{ label: W, href: '#' }] }], legal: W }),
  breadcrumbs: () => renderMacro(C + 'breadcrumbs.njk', 'breadcrumbs', { items: [{ label: W, href: '/' }, { label: W }] }),
  figure: () => renderMacro(C + 'figure.njk', 'figure', { src: '/x.png', alt: '', caption: W }),
  projectGrid: () => renderMacro(C + 'project-grid.njk', 'projectGrid', { projects: [{ title: W, eyebrow: W, summary: W, href: '/p/', tags: [W] }] }),
};

test('320px: an unbroken 84-character word never causes horizontal scroll in any component', async () => {
  const ctx = await browser.newContext({ viewport: { width: 320, height: 800 } });
  const page = await ctx.newPage();
  const overflowing = [];
  for (const [name, render] of Object.entries(cases)) {
    await page.setContent(`<!doctype html><html data-theme="dark"><head><meta name="viewport" content="width=device-width"><style>${css}</style></head><body class="ws-root"><section class="ws-section"><div class="ws-container">${render()}</div></section></body></html>`);
    const w = await page.evaluate(() => document.documentElement.scrollWidth);
    if (w > 320) overflowing.push(`${name} ${w}`);
  }
  assert.deepEqual(overflowing, []);
  await ctx.close();
});

test('each case study that holds placeholder text carries its own placeholder flag', () => {
  for (const p of projects.filter((x) => x.caseStudy)) {
    const text = JSON.stringify(p.caseStudy);
    if (/Placeholder/.test(text)) assert.equal(p.caseStudy.placeholder, true, `${p.slug} caseStudy needs placeholder:true`);
  }
});
