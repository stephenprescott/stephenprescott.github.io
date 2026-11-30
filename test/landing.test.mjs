import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import * as cheerio from 'cheerio';
import { chromium } from 'playwright';
import { build, muted } from './helpers/build.mjs';
import { serve } from './helpers/serve.mjs';
import { renderTemplate } from './helpers/render.mjs';
import { assertNoPlaceholders } from '../lib/placeholders.mjs';
import { assertProductionConfig, chatEndpointFor } from '../lib/production.mjs';
import { buildBuildsData } from '../lib/builds-data.mjs';

const root = resolve(import.meta.dirname, '..');
const data = (f) => JSON.parse(readFileSync(join(root, 'src/_data', f), 'utf8'));
const site = data('site.json');
const home = data('home.json');
const builds = data('builds.json');
const buildsData = buildBuildsData(builds);
const caps = home.capabilities;
// Everything about the builds below is read from builds.json, so editing its content never fails these tests.
const allPairs = buildsData.all.flatMap((b) => b.pairs);
const toolLinks = allPairs.filter((p) => p.tool.open).length;
const caseLinks = allPairs.filter((p) => p.caseStudy && p.caseStudy.href).length;

const text = (el) => el.text().replace(/\s+/g, ' ').trim();
// Text a sighted visitor reads: screen-reader-only spans left out.
const seen = ($, el) => text($(el).clone().find('.sr-only').remove().end());

let built;
const outDir = () => (built ??= build());
const page = async () => cheerio.load(readFileSync(join(await outDir(), 'index.html'), 'utf8'));
const section = ($, name) => $('section.lp-build').filter((_, s) => text($(s).find('h2.lp-bname')) === name);
const dossier = ($, tool) => $('article.dz').filter((_, a) => text($(a).find('.dz-tool .dz-n')) === tool);

test('no headline: the name is the only h1 in the top screen', async () => {
  const $ = await page();
  assert.equal($('#top').length, 1);
  assert.deepEqual($('#top h1').map((_, h) => text($(h))).get(), ['Stephen Groff']);
  assert.equal($('h1').length, 1);
});

test('name: .lp-name reads "Stephen Groff"', async () => {
  const $ = await page();
  assert.equal(text($('.lp-name')), 'Stephen Groff');
});

test('cards: five capability cards with the exact copy, each ending in a "prove it" link to its résumé section', async () => {
  const $ = await page();
  const cards = $('#lp-cards .lp-card');
  assert.equal(cards.length, 5);
  assert.deepEqual(cards.find('h2').map((_, h) => text($(h))).get(), [
    'Data & Decision Intelligence', 'Data Lifecycle & Mesh Engineer', 'Kinetic Intelligence & Governance',
    'AI Ontology & Telemetry', 'Autonomous Intelligence Developer',
  ]);
  cards.each((i, card) => {
    const p = $(card).find('p');
    assert.equal(p.length, 1);
    const prove = p.children().last();
    assert.ok(prove.is('a.lp-prove'), `card ${i}: the paragraph ends in a.lp-prove`);
    assert.equal(seen($, prove), 'prove it');
    assert.equal(prove.attr('href'), `/resume/#${caps[i].anchor}`);
    assert.equal(seen($, p), `${caps[i].text} prove it`);
  });
  assert.doesNotMatch($('body').text(), /placeholder/i);
});

test('a capability without text shows "Coming soon"', async () => {
  // The partial on its own (home.json, a data file, outranks a build override).
  const capabilities = caps.map((c, i) => (i === 2 ? { ...c, text: null } : c));
  const $ = cheerio.load(renderTemplate('partials/landing.njk', { site, home: { ...home, capabilities }, buildsData }));
  assert.equal(seen($, $('.lp-card').eq(2).find('p')), 'Coming soon prove it');
  assert.equal(seen($, $('.lp-card').eq(1).find('p')), `${caps[1].text} prove it`);
});

