// Agent docs name only files that exist. Run: node test/docs.js
// A backticked `name.ext` in a doc must match a tracked file (a path suffix, so `model/types.ts` and `types.ts` both pass).
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';

const tracked = execFileSync('git', ['ls-files', '-co', '--exclude-standard'], {encoding: 'utf8'})
  .split('\n')
  .filter(Boolean);
const docs = tracked.filter((path) => /(^|\/)(CLAUDE|README|PRODUCT)\.md$/.test(path));
assert.ok(docs.length >= 3, `expected CLAUDE.md, README.md and PRODUCT.md, found ${docs}`);

const missing = [];
for (const doc of docs) {
  const mentions = readFileSync(doc, 'utf8').matchAll(
    /`([^`\s*]+\.(?:ts|js|svelte|css|json|yml|md|html|webmanifest))`/g,
  );
  for (const [, name] of mentions) {
    if (name.startsWith('.') && !name.startsWith('.github/')) continue; // extension lists such as `.svelte.ts`
    if (!tracked.some((path) => path === name || path.endsWith(`/${name}`))) missing.push(`${doc}: ${name}`);
  }
}
assert.deepEqual(missing, [], `docs name files that do not exist:\n${missing.join('\n')}`);
