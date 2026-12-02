import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { build } from './helpers/build.mjs';
import { renderMacro, assertMatchesGolden } from './helpers/render.mjs';

const links = [
  { label: 'Work', href: '#work' },
  { label: 'About', href: '#about' },
  { label: 'Contact', href: '#contact' },
];
const C = 'components/';

test('SkipLink matches golden', () => {
  assertMatchesGolden('SkipLink', renderMacro(C + 'skip-link.njk', 'skipLink'));
});

test('Button primary and quiet match golden', () => {
  assertMatchesGolden('Button', renderMacro(C + 'button.njk', 'button', { label: 'See my work', href: '#work', variant: 'primary' }));
  assertMatchesGolden('Button.quiet', renderMacro(C + 'button.njk', 'button', { label: 'Resume', href: '/resume.pdf', variant: 'quiet' }));
});

test('Icon matches golden', () => {
  assertMatchesGolden('Icon', renderMacro(C + 'icon.njk', 'icon', { name: 'github-logo', size: 20 }));
});

test('ThemeToggle matches golden in dark and light states', () => {
  assertMatchesGolden('ThemeToggle', renderMacro(C + 'theme-toggle.njk', 'themeToggle'));
  assertMatchesGolden('ThemeToggle.light', renderMacro(C + 'theme-toggle.njk', 'themeToggle', { theme: 'light' }));
});

test('Navbar matches golden', () => {
  const action = renderMacro(C + 'theme-toggle.njk', 'themeToggle');
  assertMatchesGolden('Navbar', renderMacro(C + 'navbar.njk', 'navbar', { brand: 'Stephen Groff', brandHref: '/', links, action }));
});

test('Footer matches golden', () => {
  assertMatchesGolden('Footer', renderMacro(C + 'footer.njk', 'footer', {
    brand: 'Stephen Groff',
    columns: [{ title: 'Site', links }, { title: 'Elsewhere', links: [{ label: 'GitHub', href: 'https://github.com/x' }] }],
    legal: '© 2026 Stephen Groff.',
  }));
});

test('built résumé page sits on the dark shell: no theme toggle, theme script or light tokens', async () => {
  const dir = await build();
  const html = readFileSync(join(dir, 'resume/index.html'), 'utf8');
  assert.match(html, /<html lang="en" class="sh">/);
  assert.match(html, /<body class="sh-root">/);
  assert.doesNotMatch(html, /data-theme|ws-theme|theme\.js|tokens\.css|ws-icon-btn/);
  assert.match(html, /<a class="sh-skip" href="#main">/);
  assert.match(html, /<main id="main">/);
});