test('link row: Résumé, LinkedIn, Email, AI Builds, Case Studies, and it is the main navigation', async () => {
  const $ = await page();
  const links = $('#lp-links a');
  assert.deepEqual(links.map((_, a) => text($(a))).get(), ['Résumé', 'LinkedIn', 'Email', 'AI Builds', 'Case Studies']);
  assert.ok(links.eq(0).is('a.cv'));
  assert.equal(links.eq(0).attr('href'), '/resume/');
  const social = Object.fromEntries(site.social.map((s) => [s.label, s.href]));
  assert.equal(links.eq(1).attr('href'), social.LinkedIn);
  assert.equal(links.eq(2).attr('href'), social.Email);
  assert.equal($('#lp-links a[data-go="builds"]').attr('href'), '#builds');
  assert.equal($('#lp-links a[data-go="cases"]').attr('href'), '#case-studies');
  assert.equal($('#case-studies').length, 1, 'Case Studies has a no-JS target');
  assert.ok($('#lp-links').closest('nav[aria-label="Main"]').length, 'the link row is the Main nav');
  assert.equal($('nav[aria-label="Main"]').length, 1);
  assert.equal($('[data-sh-nav]').length, 0, 'the shell nav is hidden on /');
  assert.equal($('a.sh-skip[href="#main"]').length, 1, 'the skip link stays');
});

test('footer on /: only the legal line, no links (the link row above holds them), inside the stage as in the mockup', async () => {
  const $ = await page();
  assert.equal($('footer').length, 1);
  assert.equal($('.lp-stage > footer.sh-foot').length, 1);
  assert.equal($('footer.sh-foot a').length, 0);
  assert.equal(text($('footer.sh-foot')), '© 2026 Stephen Groff.');
});

test('tabs: the five main builds, then "Other projects" with its menu', async () => {
  const $ = await page();
  const list = $('#builds [role=tablist]');
  assert.equal(list.length, 1);
  assert.deepEqual(list.find('.tb').map((_, b) => text($(b))).get(), [...buildsData.main.map((b) => b.name), 'Other projects']);
  list.find('button.tb[role=tab]:not(.tb-other)').each((i, b) => assert.equal(b.attribs['data-build'], buildsData.main[i].id));
  const other = list.find('button.tb.tb-other[role=tab][aria-haspopup=menu]');
  assert.equal(other.length, 1);
  const menu = $('#builds ul#lp-other[role=menu]');
  assert.deepEqual(menu.find('li[role=menuitemradio]').map((_, li) => text($(li))).get(), buildsData.other.map((b) => b.name));
  assert.deepEqual(menu.find('li[role=menuitemradio]').map((_, li) => li.attribs['data-build']).get(), buildsData.other.map((b) => b.id));
});

test('every build rendered: one section per build, in data order', async () => {
  const $ = await page();
  assert.deepEqual($('#builds section.lp-build').map((_, s) => s.attribs['data-build']).get(), buildsData.all.map((b) => b.id));
  assert.deepEqual($('section.lp-build h2.lp-bname').map((_, h) => text($(h))).get(), buildsData.all.map((b) => b.name));
  for (const b of buildsData.all) {
    const s = $(`section.lp-build[data-build="${b.id}"]`);
    assert.equal(s.find('article.dz').length, b.pairs.length, b.name);
    assert.deepEqual(s.find('article.dz').map((_, a) => a.attribs['data-pair']).get(), b.pairs.map((_, i) => String(i)));
    assert.equal(s.find('.lp-pairs button.pk').length, b.pairs.length > 1 ? b.pairs.length : 0, b.name);
  }
  const multi = buildsData.all.find((b) => b.pairs.length > 1);
  if (multi) assert.deepEqual(section($, multi.name).find('button.pk').map((_, b) => b.attribs['data-pair']).get(), multi.pairs.map((_, i) => String(i)));
});

