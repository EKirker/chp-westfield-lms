#!/usr/bin/env node
/**
 * Enforces the import rules from docs/architecture.md. Run with `npm run check:boundaries`.
 *
 *   app/                 may import anything in the web app
 *   features/<name>/     may import shared/, styles/ and its own folder, never another feature or app/
 *   shared/              may import shared/ and styles/ only
 *   packages/shared/     may not import from apps/
 *
 * Every import is resolved to a real path first, so relative imports ("../profile/x")
 * can't sneak around the rules.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const webSrc = join(root, 'apps/web/src');
const sharedPkg = join(root, 'packages/shared/src');

const IMPORT_RE =
  /(?:import|export)\s[^'"]*?from\s*['"]([^'"]+)['"]|import\s*\(\s*['"]([^'"]+)['"]\s*\)|import\s+['"]([^'"]+)['"]/g;

function* walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) yield* walk(p);
    else if (/\.(tsx?|mts|mjs|js)$/.test(name)) yield p;
  }
}

/** Which zone of the web app a path belongs to: app | shared | styles | feature:<name> | other */
function zone(absPath) {
  const rel = relative(webSrc, absPath);
  if (rel.startsWith('..')) return 'outside';
  const [top, second] = rel.split(sep);
  if (top === 'features') return `feature:${second}`;
  return top === 'app' || top === 'shared' || top === 'styles' ? top : 'other';
}

function resolveSpec(fromFile, spec) {
  if (spec.startsWith('@/')) return join(webSrc, spec.slice(2));
  if (spec.startsWith('.')) return resolve(dirname(fromFile), spec);
  return null; // a package (react, @lms/shared, …)
}

const problems = [];
const report = (file, text, spec, why) => {
  const line = text.slice(0, text.indexOf(spec)).split('\n').length;
  problems.push(`${relative(root, file)}:${line}  imports "${spec}"  ${why}`);
};

for (const file of walk(webSrc)) {
  const text = readFileSync(file, 'utf8');
  const from = zone(file);
  for (const m of text.matchAll(IMPORT_RE)) {
    const spec = m[1] ?? m[2] ?? m[3];
    const target = resolveSpec(file, spec);
    if (!target) continue;
    const to = zone(target);
    if (to === 'outside') report(file, text, spec, '- the web app must not reach outside apps/web/src');
    else if (from === 'shared' && (to === 'app' || to.startsWith('feature:')))
      report(file, text, spec, '- shared/ must not depend on app/ or features/');
    else if (from.startsWith('feature:') && to === 'app') report(file, text, spec, '- features must not import app/');
    else if (from.startsWith('feature:') && to.startsWith('feature:') && to !== from)
      report(file, text, spec, `- ${from} must not import ${to} (move the shared part to shared/)`);
  }
}

for (const file of walk(sharedPkg)) {
  const text = readFileSync(file, 'utf8');
  for (const m of text.matchAll(IMPORT_RE)) {
    const spec = m[1] ?? m[2] ?? m[3];
    const target = resolveSpec(file, spec);
    if (spec.startsWith('@/') || (target && relative(sharedPkg, target).startsWith('..')))
      report(file, text, spec, '- packages/shared must be self-contained (the API server uses it too)');
  }
}

if (problems.length) {
  console.error(`Import boundary violations (${problems.length}):\n  ${problems.join('\n  ')}`);
  process.exit(1);
}
console.log('Import boundaries OK');
