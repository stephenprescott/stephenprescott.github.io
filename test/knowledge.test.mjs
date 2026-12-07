import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { build } from './helpers/build.mjs';
import { buildKnowledgePack } from '../lib/knowledge.mjs';
import { NEVER_SHOW } from './helpers/never-show-list.mjs';

const root = resolve(import.meta.dirname, '..');
const load = (n) => JSON.parse(readFileSync(join(root, 'src/_data', `${n}.json`), 'utf8'));
const data = {
  site: load('site'), home: load('home'), experience: load('experience'),
  resume: load('resume'), projects: load('projects'), builds: load('builds'),
};
// The names that never show on the site (spec, "Never show"); the pack uses the public names instead.
// The list is local only (test/helpers/never-show-list.mjs); with no list, nothing is banned.
const banned = NEVER_SHOW.length ? new RegExp(`\\b(${NEVER_SHOW.join('|')})\\b`, 'i') : /(?!)/;

test('pack has sequential ids, absolute urls, and plain text', () => {
  const pack = buildKnowledgePack(data);
  pack.sources.forEach((s, i) => { assert.equal(s.id, i + 1); assert.match(s.url, /^https:\/\/stephenprescott\.github\.io\//); assert.doesNotMatch(s.text, /<[a-z]/i); });
});
test('pack covers every case study, the resume and the phone number', () => {
  const all = JSON.stringify(buildKnowledgePack(data));
  for (const s of ['data-central', 'task-execution', 'execution-calendar', 'jobscan-board', 'steppenwolf']) assert.match(all, new RegExp(`/projects/${s}/`));
  assert.match(all, /651-300-7201/);
});
test('pack contains only published data (no local file paths)', () => {
  assert.doesNotMatch(JSON.stringify(buildKnowledgePack(data)), /[A-Za-z]:\\|\/Users\//);
});
test('pack strips placeholder flags, strips HTML, and carries status, earlier roles and training', () => {
  const pack = buildKnowledgePack(data);
  const all = pack.sources.map((s) => s.text).join('\n');
  assert.doesNotMatch(all, /placeholder/i);
  assert.match(all, /Status: Archived/);
  assert.match(all, /Kalmar Solutions/);
  assert.match(all, /Model Context Protocol/);
  assert.ok(!Number.isNaN(Date.parse(pack.builtAt)));
  const tagged = buildKnowledgePack({ ...data, site: { ...data.site, description: 'Hi <b>there</b>' } });
  assert.doesNotMatch(tagged.sources[0].text, /<b>/);
});
test('build emits /chat/knowledge.json, /llms.txt and Person JSON-LD on home', async () => {
  const out = await build();
  assert.ok(JSON.parse(readFileSync(join(out, 'chat/knowledge.json'), 'utf8')).sources.length > 5);
  const llms = readFileSync(join(out, 'llms.txt'), 'utf8');
  assert.match(llms, /^# Stephen Groff/m);
  assert.match(llms, /\/projects\/steppenwolf\//);
  assert.match(llms, /\/resume\//);
  assert.match(readFileSync(join(out, 'index.html'), 'utf8'), /"@type":\s*"Person"/);
});
test('JSON-LD is valid on home only; sitemap excludes knowledge.json and llms.txt', async () => {
  const out = await build();
  const html = readFileSync(join(out, 'index.html'), 'utf8');
  const m = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  const ld = JSON.parse(m[1]);
  assert.equal(ld.name, 'Stephen Groff');
  assert.equal(ld.jobTitle, data.site.title);
  assert.deepEqual(ld.sameAs, ['https://www.linkedin.com/in/groffstephen']);
  assert.doesNotMatch(readFileSync(join(out, 'resume/index.html'), 'utf8'), /ld\+json/);
  const xml = readFileSync(join(out, 'sitemap.xml'), 'utf8');
  assert.doesNotMatch(xml, /knowledge\.json|llms\.txt/);
});

test('JSON-LD survives "<" in data: script content round-trips through JSON.parse', async () => {
  const title = 'Data </script><b>AI</b> & lead';
  const out = await build('development', { site: { ...data.site, title } });
  const html = readFileSync(join(out, 'index.html'), 'utf8');
  const raw = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1];
  assert.doesNotMatch(raw, /</, 'no raw "<" inside the script');
  assert.equal(JSON.parse(raw).jobTitle, title);
});

test('every source url resolves to a built page, and its #fragment matches an id on that page', async () => {
  const out = await build();
  const pack = JSON.parse(readFileSync(join(out, 'chat/knowledge.json'), 'utf8'));
  for (const s of pack.sources) {
    const u = new URL(s.url);
    const file = join(out, u.pathname, 'index.html');
    assert.ok(existsSync(file), `${s.url} has no built page`);
    if (u.hash) assert.match(readFileSync(file, 'utf8'), new RegExp(`id="${u.hash.slice(1)}"`), `${s.url} fragment`);
  }
});

test('expertise source cites the résumé (the landing page has no #expertise section)', () => {
  const src = buildKnowledgePack(data).sources.find((s) => s.title === data.home.expertise.title);
  assert.equal(src.url, `${data.site.url}/resume/`);
});

test('profile (with the hero facts) cites the résumé', () => {
  const src = buildKnowledgePack(data).sources.find((s) => s.title === 'Profile');
  assert.equal(src.url, `${data.site.url}/resume/`);
  assert.match(src.text, /10\+ years of enterprise reporting/);
});

test('an "Projects" source cites /#builds with the public build, tool and case-study names and summaries', () => {
  const src = buildKnowledgePack(data).sources.find((s) => s.title === 'Projects');
  assert.ok(src, 'Projects source');
  assert.equal(src.url, `${data.site.url}/#builds`);
  for (const n of ['Task Execution', 'Quant Radar', 'Execution Calendar', 'Jobscan', 'Ceremony vs. Velocity: Is Agile Failing in the AI Era, and What Replaces Legacy Tools?', 'Can a Rules-Based Agent Out-Trade a Human? Step One Said Not Yet']) assert.ok(src.text.includes(n), n);
  assert.match(src.text, /systematic model can score altcoins/, 'tool summary');
});

test('the Projects source carries the approved story lines and no null or placeholder text', () => {
  const src = buildKnowledgePack(data).sources.find((s) => s.title === 'Projects');
  for (const b of data.builds) for (const p of b.pairs) for (const line of Object.values(p.story || {})) {
    assert.ok(src.text.includes(line), `story line missing: ${line}`);
  }
  assert.doesNotMatch(src.text, /\bnull\b|undefined|Coming soon|placeholder/i);
});

test('project sources use the public names; no source title or text has a never-show name', () => {
  const pack = buildKnowledgePack(data);
  const titles = pack.sources.map((s) => s.title);
  for (const t of ['Project: Task Execution', 'Project: Execution Calendar', 'Project: Quant Radar', 'Project: Jobscan']) assert.ok(titles.includes(t), t);
  for (const s of pack.sources) {
    assert.doesNotMatch(s.title, banned, s.title);
    assert.doesNotMatch(s.text, banned, `${s.title} text`);
  }
});

test('build passes the builds data to /chat/knowledge.json', async () => {
  const out = await build();
  const pack = JSON.parse(readFileSync(join(out, 'chat/knowledge.json'), 'utf8'));
  assert.ok(pack.sources.some((s) => s.title === 'Projects' && s.url.endsWith('/#builds')));
});
