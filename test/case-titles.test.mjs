// builds.json must show each case study under its page's own title and intro paragraph.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { load } from 'cheerio';

const builds = JSON.parse(readFileSync('src/_data/builds.json', 'utf8'));
const studies = builds.flatMap((b) => b.pairs).map((p) => p.caseStudy).filter((c) => c && c.href);

test('every case study uses its page title and intro', () => {
  for (const c of studies) {
    const $ = load(readFileSync(`src/case-studies/${c.href.split('/').filter(Boolean).pop()}.html`, 'utf8'));
    const h1 = $('h1').first();
    assert.equal(c.name, h1.text().trim(), c.href);
    assert.equal(c.summary, h1.nextAll('p').first().text().trim(), c.href);
    assert.equal(c.blurb, undefined, `${c.href}: no second summary`);
    assert.equal(c.nameHtml, undefined, `${c.href}: no second title`);
    assert.equal(c.pickerName, undefined, `${c.href}: no tab title`);
  }
});