test('tool window: one link per tool, opening in a new tab; tools without a URL say "Tool coming soon"', async () => {
  const $ = await page();
  const live = allPairs.find((p) => p.tool.open), none = allPairs.find((p) => !p.tool.open);
  const dl = dossier($, (live || allPairs[0]).tool.name);
  if (live) {
    const tw = dl.find('a.tw');
    assert.equal(tw.attr('href'), live.tool.open);
    assert.equal(tw.attr('target'), '_blank');
    assert.equal(tw.attr('rel'), 'noopener');
    assert.match(text(tw), /Open the tool/);
  }
  if (none) {
    const soon = dossier($, none.tool.name);
    assert.equal(soon.find('a.tw').length, 0);
    assert.match(text(soon.find('div.tw.tw-soon')), /Tool coming soon/);
  }
  $('article.dz').each((_, a) => {
    const tool = text($(a).find('.dz-n').first());
    const pair = builds.flatMap((b) => b.pairs).find((p) => p.tool.name === tool);
    if (!pair.tool.open) return assert.equal($(a).find('a.tw').length, 0, tool);
    assert.equal($(a).find(`a[href="${pair.tool.open}"]`).length, 1, `${tool}: exactly one link to the tool`);
  });
  assert.ok(dl.find('.dz-tool .dz-n').length && dl.find('.tw svg').length, 'name and drawing');
});

test('case-study foot: a real page links, a missing one says "Coming soon", none means no foot', async () => {
  const $ = await page();
  for (const p of allPairs) {
    const foot = dossier($, p.tool.name).find('.dz-case');
    if (!p.caseStudy) { assert.equal(foot.length, 0, `${p.tool.name}: no foot`); continue; }
    assert.equal(text(foot.find('.dz-cn')), p.caseStudy.name);
    if (p.caseStudy.href) {
      const read = foot.find('a.dz-read');
      assert.equal(read.attr('href'), p.caseStudy.href);
      assert.equal(seen($, read), 'Read the case study →');
    } else {
      assert.equal(foot.find('a.dz-read').length, 0, p.tool.name);
      assert.equal(text(foot.find('span.dz-soon')), 'Coming soon');
    }
  }
  // Role Telemetry has no case study (a rule Stephen fixed)
  assert.equal(section($, 'Role Telemetry').find('.dz-case').length, 0);
  for (const p of allPairs) {
    const story = dossier($, p.tool.name).find('.dz-story');
    if (!p.story) { assert.equal(story.length, 0, `${p.tool.name}: no story when story is null`); continue; }
    assert.equal(story.children().length, 3, p.tool.name);
    assert.deepEqual(story.find('h4').map((_, h) => text($(h))).get(), ['Problem', 'Approach', 'Result']);
  }
});

test('removed sections: no results, expertise, work, contact, stats, forms or inline chat', async () => {
  const $ = await page();
  for (const sel of ['#results', '#expertise', '#work', '#contact', '.lp-stat', 'form', '[data-chat-inline]']) {
    assert.equal($(sel).length, 0, sel);
  }
});

test('canvas slots and the builds JSON for the scripts', async () => {
  const $ = await page();
  assert.equal($('canvas#lp-sky').length, 1);
  assert.equal($('canvas#lp-hole').length, 1);
  const json = $('script#lp-builds');
  assert.equal(json.attr('type'), 'application/json');
  assert.doesNotMatch(json.html(), /</);
  assert.deepEqual(JSON.parse(json.html()), { builds: buildsData.all, capabilities: caps });
  const scripts = $('script[src]').map((_, s) => s.attribs.src).get();
  assert.ok(scripts.includes('/assets/js/universe.js') && scripts.includes('/assets/js/landing.js'), scripts.join(' '));
  assert.ok(!scripts.some((s) => /hero-scene|landing-chart/.test(s)), scripts.join(' '));
  assert.ok($('link[rel=stylesheet][href="/assets/css/landing.css"]').length);
});

