import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildBuildsData, assertBuilds } from '../lib/builds-data.mjs';
const builds = JSON.parse(readFileSync(new URL('../src/_data/builds.json', import.meta.url)));
const home = JSON.parse(readFileSync(new URL('../src/_data/home.json', import.meta.url)));

const pairs = () => builds.flatMap((b) => b.pairs);
const clone = () => JSON.parse(JSON.stringify(builds));

// Expectations come from builds.json itself, so editing its content never fails the suite: only its shape and the
// rules Stephen fixed are checked (AI Job Search and Pulse Ledger sit in "Other projects", AI Job Search links
// Paywalls vs. Prompts, no placeholder text, tool links null or https://, case-study links null or site paths).
test('buildBuildsData splits main and other in file order', () => {
  const d = buildBuildsData(builds);
  assert.deepEqual(d.main.map((b) => b.id), builds.filter((b) => b.group === 'main').map((b) => b.id));
  assert.deepEqual(d.other.map((b) => b.id), builds.filter((b) => b.group === 'other').map((b) => b.id));
  assert.equal(d.main.length + d.other.length, builds.length);
  assert.deepEqual(d.all.map((b) => b.index), builds.map((_, i) => i));
  assert.deepEqual(d.all.map((b) => b.slug), builds.map((b) => b.id));
});

test('AI Job Search and Pulse Ledger are "Other projects", in that order', () => {
  const other = buildBuildsData(builds).other.map((b) => b.name);
  const [rt, pl] = [other.indexOf('AI Job Search'), other.indexOf('Pulse Ledger')];
  assert.ok(rt >= 0 && pl >= 0, other.join(', '));
  assert.ok(rt < pl, other.join(', '));
});

test('every tool link is null or https://', () => {
  for (const p of pairs()) {
    assert.ok(p.tool.open === null || (typeof p.tool.open === 'string' && p.tool.open.startsWith('https://')), `${p.tool.name}: ${p.tool.open}`);
  }
});

test('every case-study link is null or a site path starting with /', () => {
  for (const p of pairs().filter((x) => x.caseStudy)) {
    const h = p.caseStudy.href;
    assert.ok(h === null || (typeof h === 'string' && h.startsWith('/')), `${p.caseStudy.name}: ${h}`);
  }
});

test('AI Job Search links the Paywalls vs. Prompts case study', () => {
  const rt = builds.find((b) => b.name === 'AI Job Search');
  assert.equal(rt.pairs.length, 1);
  assert.equal(rt.pairs[0].caseStudy.name, 'Paywalls vs. Prompts: Are Job Search Subscriptions Worth It in an Era of Free AI?');
  assert.equal(rt.pairs[0].caseStudy.href, '/case-studies/paywalls-vs-prompts/');
});

test('assertBuilds accepts the real data', () => {
  assert.doesNotThrow(() => assertBuilds(builds));
});

test('assertBuilds rejects bad data', () => {
  const cases = {
    'duplicate ids': (b) => { b[1].id = b[0].id; },
    'group not main|other': (b) => { b[0].group = 'side'; },
    'zero pairs': (b) => { b[0].pairs = []; },
    'caseStudy.href not starting with /': (b) => { b.flatMap((x) => x.pairs).find((p) => p.caseStudy).caseStudy.href = 'case-studies/x/'; },
    'non-https open': (b) => { b[0].pairs[0].tool.open = 'http://example.com/'; },
  };
  for (const [label, mutate] of Object.entries(cases)) {
    const bad = clone();
    mutate(bad);
    assert.throws(() => assertBuilds(bad), /builds data invalid/, label);
  }
});

test('a new build with one bare pair is accepted', () => {
  const extra = {
    id: 'new-build', name: 'New Build', group: 'other',
    pairs: [{ tool: { name: 'New Tool', summary: null, open: null, drawing: 'graph' }, story: null, caseStudy: null }],
  };
  const list = [...clone(), extra];
  assert.doesNotThrow(() => assertBuilds(list));
  const d = buildBuildsData(list);
  assert.equal(d.other.at(-1).name, 'New Build');
  assert.equal(d.other.at(-1).index, list.length - 1);
  assert.ok(!d.main.some((b) => b.id === 'new-build'));
});

test('capabilities are the five cards in order', () => {
  const caps = home.capabilities;
  assert.deepEqual(caps.map((c) => c.title), ['Data & Decision Intelligence', 'Data Lifecycle & Mesh Engineer', 'Kinetic Intelligence & Governance', 'AI Ontology & Telemetry', 'Autonomous Intelligence Developer']);
  assert.equal(caps[0].text, 'Turning raw business data into clear forecasts and strategy.');
  assert.equal(caps[4].text, 'Building custom AI agents that automate multi-step workflows.');
});

test('no placeholder words in builds data', () => {
  assert.ok(!JSON.stringify(builds).includes('Placeholder'));
});

test('never-show names are absent from builds data and capabilities', () => {
  const text = JSON.stringify([builds, home.capabilities]);
  for (const name of ['Task Execution', 'Execution Calendar', 'Steppenwolf', 'Sprint Telemetry', 'Jobscan Board', 'Journal']) {
    assert.ok(!new RegExp(`\\b${name}\\b`).test(text), name); // whole words: "Journals" in a study intro is fine
  }
});
