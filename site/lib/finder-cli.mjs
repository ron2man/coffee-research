#!/usr/bin/env node
// What the home page's setup finder can't place (content/finder.json):
//   npm run finder        published guides no filter question tags (every reader sees them, whatever
//                         they answer) and guide slugs an option names that aren't published.
// Exits 1 when either list is not empty, so a check can call it; the site build does not.
import { finderCoverage, loadFinder } from './finder.mjs';
import { loadSiteData, repoRoot } from './site-data.mjs';

const { posts } = loadSiteData({ mode: 'production' });
const { untagged, unknown } = finderCoverage(loadFinder(repoRoot), posts);
console.log(`${posts.length} published guides.`);
console.log(untagged.length ? `Not placed by any filter question (${untagged.length}):\n${untagged.map((s) => `  ${s}`).join('\n')}` : 'Every published guide is placed by at least one filter question.');
if (unknown.length) console.log(`Named in content/finder.json but not published (${unknown.length}):\n${unknown.map((s) => `  ${s}`).join('\n')}`);
if (untagged.length || unknown.length) process.exitCode = 1;
