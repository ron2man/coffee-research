#!/usr/bin/env node
// npm run site:audit: check the last production build (site/dist). Build first:
//   npm run site:build:production && npm run site:audit
// Exits 1 when it finds problems, so the operator's weekly check and any CI can use it.
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { auditSite, latestIndexReport } from './audit.mjs';
import { repoRoot, siteDir, SITE_URL } from './site-data.mjs';

const dist = join(siteDir, 'dist');
if (!existsSync(dist)) {
  console.error('No build in site/dist. Run: npm run site:build:production');
  process.exit(1);
}
const { pages, problems } = auditSite(dist, { siteUrl: SITE_URL, indexReport: latestIndexReport(repoRoot) });
console.log(`${pages} built pages checked.`);
if (!problems.length) console.log('No problems found.');
const byKind = Map.groupBy ? Map.groupBy(problems, (p) => p.kind) : problems.reduce((m, p) => m.set(p.kind, [...(m.get(p.kind) ?? []), p]), new Map());
for (const [kind, list] of byKind) {
  console.log(`\n${kind} (${list.length})`);
  for (const p of list.slice(0, 20)) console.log(`  ${p.page}  ${p.detail}`);
  if (list.length > 20) console.log(`  … and ${list.length - 20} more`);
}
if (problems.length) process.exitCode = 1;
