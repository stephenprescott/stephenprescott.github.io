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

test('web page leaves out experience and training (skills show as the map); the PDF page keeps them in full', () => {
  const html = readFileSync(join(dir, 'resume/index.html'), 'utf8');
  const pdf = readFileSync(join(dir, 'resume/pdf/index.html'), 'utf8');
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/'/g, '&#39;').replace(/"/g, '&quot;');
  const has = (h, s) => h.includes(s) || h.includes(esc(s));
  assert.ok(has(pdf, resume.summary));
  for (const b of [...resume.experience.flatMap((r) => r.bullets), ...resume.earlier]) {
    assert.ok(has(pdf, b.text), `pdf: ${b.lead}`);
    assert.ok(!html.includes(b.lead), `web: ${b.lead} is off the page`);
  }
  for (const id of ['summary', 'experience', 'earlier', 'training']) assert.doesNotMatch(html, new RegExp(`id="${id}"`), id);
  // skills come back as the skills map (Stephen 2026-12-06), placed above Projects
  assert.ok(html.indexOf('id="skills"') > 0 && html.indexOf('id="skills"') < html.indexOf('id="projects"'), 'skills map sits above Projects');
  assert.match(html, /id="skm-stage"/);
  assert.doesNotMatch(html, /rs-tag|data-rs-bar|rs-draft|rs-hint/, 'no skill filter left');
});

// Extra blocked words live in a local file that is never committed (.git/info/exclude).
const privateList = join(root, 'test/.private-blocklist.json');
const blocked = ['steppenwolf', 'jobscan', 'quant radar', ...(existsSync(privateList) ? JSON.parse(readFileSync(privateList, 'utf8')) : [])];
const blockedRe = new RegExp(blocked.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'i');

test('resume never mentions blocked topics', () => {
  for (const f of ['resume/index.html', 'resume/pdf/index.html']) {
    assert.doesNotMatch(readFileSync(join(dir, f), 'utf8'), blockedRe, f);
  }
  assert.doesNotMatch(JSON.stringify(resume), blockedRe);
});

test('web résumé: dark shell, contact, Download résumé link, starfield, Projects and Case studies', () => {
  const html = readFileSync(join(dir, 'resume/index.html'), 'utf8');
  assert.match(html, /<body class="sh-root">/);
  assert.match(html, /href="tel:\+16513007201">651-300-7201</);
  assert.match(html, /<li><a class="rs-pdf" href="\/resume\/stephen-groff-resume\.pdf" download>Download résumé<\/a><\/li>\s*<\/ul>/, 'last item in the contact row');
  assert.match(html, /<canvas id="rs-sky"/, 'starfield');
  assert.doesNotMatch(html, /lp-hole|mountHole/, 'no black hole');
  for (const id of ['projects', 'case-studies']) assert.match(html, new RegExp(`id="${id}"`), id);
});