test('data is escaped: HTML in names renders as text, in attributes and in the JSON script', () => {
  const evil = '<b>x</b> & "y" </script><script>alert(1)</script>';
  const pair = (n) => ({
    tool: { name: `${evil} tool ${n}`, summary: evil, open: 'https://example.org/?a=1&b="2"', drawing: 'graph' },
    story: { problem: evil, approach: evil, result: evil },
    caseStudy: { name: `${evil} case ${n}`, summary: evil, href: '/case-studies/x/' },
  });
  const hostile = [
    { id: 'evil', name: evil, group: 'main', pairs: [pair(1), pair(2)] },
    { id: 'evil-other', name: `${evil} other`, group: 'other', pairs: [{ ...pair(3), tool: { ...pair(3).tool, open: null }, caseStudy: { name: evil, summary: null, href: null } }] },
  ];
  const capabilities = caps.map((c, i) => (i === 0 ? { ...c, title: evil, text: evil } : c));
  const hData = buildBuildsData(hostile);
  const html = renderTemplate('partials/landing.njk', { site, home: { ...home, capabilities }, buildsData: hData });
  assert.doesNotMatch(html, /<b>x<\/b>/, 'no raw tag from data');
  assert.doesNotMatch(html, /<script>alert/, 'no injected script');
  const $ = cheerio.load(html);
  assert.equal($('b').filter((_, b) => $(b).text() === 'x').length, 0);
  assert.equal($('script').length, 1, 'only the JSON script');
  assert.equal(text($('section.lp-build[data-build=evil] h2.lp-bname')), evil);
  assert.equal(text($('.tb').first()), evil);
  assert.equal(text($('#lp-other li').first()), `${evil} other`);
  assert.equal(text($('.dz-n').first()), `${evil} tool 1`);
  assert.equal(text($('.tw-name b').first()), `${evil} tool 1`);
  assert.equal(text($('.dz-s').first()), evil);
  assert.equal(text($('.dz-part p').first()), evil);
  assert.equal(text($('.dz-cn').first()), `${evil} case 1`);
  assert.equal(seen($, $('.lp-card').first().find('h2')), evil);
  assert.equal($('.lp-pairs').attr('aria-label'), `Pairs in ${evil}`);
  assert.equal($('a.tw').first().attr('aria-label'), `Open the tool: ${evil} tool 1 (opens in a new tab)`);
  assert.equal($('a.tw').first().attr('href'), 'https://example.org/?a=1&b="2"');
  assert.equal(text($('.lp-card').first().find('.lp-prove .sr-only')), `: ${evil}`);
  // the screen readers' static list of the cards
  assert.equal(text($('.lp-sr-cards li').first().find('h2')), evil);
  assert.equal(text($('.lp-sr-cards li').first().find('a .sr-only')), `: ${evil}`);
  const json = $('script#lp-builds').html();
  assert.doesNotMatch(json, /[<>]/);
  assert.doesNotMatch(json, /<\/script/i);
  assert.deepEqual(JSON.parse(json), { builds: hData.all, capabilities });
});

