#!/usr/bin/env node
// Weekly review data (no AI).
//   npm run report -- week [--to 2026-12-06] [--days 7] [--json]   the week before --to (default now)
//   npm run report -- day [--json]                                  the last 24 hours (the daily operator's data)
//   npm run report -- digest [--commit]                             write missing daily run digests
//   npm run report -- traffic [--days 28] [--commit]                fetch missing GA4 + Search Console days now
//   npm run report -- index [--commit]                              ask Search Console which pages are indexed, now
// Run digests come from the scheduler's local run log; the tick commits them every day.
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { fileURLToPath } from 'node:url';
import { repoRoot } from '../state/niche.mjs';
import { withLock } from '../scheduler/lock.mjs';
import { commitInternal, syncMain } from '../scheduler/git.mjs';
import { weekMarkdown, weekReport, writeDailyDigests } from './report.mjs';
import { writeTrafficSnapshots } from './traffic.mjs';
import { indexSummary, writeIndexSnapshot } from './indexing.mjs';
import { defaultNicheId, loadNiche } from '../state/niche.mjs';

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const { values, positionals } = parseArgs({ allowPositionals: true, options: { to: { type: 'string' }, days: { type: 'string' }, json: { type: 'boolean' }, commit: { type: 'boolean' }, root: { type: 'string' } } });
    const root = values.root ? resolve(values.root) : repoRoot;
    const [command = 'week'] = positionals;
    if (command === 'week' || command === 'day') {
      const to = values.to ? new Date(`${values.to}T00:00:00Z`) : new Date();
      const report = weekReport(root, { to, days: command === 'day' ? 1 : Number(values.days ?? 7) });
      console.log(values.json ? JSON.stringify(report, null, 2) : weekMarkdown(report));
    } else if (command === 'digest') {
      const written = await withLock(root, async () => {
        if (values.commit) syncMain(root);
        const paths = writeDailyDigests(root);
        if (values.commit && paths.length) commitInternal(root, paths, 'report: daily run digest');
        return paths;
      }, { label: 'report digest' });
      console.log(written.length ? `Wrote ${written.join(', ')}` : 'No missing days.');
    } else if (command === 'traffic') {
      const written = await withLock(root, async () => {
        if (values.commit) syncMain(root);
        const niche = loadNiche(defaultNicheId(root), root);
        if (!process.env.GOOGLE_SERVICE_ACCOUNT_JSON) throw new Error('GOOGLE_SERVICE_ACCOUNT_JSON is not set: run it through bws run (docs/operations.md).');
        const paths = await writeTrafficSnapshots(root, niche, { backfillDays: Number(values.days ?? 7), force: true });
        if (values.commit && paths.length) commitInternal(root, paths, `report: traffic ${paths.length} days`);
        return paths;
      }, { label: 'report traffic' });
      const attempt = join(root, '.backoffice', 'traffic-attempt.json');
      if (!written.length && existsSync(attempt)) console.log(readFileSync(attempt, 'utf8'));
      for (const path of written) {
        const s = JSON.parse(readFileSync(join(root, path), 'utf8'));
        console.log(`${s.date}: ${(s.ga4?.pages ?? []).reduce((n, p) => n + p.views, 0)} views, ${(s.searchConsole?.rows ?? []).reduce((n, r) => n + r.impressions, 0)} impressions${s.errors ? ` (problems: ${Object.values(s.errors).join('; ')})` : ''}`);
      }
      if (!written.length) console.log('No missing days.');
    } else if (command === 'index') {
      if (!process.env.GOOGLE_SERVICE_ACCOUNT_JSON) throw new Error('GOOGLE_SERVICE_ACCOUNT_JSON is not set: run it through bws run (docs/operations.md).');
      await withLock(root, async () => {
        if (values.commit) syncMain(root);
        const paths = await writeIndexSnapshot(root, loadNiche(defaultNicheId(root), root), { force: true });
        if (values.commit && paths.length) commitInternal(root, paths, 'report: index status');
      }, { label: 'report index' });
      const x = indexSummary(root);
      console.log(`${x.indexed} of ${x.pages} pages indexed (${Object.entries(x.byCoverage).map(([k, n]) => `${k} ${n}`).join(', ')})`);
      for (const p of x.notIndexed) console.log(`  ${p.url}: ${p.coverage}${p.lastCrawl ? `, crawled ${p.lastCrawl.slice(0, 10)}` : ''}`);
      if (Array.isArray(x.sitemaps)) for (const m of x.sitemaps) console.log(`sitemap ${m.path}: last read ${m.lastDownloaded ?? 'never'}${m.errors ? `, ${m.errors} errors` : ''}`);
    } else {
      throw new Error('Usage: npm run report -- week [--to YYYY-MM-DD] [--json] | day [--json] | digest [--commit] | traffic [--days N] [--commit] | index [--commit]');
    }
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
