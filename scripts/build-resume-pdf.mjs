import { resolve } from 'node:path';
import { chromium } from 'playwright';
import { serve } from '../test/helpers/serve.mjs';

// Prints /resume/pdf/ (the "Quiet Navy" print design, from src/_data/resume.json) to
// <siteDir>/resume/stephen-groff-resume.pdf. The page's own @page rule sets Letter and the margins.
const siteDir = process.argv[2];
if (!siteDir) {
  console.error('usage: node scripts/build-resume-pdf.mjs <siteDir>');
  process.exit(1);
}

let server;
let browser;
try {
  server = await serve(resolve(siteDir));
  // Linux Chromium (the deploy) otherwise rounds letter widths to whole pixels, which spaces the text unevenly.
  browser = await chromium.launch({ args: ['--font-render-hinting=none'] });
  const page = await browser.newPage();
  const res = await page.goto(`${server.url}/resume/pdf/`, { waitUntil: 'networkidle' });
  if (!res || !res.ok()) throw new Error(`/resume/pdf/ returned HTTP ${res ? res.status() : 'no response'}`);
  const text = await page.locator('body').innerText();
  if (!text.includes('Stephen Groff') || !text.includes('651-300-7201')) {
    throw new Error('/resume/pdf/ is missing expected resume content');
  }
  await page.pdf({
    path: resolve(siteDir, 'resume/stephen-groff-resume.pdf'),
    preferCSSPageSize: true,
    printBackground: false,
  });
} catch (err) {
  console.error(err);
  process.exitCode = 1;
} finally {
  if (browser) await browser.close();
  if (server) await server.close();
}
