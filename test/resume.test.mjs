import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { chromium } from 'playwright';
import { build } from './helpers/build.mjs';
import { serve } from './helpers/serve.mjs';

const root = resolve(import.meta.dirname, '..');
const resume = JSON.parse(readFileSync(join(root, 'src/_data/resume.json'), 'utf8'));
const builds = JSON.parse(readFileSync(join(root, 'src/_data/builds.json'), 'utf8'));
const bullets = (r) => r.bullets || [r];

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

test('resume data has the agreed shape: every bullet opens with one lead-in', () => {
  assert.equal(resume.placeholder, undefined);
  for (const k of ['name', 'title', 'headline', 'location', 'phone', 'phoneHref', 'email', 'linkedin', 'linkedinHref']) assert.ok(resume.contact[k], k);
  assert.equal(resume.experience.length, 5);
  assert.equal(resume.earlier.length, 4);
  assert.ok(resume.experience.every((e) => e.title && e.org && e.where && e.dates && e.bullets.length));
  for (const r of [...resume.projects, ...resume.experience, ...resume.earlier]) {
    for (const b of bullets(r)) {
      assert.match(b.lead, /:$/, `${r.title}: lead-in ends with a colon`);
      assert.ok(b.text && !/<[^>]+>/.test(b.text), `${r.title}: plain text after the lead-in`);
    }
  }
});

test('resume never mentions Steppenwolf, Jobscan or why Stephen left Tactile', () => {
  for (const f of ['resume/index.html', 'resume/pdf/index.html']) {
    assert.doesNotMatch(readFileSync(join(dir, f), 'utf8'), /steppenwolf|jobscan|laid off|layoff|terminat/i, f);
  }
  assert.doesNotMatch(JSON.stringify(resume), /steppenwolf|jobscan|laid off|layoff|terminat/i);
});

