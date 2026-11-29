import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildBuildsData, assertBuilds } from '../lib/builds-data.mjs';
const builds = JSON.parse(readFileSync(new URL('../src/_data/builds.json', import.meta.url)));
const home = JSON.parse(readFileSync(new URL('../src/_data/home.json', import.meta.url)));

const pairs = () => builds.flatMap((b) => b.pairs);
const clone = () => JSON.parse(JSON.stringify(builds));

test('buildBuildsData splits main and other in file order', () => {
  const d = buildBuildsData(builds);
  assert.deepEqual(d.main.map((b) => b.name), ['Data Central', 'Task Telemetry', 'Ops Telemetry', 'Baseline Telemetry', 'Telemetry Debrief']);
  assert.deepEqual(d.other.map((b) => b.name), ['Role Telemetry', 'Pulse Ledger']);
  assert.deepEqual(d.all.map((b) => b.index), [0, 1, 2, 3, 4, 5, 6]);
  assert.deepEqual(d.all.map((b) => b.slug), builds.map((b) => b.id));
});

test('Data Central has three pairs', () => {
  const dc = builds.find((b) => b.name === 'Data Central');
  assert.deepEqual(dc.pairs.map((p) => p.tool.name), ['Data Lifecycle', 'AI Data Lifecycle', 'Ontology']);
  assert.deepEqual(dc.pairs.map((p) => p.caseStudy.name), ['DLM - Baseline', 'AI DLM - Autonomous DLM', 'Agentic Ontology']);
});

test('case-study links follow the spec table', () => {
  const hrefs = Object.fromEntries(pairs().filter((p) => p.caseStudy).map((p) => [p.caseStudy.name, p.caseStudy.href]));
  assert.deepEqual(hrefs, {
    'DLM - Baseline': '/projects/data-central/',
    'AI DLM - Autonomous DLM': null,
    'Agentic Ontology': null,
    'Reimagined Sprint Board': '/case-studies/agile-modern-tools/',
    'Reimagined Ops Calendar': '/case-studies/calendar-devops-tools/',
    'Cognitive Grounding': '/case-studies/morning-journaling/',
    'Execution Diagnostics': '/case-studies/end-of-day-reflection/',
    'Algorithmic Signal Detection': null,
  });
});

test('tool links follow the spec table', () => {
  const opens = Object.fromEntries(pairs().map((p) => [p.tool.name, p.tool.open]));
  assert.deepEqual(opens, {
    'Data Lifecycle': 'https://groffia.github.io/data-central/journey/',
    'AI Data Lifecycle': null,
    Ontology: null,
    'Task Telemetry': null,
    'Ops Telemetry': 'https://claude.ai/artifact/GAGR9k39PRJhTpa1KSDhQG',
    ZeroPoint: null,
    MirrorLog: null,
    Jobscan: 'https://groffia.github.io/pipeline-demo/',
    'Quant Radar': null,
  });
});

test('Role Telemetry has no case study', () => {
  const rt = builds.find((b) => b.name === 'Role Telemetry');
  assert.equal(rt.pairs.length, 1);
  assert.equal(rt.pairs[0].caseStudy, null);
});

test('assertBuilds accepts the real data', () => {
  assert.doesNotThrow(() => assertBuilds(builds));
});

test('assertBuilds rejects bad data', () => {
  const cases = {
    'duplicate ids': (b) => { b[1].id = b[0].id; },
    'group not main|other': (b) => { b[0].group = 'side'; },
    'zero pairs': (b) => { b[0].pairs = []; },
    'caseStudy.href not starting with /': (b) => { b[1].pairs[0].caseStudy.href = 'case-studies/x/'; },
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
  assert.deepEqual(caps.map((c) => c.anchor), ['decision-intelligence', 'data-lifecycle-mesh', 'kinetic-governance', 'ontology-telemetry', 'autonomous-intelligence']);
  assert.equal(caps[0].text, 'Turning raw business data into clear forecasts and strategy.');
  assert.equal(caps[4].text, 'Building custom AI agents that automate multi-step workflows.');
});

test('no placeholder words in builds data', () => {
  assert.ok(!JSON.stringify(builds).includes('Placeholder'));
});

test('never-show names are absent from builds data and capabilities', () => {
  const text = JSON.stringify([builds, home.capabilities]);
  for (const name of ['Task Execution', 'Execution Calendar', 'Steppenwolf', 'Sprint Telemetry', 'Jobscan Board', 'Journal']) {
    assert.ok(!text.includes(name), name);
  }
});
