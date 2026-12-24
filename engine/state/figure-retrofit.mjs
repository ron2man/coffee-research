// Figures for guides that went out before the diagrammer existed. On an idle tick the diagrammer
// draws one published guide a numbered figure from that guide's own evidence (its claims file) and
// names the place for it: a heading or the start of a paragraph. The guide's words are not
// rewritten: a deterministic step adds the `{{figure <id>}}` line after that block and sets
// `updatedAt`, and the change reaches readers only through its own pull request
// (engine/publish/figure-prs.mjs). Requests live in data/figure-retrofits/<slug>.json.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { readJson } from './store.mjs';
import { figureMarkers } from './figures.mjs';

export const RETROFITS_DIR = 'data/figure-retrofits';
export const PUBLISHED_DIR = 'content/published';
/** At most this many figure PRs wait for the veto window at once, so the project lead isn't flooded (3 until 2026-12-24; raised to 10 at his ask so the published guides get figures in days, not weeks). */
export const MAX_OPEN_RETROFITS = 10;
const SOURCES_HEADING = /^#+\s*How this guide was put together/i;

/** Every retrofit request: [{ slug, itemId, figureId, anchor, status, ... }]. */
export function retrofitRequests(root) {
  const dir = join(root, RETROFITS_DIR);
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((n) => n.endsWith('.json')).sort().map((n) => ({ path: `${RETROFITS_DIR}/${n}`, ...readJson(join(dir, n)) }));
}

/** Requests still on their way to readers (queued for a PR, or a PR open). */
export const pendingRetrofits = (root) => retrofitRequests(root).filter((r) => ['queued', 'open'].includes(r.status));

/** A published guide's file, split: { front (frontmatter lines, without the --- fences), body }. */
export function splitPublished(markdown) {
  const match = /^---\n([\s\S]*?)\n---\n\n?([\s\S]*)$/.exec(markdown);
  if (!match) return null;
  return { front: match[1].split('\n'), body: match[2] };
}

/** The claim IDs a published guide's claims file lists, sorted. */
export function publishedClaimIds(root, slug) {
  const file = join(root, PUBLISHED_DIR, `${slug}.claims.json`);
  if (!existsSync(file)) return [];
  const { claims = [] } = readJson(file);
  return [...new Set(claims.flatMap((c) => c.claimIds ?? []))].sort();
}

const lineText = (line) => line.replace(/^#+\s*/, '').trim();

/**
 * Where an anchor points in a body: the index of the last line of the block (heading, paragraph or
 * list) that starts with the anchor text, or problems. The anchor must start exactly one line, at
 * least 8 characters, outside the sources section and not on a {{…}} marker line.
 */
export function anchorBlock(body, anchor) {
  const want = String(anchor ?? '').trim();
  if (want.length < 8) return { problems: ['anchor must be the first words (at least 8 characters) of a heading or paragraph in the guide'] };
  const lines = body.split('\n');
  const sources = lines.findIndex((line) => SOURCES_HEADING.test(line));
  const hits = lines.map((line, i) => (lineText(line).startsWith(want) ? i : -1)).filter((i) => i >= 0);
  if (hits.length === 0) return { problems: [`anchor "${want.slice(0, 60)}" doesn't start any line of the guide; copy the heading or the first words of the paragraph exactly`] };
  if (hits.length > 1) return { problems: [`anchor "${want.slice(0, 60)}" starts ${hits.length} lines; give enough words to pick one`] };
  const start = hits[0];
  if (/^\{\{/.test(lines[start].trim())) return { problems: ['anchor must be a heading or paragraph, not a {{…}} line'] };
  if (sources >= 0 && start >= sources) return { problems: ['the figure must go before the "How this guide was put together" section'] };
  let end = start;
  // A heading is its own block; a paragraph or list runs to the next blank line.
  if (!/^#+\s/.test(lines[start])) while (end + 1 < lines.length && lines[end + 1].trim() !== '') end += 1;
  return { problems: [], end };
}

/** Problems with a retrofit figure's placement in a published guide body (empty = fine). */
export function anchorProblems(body, anchor) {
  const problems = [];
  if (figureMarkers(body).length) problems.push('the guide already shows a figure');
  problems.push(...anchorBlock(body, anchor).problems);
  return problems;
}

/**
 * The published file with the figure added: `{{figure <id>}}` on its own line after the anchor's
 * block, and `updatedAt` set to `date`. Nothing else in the file changes. Throws when the anchor
 * doesn't hold.
 */
export function insertFigure(markdown, { anchor, figureId, date }) {
  const parts = splitPublished(markdown);
  if (!parts) throw new Error('not a published guide (no frontmatter)');
  const { problems, end } = anchorBlock(parts.body, anchor);
  if (problems.length) throw new Error(problems.join('; '));
  if (figureMarkers(parts.body).length) throw new Error('the guide already shows a figure');
  const lines = parts.body.split('\n');
  const body = [...lines.slice(0, end + 1), '', `{{figure ${figureId}}}`, ...(lines[end + 1]?.trim() === '' ? [] : ['']), ...lines.slice(end + 1)].join('\n');
  let dated = false;
  const front = parts.front.map((line) => {
    if (!line.startsWith('updatedAt:')) return line;
    dated = true;
    return `updatedAt: ${JSON.stringify(date)}`;
  });
  if (!dated) front.push(`updatedAt: ${JSON.stringify(date)}`);
  return `---\n${front.join('\n')}\n---\n\n${body}`;
}

/** The published guide's markdown, or null. */
export function readPublished(root, slug) {
  const file = join(root, PUBLISHED_DIR, `${slug}.md`);
  return existsSync(file) ? readFileSync(file, 'utf8') : null;
}
