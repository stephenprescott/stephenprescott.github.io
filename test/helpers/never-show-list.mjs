import { readFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';

// Internal names that must never show on the site. They live in a local file that is never
// committed (listed in .git/info/exclude), so the public repo does not show them either.
const file = join(resolve(import.meta.dirname, '..'), '.never-show.json');
export const NEVER_SHOW = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : [];