// Ruling Q: no dead links on /. Every internal href (starting with / or #) is a built file; with a fragment, the
// target page holds that id.
// PENDING: the résumé's five capability sections don't exist yet (spec open item 2). Their fragments are skipped
// until they do; the path /resume/ itself must still resolve. Remove an entry once its section exists.
const PENDING_FRAGMENTS = new Set([
  '/resume/#decision-intelligence',
  '/resume/#data-lifecycle-mesh',
  '/resume/#kinetic-governance',
  '/resume/#ontology-telemetry',
  '/resume/#autonomous-intelligence',
]);
test('every internal link on / resolves to a built page, and every fragment to an id on it', async () => {
  const dir = await outDir();
  const $ = await page();
  const hrefs = [...new Set($('[href]').map((_, e) => e.attribs.href).get())]
    .filter((h) => (h.startsWith('/') && !h.startsWith('//')) || h.startsWith('#'));
  assert.ok(hrefs.length > 10, `found ${hrefs.length} internal links`);
  const pages = new Map();
  const load = (path) => {
    if (!pages.has(path)) {
      const rel = decodeURI(path).replace(/^\//, '');
      let file = join(dir, rel.endsWith('/') || rel === '' ? rel + 'index.html' : rel);
      if (!existsSync(file) && !/\.[a-z0-9]+$/i.test(rel)) file = join(dir, rel, 'index.html');
      pages.set(path, existsSync(file) ? readFileSync(file, 'utf8') : null);
    }
    return pages.get(path);
  };
  const dead = [];
  for (const h of hrefs) {
    const [path, frag] = h.split('#');
    const target = path || '/';
    const html = load(target);
    if (html === null) { dead.push(`${h}: no built page ${target}`); continue; }
    if (!frag || PENDING_FRAGMENTS.has(`${target}#${frag}`)) continue;
    if (!/\.html?$|\/$/.test(target)) continue;   // a fragment on a non-page file
    if (cheerio.load(html)(`[id="${frag}"]`).length === 0) dead.push(`${h}: no id "${frag}" on ${target}`);
  }
  assert.deepEqual(dead, []);
  // the case-study pages brought in with the publish merge
  for (const p of ['/case-studies/calendar-devops-tools/', '/case-studies/steppenwolf/']) assert.ok(load(p), `${p} is built`);
});

test('head: title, a description from the five capability titles, JSON-LD jobTitle from site.json', async () => {
  const $ = await page();
  assert.equal($('title').text(), 'Stephen Groff — Data & AI');
  assert.equal($('meta[property="og:title"]').attr('content'), 'Stephen Groff — Data & AI');
  const desc = $('meta[name=description]').attr('content');
  assert.equal(desc, `Stephen Groff: ${caps.map((c) => c.title).join(', ')}.`);
  assert.doesNotMatch(desc, /Minneapolis/);
  assert.equal($('meta[property="og:description"]').attr('content'), desc);
  const ld = JSON.parse($('script[type="application/ld+json"]').html());
  assert.equal(ld.jobTitle, site.title);
});

test('other pages keep their own titles and the shell nav', async () => {
  const dir = await outDir();
  const $ = cheerio.load(readFileSync(join(dir, 'projects/index.html'), 'utf8'));
  assert.doesNotMatch($('title').text(), /Data & AI/);
  assert.equal($('[data-sh-nav]').length, 1);
});

test('footer on /: its text is at least 16px (the type floor), on wide screens and phones', async () => {
  const server = await serve(await outDir());
  const browser = await chromium.launch();
  try {
    for (const width of [1440, 390]) {
      const ctx = await browser.newContext({ viewport: { width, height: 900 } });
      const p = await ctx.newPage();
      await p.goto(server.url + '/');
      const px = await p.locator('.lp-stage > footer.sh-foot span').first().evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
      assert.ok(px >= 16, `${width}px wide: footer text is ${px}px`);
      await ctx.close();
    }
  } finally {
    await browser.close();
    await server.close();
  }
});

test('no-JS completeness: all cards, every build and every tool and case-study link are visible', async () => {
  const server = await serve(await outDir());
  const browser = await chromium.launch();
  try {
    const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 1440, height: 900 } });
    const p = await ctx.newPage();
    await p.goto(server.url + '/');
    // isVisible() is true for opacity:0 and for elements stacked under others, so also require full opacity
    // (the product over the element and its ancestors) and visibility:visible.
    const visible = async (sel) => {
      const loc = p.locator(sel);
      const n = await loc.count();
      for (let i = 0; i < n; i++) {
        const el = loc.nth(i);
        assert.equal(await el.isVisible(), true, `${sel} #${i}`);
        const { opacity, visibility } = await el.evaluate((node) => {
          let o = 1;
          for (let e = node; e && e.nodeType === 1; e = e.parentElement) o *= parseFloat(getComputedStyle(e).opacity);
          return { opacity: o, visibility: getComputedStyle(node).visibility };
        });
        assert.equal(opacity, 1, `${sel} #${i}: opacity`);
        assert.equal(visibility, 'visible', `${sel} #${i}: visibility`);
      }
      return n;
    };
    assert.equal(await visible('.lp-card'), 5);
    assert.equal(await visible('.lp-card h2'), 5);
    assert.equal(await visible('.lp-card p'), 5);
    assert.equal(await visible('.lp-card a.lp-prove'), 5);
    // The cards are stacked one under another, not piled in one grid cell.
    const boxes = await p.locator('.lp-card').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().toJSON()));
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        const [a, b] = [boxes[i], boxes[j]];
        const overlap = a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
        assert.equal(overlap, false, `cards ${i} and ${j} overlap`);
      }
    }
    assert.equal(await visible('section.lp-build'), buildsData.all.length);
    assert.equal(await visible('article.dz'), allPairs.length);
    assert.equal(await visible('.dz-tool .dz-n'), allPairs.length);
    assert.equal(await visible('a.tw'), toolLinks);
    assert.equal(await visible('div.tw.tw-soon'), allPairs.length - toolLinks);
    assert.equal(await visible('a.dz-read'), caseLinks);
    assert.equal(await visible('#lp-links a'), 5);
  } finally {
    await browser.close();
    await server.close();
  }
});

