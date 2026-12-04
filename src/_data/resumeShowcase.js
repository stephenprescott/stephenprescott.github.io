import { readFileSync, readdirSync } from 'node:fs';
import { buildResumeShowcase } from '../../lib/resume-showcase.mjs';

const read = (name) => JSON.parse(readFileSync(new URL(`./${name}.json`, import.meta.url), 'utf8'));

// each case study page's <h1>, keyed by its URL (/case-studies/<file name>/)
function caseStudyTitles() {
  const dir = new URL('../case-studies/', import.meta.url);
  const titles = {};
  for (const f of readdirSync(dir).filter((n) => n.endsWith('.html'))) {
    const m = readFileSync(new URL(f, dir), 'utf8').match(/<h1[^>]*>([^<]+)<\/h1>/);
    if (m) titles[`/case-studies/${f.replace(/\.html$/, '')}/`] = m[1].trim();
  }
  return titles;
}

export default function () {
  return buildResumeShowcase(read('builds'), caseStudyTitles());
}
