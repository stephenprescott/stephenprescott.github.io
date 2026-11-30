import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { build } from './helpers/build.mjs';
import * as cheerio from 'cheerio';
import { buildCaseStudies } from '../lib/case-studies.mjs';

const root = resolve(import.meta.dirname, '..');
const read = (dir, p) => readFileSync(join(dir, p), 'utf8');

test('projects index page has heading, filterable grid and footer', async () => {
  const html = read(await build(), 'projects/index.html');
  assert.match(html, /<h2 class="ws-section-title">Projects<\/h2>/);
  assert.match(html, /ws-grid-wrap/);
  assert.match(html, /class="ws-tags ws-filter" hidden/);
  assert.match(html, /\/assets\/js\/filter\.js/);
  assert.match(html, /<footer class="sh-foot">/);
});

test('case study page: breadcrumbs, header, Problem/Approach/Result, project nav', async () => {
  const dir = await build();
  const html = read(dir, 'projects/data-central/index.html');
  assert.match(html, /<span aria-current="page">/);
  assert.match(html, /class="ws-root ws-case-head"/);
  for (const label of ['Problem', 'Approach', 'Result']) assert.match(html, new RegExp(`<p class="ws-eyebrow">${label}</p>`));
  assert.match(html, /class="ws-root ws-pnav"/);
  assert.match(html, /href="\/projects\/task-execution\/"/, 'next link');
  const second = read(dir, 'projects/task-execution/index.html');
  assert.match(second, /href="\/projects\/data-central\/"/, 'previous link');
});

test('404 page exists with the not-found block', async () => {
  const html = read(await build(), '404.html');
  assert.match(html, /class="ws-404-code"/);
  assert.match(html, /Back to home/);
});

test('projects index, case study and 404 sit on the dark shell with content styles', async () => {
  const dir = await build();
  for (const p of ['projects/index.html', 'projects/data-central/index.html', '404.html']) {
    const d = cheerio.load(read(dir, p));
    assert.ok(d('body').hasClass('sh-root'), p + ' body.sh-root');
    assert.ok(d('html').hasClass('sh'), p + ' html.sh');
    assert.equal(d('html').attr('data-theme'), undefined, p + ' has no theme attribute');
    // the landing page's link cluster: Résumé · LinkedIn · Email | AI Builds · Case Studies
    const nav = d('nav[aria-label="Main"] a');
    assert.deepEqual(nav.map((_, a) => d(a).text()).get(), ['Résumé', 'LinkedIn', 'Email', 'AI Builds', 'Case Studies'], p + ' shell nav');
    assert.ok(nav.eq(0).hasClass('cv'), p + ' Résumé is a.cv');
    assert.equal(nav.eq(0).attr('href'), '/resume/', p + ' Résumé href');
    assert.equal(nav.eq(3).attr('href'), '/#builds', p + ' AI Builds href');
    assert.equal(nav.eq(4).attr('href'), '/#case-studies', p + ' Case Studies href');
    assert.equal(d('.sh-res').length, 0, p + ' no separate Résumé pill');
    assert.equal(d('[data-theme-toggle], .ws-icon-btn[aria-label^="Switch"]').length, 0, p + ' no theme toggle');
    assert.equal(d('link[href="/assets/css/shell.css"]').length, 1, p + ' shell.css');
    assert.equal(d('link[href="/assets/css/shell-content.css"]').length, 1, p + ' shell-content.css');
    assert.equal(d('link[href="/assets/css/tokens.css"]').length, 0, p + ' loads no light tokens');
    assert.equal(d('footer.sh-foot').length, 1, p + ' shell footer');
  }
});

test('shell content styles define every custom property the content CSS reads, with no light values', () => {
  const css = (f) => readFileSync(join(root, 'src/assets/css', f), 'utf8');
  const content = css('shell-content.css');
  assert.ok(!/data-theme|prefers-color-scheme:\s*light/.test(content), 'dark only');
  const defined = new Set([...(css('shell.css') + content).matchAll(/(--[a-z0-9-]+)\s*:/g)].map((m) => m[1]));
  const used = new Set(['bundle.css', 'site.css', 'chat.css'].flatMap((f) => [...css(f).matchAll(/var\((--[a-z0-9-]+)/g)].map((m) => m[1])));
  // These are read with fallbacks by the résumé role picker only.
  const missing = [...used].filter((v) => !defined.has(v) && !['--container-max', '--text-muted', '--border'].includes(v));
  assert.deepEqual(missing, []);
});

test('buildCaseStudies makes one page per project with a caseStudy, linked prev/next in order', () => {
  const cs = { meta: [], problem: 'p', approach: 'a', result: 'r' };
  const pages = buildCaseStudies([
    { slug: 'a', title: 'A', caseStudy: cs },
    { slug: 'skip', title: 'No case study' },
    { slug: 'b', title: 'B', caseStudy: cs },
    { slug: 'c', title: 'C', caseStudy: cs },
  ]);
  assert.deepEqual(pages.map((p) => p.slug), ['a', 'b', 'c']);
  assert.equal(pages[0].prev, null);
  assert.deepEqual(pages[0].next, { title: 'B', href: '/projects/b/' });
  assert.deepEqual(pages[1].prev, { title: 'A', href: '/projects/a/' });
  assert.equal(pages[2].next, null);
  assert.deepEqual(buildCaseStudies([]), []);
});

test('README documents how to add a project', () => {
  assert.match(readFileSync(join(root, 'README.md'), 'utf8'), /## Adding a project/);
  assert.ok(existsSync(join(root, 'src/projects/case-study.njk')));
});