test('a new bare build renders: its tab sits before "Other projects", "Tool coming soon", no story, no foot', async () => {
  const extra = {
    id: 'new-build', name: 'New Build', group: 'main',
    pairs: [{ tool: { name: 'New Tool', summary: null, open: null, drawing: 'graph' }, story: null, caseStudy: null }],
  };
  const lastMain = builds.map((b) => b.group).lastIndexOf('main');
  const all = [...builds.slice(0, lastMain + 1), extra, ...builds.slice(lastMain + 1)];
  const out = await build('development', { buildsData: buildBuildsData(all) });
  const $ = cheerio.load(readFileSync(join(out, 'index.html'), 'utf8'));
  const tabs = $('.tb').map((_, b) => text($(b))).get();
  assert.deepEqual(tabs.slice(-2), ['New Build', 'Other projects']);
  const s = $('section.lp-build[data-build="new-build"]');
  assert.equal(s.length, 1);
  assert.match(text(s.find('div.tw.tw-soon')), /Tool coming soon/);
  assert.equal(s.find('.dz-case').length, 0);
  assert.equal(s.find('.dz-story').length, 0);
  assert.equal(s.find('.lp-pairs').length, 0);
  assert.doesNotMatch(text(s), /null|undefined/);
});

// ---- Production gate (placeholder scan and launch values): unchanged by the v2 page ----

test('assertNoPlaceholders is silent without placeholders and names every placeholder path', () => {
  assert.doesNotThrow(() => assertNoPlaceholders({ a: [{ placeholder: false }], b: { c: 1 } }));
  assert.throws(
    () => assertNoPlaceholders({ projects: [{ title: 'x' }, { title: 'y', placeholder: true }], home: { stats: [{ placeholder: true }] } }),
    (e) => e.message.includes('placeholder content in production') && e.message.includes('projects[1]') && e.message.includes('home.stats[0]'),
  );
});

async function withScanDir(files, fn) {
  const dir = await mkdtemp(join(tmpdir(), 'scan-'));
  for (const [name, value] of Object.entries(files)) await writeFile(join(dir, name), JSON.stringify(value));
  const prev = process.env.PLACEHOLDER_SCAN_DIR;
  process.env.PLACEHOLDER_SCAN_DIR = dir;
  try { return await fn(); } finally {
    if (prev === undefined) delete process.env.PLACEHOLDER_SCAN_DIR; else process.env.PLACEHOLDER_SCAN_DIR = prev;
  }
}

test('production build fails when scanned data holds a placeholder; development build ignores it', async () => {
  await withScanDir({ 'projects.json': [{ title: 'x', placeholder: true }] }, async () => {
    await assert.rejects(() => muted(() => build('production')), /placeholder content in production: projects\[0\]/);
    await assert.doesNotReject(() => build('development'));
  });
});