test('Projects: every main-group tool, linked; Case studies: every main-group study under its page title, newest featured', () => {
  const html = readFileSync(join(dir, 'resume/index.html'), 'utf8');
  const projects = html.slice(html.indexOf('id="projects"'), html.indexOf('id="case-studies"'));
  const studies = html.slice(html.indexOf('id="case-studies"'));
  const main = builds.filter((b) => b.group === 'main').flatMap((b) => b.pairs);
  assert.equal((projects.match(/<a class="tw"/g) || []).length, main.length);
  for (const p of main) assert.ok(projects.includes(`href="${p.tool.open}"`) && projects.includes(`>${p.tool.name}<`), p.tool.name);
  const withStudy = main.filter((p) => p.caseStudy?.href);
  assert.equal((studies.match(/href="\/case-studies\//g) || []).length, withStudy.length);
  for (const p of withStudy) {
    const slug = p.caseStudy.href.split('/')[2];
    const h1 = readFileSync(join(root, 'src/case-studies', slug + '.html'), 'utf8').match(/<h1[^>]*>([^<]+)<\/h1>/)[1].trim();
    // shown on two lines, split at the first colon (kept for screen readers)
    const esc = (t) => t.trim().replace(/&/g, '&amp;');
    const at = h1.indexOf(':');
    if (at < 0) assert.ok(studies.includes(`>${esc(h1)}<`), `${slug} titled by its page`);
    else assert.ok(studies.includes(`>${esc(h1.slice(0, at))}<span class="sr-only">:</span></span><span class="cs-sub">${esc(h1.slice(at + 1))}</span>`), `${slug} titled by its page`);
  }
  const newest = [...withStudy].sort((a, b) => (b.caseStudy.published || '').localeCompare(a.caseStudy.published || ''))[0];
  assert.match(studies, new RegExp(`<a class="cs-feat" href="${newest.caseStudy.href}"`));
  for (const b of builds.filter((x) => x.group !== 'main')) for (const p of b.pairs) {
    assert.ok(!html.includes(p.tool.name), `${p.tool.name} stays off the résumé`);
    if (p.caseStudy?.href) assert.ok(!html.includes(`href="${p.caseStudy.href}"`), `${p.caseStudy.name} stays off the résumé`);
  }
});

test('web résumé uses the orange accent, with no eyebrow, title or headline in the hero', async () => {
  const page = await browser.newPage();
  await page.goto(server.url + '/resume/');
  const s = await page.evaluate(() => {
    const g = (sel) => getComputedStyle(document.querySelector(sel));
    return { pdf: g('.rs-pdf').color, read: g('.cs-read').color, shadow: g('.rs-pdf').textShadow, arrow: g('.tw-ar').color, extra: document.querySelectorAll('.rs-hero .dz-ey, .rs-title, .rs-headline').length };
  });
  assert.deepEqual(s, { pdf: 'rgb(255, 138, 92)', read: 'rgb(255, 138, 92)', shadow: 'none', arrow: 'rgb(255, 138, 92)', extra: 0 });
  await page.close();
});

test('PDF page: the print design, out of the sitemap and not indexed', () => {
  const html = readFileSync(join(dir, 'resume/pdf/index.html'), 'utf8');
  assert.match(html, /<meta name="robots" content="noindex">/);
  assert.match(html, /@page \{ size: Letter; margin: 0\.45in 0\.5in; \}/);
  assert.match(html, /--accent: #1f3a5f;/);
  assert.equal((html.match(/<article class="role">/g) || []).length, resume.experience.length);
  assert.doesNotMatch(html, /id="projects"|class="stats"/, 'no number strip or Selected projects (Stephen 2026-12-16)');
  // the sidebar ends with linked projects: Data Central acts 1 to 3, Execution Calendar, Task Execution
  const open = new Map(builds.flatMap((b) => b.pairs).map((p) => [p.tool.name, p.tool.open]));
  const side = resume.pdfProjects.flatMap((g) => g.items);
  assert.equal(side.length, 5);
  for (const p of side) {
    assert.equal(p.href, open.get(p.title.replace(/^Act \d: /, '')), p.title);
    assert.ok(html.includes(`<a href="${p.href}">${p.title}</a>`), p.title);
  }
  assert.doesNotMatch(readFileSync(join(dir, 'sitemap.xml'), 'utf8'), /\/resume\/pdf\//);
});

test('pdf script writes a 3-page Letter PDF from /resume/pdf/', async () => {
  const r = spawnSync(process.execPath, ['scripts/build-resume-pdf.mjs', dir], { cwd: root });
  assert.equal(r.status, 0, String(r.stderr));
  const pdf = readFileSync(join(dir, 'resume/stephen-groff-resume.pdf'));
  assert.equal(pdf.subarray(0, 4).toString(), '%PDF');
  const s = pdf.toString('latin1');
  const pages = (s.match(/\/Type\s*\/Page[^s]/g) || []).length;
  assert.equal(pages, 3);
  // Only the bundled font, so the PDF looks the same on the Linux deploy as it does on Windows.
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