test('web résumé: dark shell, contact, Download PDF link, every role, skills in the sidebar and jump nav', () => {
  const html = readFileSync(join(dir, 'resume/index.html'), 'utf8');
  assert.match(html, /<body class="sh-root">/);
  assert.match(html, /href="tel:\+16513007201">651-300-7201</);
  assert.match(html, /<a class="sh-btn primary rs-pdf" href="\/resume\/stephen-groff-resume\.pdf" download>Download PDF<\/a>/);
  assert.equal((html.match(/<details class="rs-role/g) || []).length, resume.experience.length);
  for (const r of [...resume.experience, ...resume.earlier]) assert.ok(html.includes(r.dates), r.dates);
  const side = html.slice(html.indexOf('<aside class="rs-side"'), html.indexOf('</aside>'));
  for (const g of resume.skills) assert.ok(side.includes(g.title), `skills group ${g.title} in the sidebar`);
  assert.doesNotMatch(html, /rs-stats|data-skill|rs-tag/, 'no highlight tiles, no skill filter');
  for (const id of ['summary', 'projects', 'case-studies', 'experience', 'earlier', 'training']) {
    assert.match(html, new RegExp(`<a href="#${id}">`), `jump link ${id}`);
    assert.match(html, new RegExp(`id="${id}"`), `section ${id}`);
  }
});

test('web résumé lists the main AI Builds: Data Central first with its films, the other tools, and every case study', () => {
  const html = readFileSync(join(dir, 'resume/index.html'), 'utf8');
  const main = builds.filter((b) => b.group === 'main');
  const projects = html.slice(html.indexOf('id="projects"'), html.indexOf('id="case-studies"'));
  const studies = html.slice(html.indexOf('id="case-studies"'), html.indexOf('id="experience"'));
  assert.ok(projects.indexOf('Data Central') < projects.indexOf('rs-grid'), 'Data Central leads');
  for (const b of main) for (const p of b.pairs) {
    if (p.tool.open) assert.ok(projects.includes(`href="${p.tool.open}"`), p.tool.name);
    if (p.caseStudy?.href) assert.ok(studies.includes(`href="${p.caseStudy.href}"`), p.caseStudy.name);
  }
  for (const b of builds.filter((x) => x.group !== 'main')) for (const p of b.pairs) {
    if (p.caseStudy?.href) assert.ok(!html.includes(`href="${p.caseStudy.href}"`), `${p.caseStudy.name} stays off the résumé`);
  }
});

test('web résumé uses the Résumé link cyan, flat, in place of the orange accent', async () => {
  const page = await browser.newPage();
  await page.goto(server.url + '/resume/');
  const s = await page.evaluate(() => {
    const g = (sel) => getComputedStyle(document.querySelector(sel));
    return { pdf: g('.rs-pdf').backgroundColor, more: g('.rs-more').color, shadow: g('.rs-pdf').textShadow, marker: getComputedStyle(document.querySelector('.rs-bullets li'), '::before').backgroundColor };
  });
  assert.deepEqual(s, { pdf: 'rgb(95, 230, 247)', more: 'rgb(95, 230, 247)', shadow: 'none', marker: 'rgb(95, 230, 247)' });
  await page.close();
});

test('PDF page: the print design, out of the sitemap and not indexed', () => {
  const html = readFileSync(join(dir, 'resume/pdf/index.html'), 'utf8');
  assert.match(html, /<meta name="robots" content="noindex">/);
  assert.match(html, /@page \{ size: Letter; margin: 0\.45in 0\.5in; \}/);
  assert.match(html, /--accent: #1f3a5f;/);
  assert.equal((html.match(/<article class="role">/g) || []).length, resume.experience.length);
  assert.doesNotMatch(readFileSync(join(dir, 'sitemap.xml'), 'utf8'), /\/resume\/pdf\//);
});

test('roles expand and collapse, one at a time or all together', async () => {
  const page = await browser.newPage();
  await page.goto(server.url + '/resume/');
  const open = () => page.locator('details.rs-role[open]').count();
  assert.equal(await open(), 1);
  await page.locator('details.rs-role summary').nth(1).click();
  assert.equal(await open(), 2);
  const all = page.locator('[data-rs-toggle-all]');
  assert.match(await all.textContent(), /Expand all/);
  await all.click();
  assert.equal(await open(), resume.experience.length);
  assert.match(await all.textContent(), /Collapse all/);
  await all.click();
  assert.equal(await open(), 0);
  assert.match(await all.textContent(), /Expand all/);
  await page.close();
});

test('jump nav marks the section in view', async () => {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  await page.goto(server.url + '/resume/');
  await page.locator('#earlier').scrollIntoViewIfNeeded();
  await page.evaluate(() => document.getElementById('earlier').scrollIntoView({ block: 'start', behavior: 'instant' }));
  await page.waitForFunction(() => document.querySelector('.rs-jump a.active')?.getAttribute('href') === '#earlier');
  await page.close();
});

test('pdf script writes a 3-page Letter PDF from /resume/pdf/', async () => {
  const r = spawnSync(process.execPath, ['scripts/build-resume-pdf.mjs', dir], { cwd: root });
  assert.equal(r.status, 0, String(r.stderr));
  const pdf = readFileSync(join(dir, 'resume/stephen-groff-resume.pdf'));
  assert.equal(pdf.subarray(0, 4).toString(), '%PDF');
  const s = pdf.toString('latin1');
  const pages = (s.match(/\/Type\s*\/Page[^s]/g) || []).length;
  assert.ok(pages >= 1 && pages <= 3, `${pages} pages`);
  // Only the bundled font, so the page count is the same on every machine.
  const fonts = [...new Set([...s.matchAll(/\/BaseFont\s*\/[A-Z]{6}\+([^\s/>]+)/g)].map((m) => m[1]))];
  assert.ok(fonts.length > 0 && fonts.every((f) => f.startsWith('Selawik')), `fonts: ${fonts.join(', ')}`);
  assert.match(s, /\/MediaBox\s*\[\s*0 0 612 792\s*\]/);
});

test('pdf script fails and writes nothing when /resume/pdf/ is missing', async () => {
  const empty = await mkdtemp(join(tmpdir(), 'empty-site-'));
  const r = spawnSync(process.execPath, ['scripts/build-resume-pdf.mjs', empty], { cwd: root });
  assert.notEqual(r.status, 0);
  assert.equal(existsSync(join(empty, 'resume/stephen-groff-resume.pdf')), false);
});
