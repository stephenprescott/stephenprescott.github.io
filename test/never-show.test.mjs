import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import * as cheerio from 'cheerio';
import { build } from './helpers/build.mjs';
import { NEVER_SHOW } from './helpers/never-show-list.mjs';

// Names and facts that must never appear on `/` (spec: "Anti-goals"). Matched as whole phrases,
// case-insensitive, in visible text and in text-bearing attributes. URLs (href, src) are exempt.
const BANNED = [
  ...NEVER_SHOW, // internal names: a local list, never committed
  'Minneapolis–Saint Paul', 'Senior BI Developer',
];
const TEXT_ATTRS = ['alt', 'title', 'placeholder'];

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// Any run of spaces matches a space, and any dash matches a dash, so "Minneapolis-Saint  Paul" is caught too.
const phrase = (s) => new RegExp(`\\b${escape(s).replace(/\s+/g, '\\s+').replace(/[-–—]/g, '[-–—]')}\\b`, 'i');

/** Everything a visitor (or a screen reader) can be shown: body text, text attributes, aria-*, <title>, meta content. */
export function shownText(html) {
  const $ = cheerio.load(html);
  const parts = [$('title').text()];
  $('meta[content]').each((_, m) => parts.push(m.attribs.content));
  $('body script, body style, body template').remove();
  parts.push($('body').text());
  $('body *').each((_, el) => {
    for (const [name, value] of Object.entries(el.attribs || {})) {
      if (TEXT_ATTRS.includes(name) || name.startsWith('aria-')) parts.push(value);
    }
  });
  return parts.join('\n');
}

export const hits = (text, list = BANNED) => list.filter((b) => phrase(b).test(text));

test('the matcher: whole phrases, any case, attributes included, URLs exempt', () => {
  const sample = ['Sample Name', 'Sample Board', 'Journal', 'Minneapolis–Saint Paul', 'Senior BI Developer'];
  const html = `<html><head><title>t</title></head><body>
    <a href="/projects/task-execution/" aria-label="SAMPLE name board">x</a>
    <img src="/journal.png" alt="ok"><p>journaling is fine, Sample boards are not a phrase match</p>
    <span title="Senior   BI developer"></span><p>Minneapolis-Saint Paul</p></body></html>`;
  assert.deepEqual(hits(shownText(html), sample), ['Sample Name', 'Minneapolis–Saint Paul', 'Senior BI Developer']);
  assert.deepEqual(hits(shownText('<body><p>The Sample Board</p></body>'), sample), ['Sample Board']);
  assert.deepEqual(hits(shownText('<body><a href="/case-studies/morning-journaling/">Read</a></body>'), sample), []);
});

test('never-show names are absent from the built /, and "Jobscan" alone is allowed', async () => {
  const html = readFileSync(join(await build(), 'index.html'), 'utf8');
  const text = shownText(html);
  assert.deepEqual(hits(text), []);
  assert.match(text, /\bJobscan\b/);
});

test('never-show names are absent from the built / with the chat on (panel, starters and AI button scanned)', async () => {
  const html = readFileSync(join(await build('development', { chatEndpoint: 'https://chat.test/ask' }), 'index.html'), 'utf8');
  const $ = cheerio.load(html);
  assert.equal($('[data-chat-panel]').length, 1, 'the chat panel is in the page');
  assert.equal($('button.lp-fab[data-chat-open]').length, 1, 'the AI button is in the page');
  // the starter questions become buttons at run time: scan them too
  const starters = JSON.parse($('[data-chat]').attr('data-starters') || '[]');
  assert.ok(starters.length > 0, 'starters present');
  const text = shownText(html) + '\n' + starters.join('\n');
  assert.match(text, /Ask me about my experience/);
  assert.deepEqual(hits(text), []);
});

// Every built file, not just `/`: page text, the chat pack, llms.txt and the sitemap.
const walk = (dir) => readdirSync(dir, { withFileTypes: true })
  .flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));
// Case-sensitive, so a common word in plain prose is not a hit.
const nameHit = (text, name) => new RegExp(`\\b${escape(name).replace(/\s+/g, '\\s+')}\\b`).test(text);
// Source-list entries (id "src-N" or "sN") cite publication titles as published, so they are not scanned.
const withoutSources = (html) => {
  const $ = cheerio.load(html);
  $('[id]').filter((_, el) => /^s(rc-)?\d+$/.test(el.attribs.id)).remove();
  return $.html();
};
// A name as it would appear in a web address: lower case, words joined by hyphens.
const slug = (name) => name.toLowerCase().trim().split(/\s+/).join('-');

test('never-show names are absent from every built page, the chat pack, llms.txt and the sitemap', async () => {
  const out = await build('production', { chatEndpoint: 'https://chat.test/ask' });
  const found = [];
  for (const file of walk(out).filter((f) => /\.(html|json|txt|xml)$/.test(f))) {
    const raw = readFileSync(file, 'utf8');
    const text = file.endsWith('.html') ? shownText(withoutSources(raw)) : raw;
    for (const name of NEVER_SHOW) if (nameHit(text, name)) found.push(`${relative(out, file)}: ${name}`);
  }
  assert.deepEqual(found, []);
});

test('no built page address contains a never-show name', async () => {
  const out = await build();
  const tokens = (p) => `-${p.toLowerCase().split(/[\/\\.]+/).join('-')}-`;
  const found = [];
  for (const file of walk(out)) {
    const path = relative(out, file).split(sep).join('/');
    for (const name of NEVER_SHOW) if (tokens(path).includes(`-${slug(name)}-`)) found.push(`${path}: ${name}`);
  }
  assert.deepEqual(found, []);
});