const LIVE_CHAT = { endpoint: 'https://ask.example.workers.dev/', starters: [] };
const LIVE_CONTACT = { web3formsKey: 'public-test-key' };

test('production build succeeds when scanned data has no placeholders and launch values are set', async () => {
  await withScanDir({ 'projects.json': [{ title: 'x', placeholder: false }], 'chat.json': LIVE_CHAT, 'contact.json': LIVE_CONTACT }, async () => {
    await assert.doesNotReject(() => build('production'));
  });
});

test('assertProductionConfig: needs an https chat endpoint and a contact key unless disabled', () => {
  assert.doesNotThrow(() => assertProductionConfig({ chat: LIVE_CHAT, contact: LIVE_CONTACT }));
  assert.throws(() => assertProductionConfig({ chat: { endpoint: '' }, contact: LIVE_CONTACT }), /chat\.json endpoint/);
  assert.throws(() => assertProductionConfig({ chat: { endpoint: 'http://ask.example.dev/' }, contact: LIVE_CONTACT }), /chat\.json endpoint/);
  assert.throws(() => assertProductionConfig({ chat: undefined, contact: LIVE_CONTACT }), /chat\.json endpoint/);
  assert.throws(() => assertProductionConfig({ chat: LIVE_CHAT, contact: { web3formsKey: '  ' } }), /contact\.json web3formsKey/);
  assert.throws(() => assertProductionConfig({ chat: LIVE_CHAT, contact: undefined }), /contact\.json web3formsKey/);
  assert.throws(() => assertProductionConfig({ chat: { endpoint: '' }, contact: { web3formsKey: '' } }), (e) => /chat\.json/.test(e.message) && /contact\.json/.test(e.message));
  assert.doesNotThrow(() => assertProductionConfig({ chat: { endpoint: '', enabled: false }, contact: { web3formsKey: '', enabled: false } }));
  // CHAT_ENDPOINT (which wins over chat.json when rendering) also satisfies the gate.
  assert.doesNotThrow(() => assertProductionConfig({ chat: { endpoint: '' }, contact: LIVE_CONTACT }, { CHAT_ENDPOINT: 'https://ask.example.dev/' }));
});

test('chatEndpointFor: env var wins; "enabled": false renders no chat', () => {
  assert.equal(chatEndpointFor({ endpoint: 'https://a.dev/' }, {}), 'https://a.dev/');
  assert.equal(chatEndpointFor({ endpoint: 'https://a.dev/' }, { CHAT_ENDPOINT: 'http://localhost:8787/' }), 'http://localhost:8787/');
  assert.equal(chatEndpointFor({ endpoint: '' }, {}), '');
  assert.equal(chatEndpointFor({ endpoint: 'https://a.dev/', enabled: false }, { CHAT_ENDPOINT: 'http://localhost:8787/' }), '');
});

test('production build fails on an empty or non-https chat endpoint or an empty contact key', async () => {
  const ok = { 'projects.json': [{ title: 'x' }] };
  await withScanDir({ ...ok, 'chat.json': { endpoint: '' }, 'contact.json': LIVE_CONTACT }, async () => {
    await assert.rejects(() => muted(() => build('production')), /chat\.json endpoint/);
    await assert.doesNotReject(() => build('development'));
  });
  await withScanDir({ ...ok, 'chat.json': { endpoint: 'http://ask.example.dev/' }, 'contact.json': LIVE_CONTACT }, async () => {
    await assert.rejects(() => muted(() => build('production')), /chat\.json endpoint/);
  });
  await withScanDir({ ...ok, 'chat.json': LIVE_CHAT, 'contact.json': { web3formsKey: '' } }, async () => {
    await assert.rejects(() => muted(() => build('production')), /contact\.json web3formsKey/);
  });
  await withScanDir({ ...ok, 'chat.json': { endpoint: '', enabled: false }, 'contact.json': { web3formsKey: '', enabled: false } }, async () => {
    await assert.doesNotReject(() => build('production'));
  });
});
