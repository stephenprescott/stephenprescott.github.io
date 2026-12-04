import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import * as cheerio from 'cheerio';
import { build } from './helpers/build.mjs';

// Size budgets for the landing page (v2, "Dossier"), on the built, unminified files.
// Each limit is the measured size x 1.15, rounded up to the next KB. Measured 2026-11-29 (bytes): universe.js 62028,
// landing.js 33719, landing.css 32171 + shell.css 8232 = 40403. chat-shell.css 4483 (2026-12-04, round AI launcher).
const KB = 1024;
const BUDGET = {
  'universe.js': 70 * KB,
  'landing.js': 38 * KB,
  'landing.css + shell.css': 46 * KB,
  'chat-shell.css': 6 * KB,
};

let site;
const built = () => (site ??= build('development', { chatEndpoint: 'https://ask.example.workers.dev/' }));
const size = async (rel) => statSync(join(await built(), 'assets', rel)).size;

test('universe.js stays within its size budget', async () => {
  const n = await size('js/universe.js');
  assert.ok(n <= BUDGET['universe.js'], `${n} > ${BUDGET['universe.js']} bytes`);
});

test('landing.js stays within its size budget', async () => {
  const n = await size('js/landing.js');
  assert.ok(n <= BUDGET['landing.js'], `${n} > ${BUDGET['landing.js']} bytes`);
});

test('landing.css and shell.css together stay within their size budget', async () => {
  const n = (await size('css/landing.css')) + (await size('css/shell.css'));
  assert.ok(n <= BUDGET['landing.css + shell.css'], `${n} > ${BUDGET['landing.css + shell.css']} bytes`);
});

test('chat-shell.css stays within its size budget', async () => {
  const n = await size('css/chat-shell.css');
  assert.ok(n <= BUDGET['chat-shell.css'], `${n} > ${BUDGET['chat-shell.css']} bytes`);
});

test('the landing page requests exactly chat.js, universe.js and landing.js, all deferred', async () => {
  const $ = cheerio.load(readFileSync(join(await built(), 'index.html'), 'utf8'));
  const srcs = $('script[src]').map((_, e) => e.attribs.src).get().sort();
  assert.deepEqual(srcs, ['/assets/js/chat.js', '/assets/js/landing.js', '/assets/js/universe.js']);
  for (const s of srcs) assert.ok($(`script[src="${s}"]`).is('[defer]'), `${s} is deferred`);
});
