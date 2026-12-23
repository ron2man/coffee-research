// Publishing (rebuild-spec principle 7): a passed draft becomes content/published/<slug>.md in a
// pull request that a human merges. When the file reaches main, the next tick marks the item
// `published`.
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { transition } from '../state/machine.mjs';
import { categoryIds, defaultNicheId, loadNiche } from '../state/niche.mjs';
import { loadCardsSync } from '../state/knowledge.mjs';
import { contentIndex } from '../state/content.mjs';
import { listTools } from '../state/tools.mjs';
import { loadItems, readJson, saveItem, writeJsonAtomic } from '../state/store.mjs';
import { runChecks } from '../feedback/checks.mjs';
import { githubUrl, pushFilesToBranch } from '../scheduler/git.mjs';
import { illustrationFor } from '../scheduler/assist.mjs';
import { ILLUSTRATIONS_DIR } from '../state/illustrations.mjs';
import { agentFigures, figureIds, figureMarkers, FIGURES_DIR } from '../state/figures.mjs';
import { agentsDir } from '../agents/registry.mjs';

export const PUBLISHED_DIR = 'content/published';
export const REQUESTS_DIR = 'data/publish';

const field = (key, value) => `${key}: ${JSON.stringify(value)}`;

/** The published Markdown file: frontmatter (rebuild-spec 6.5) and the body, tokens kept. */
export function publishedMarkdown(draft, { publishedAt, updatedAt = publishedAt, category = null, illustration = null }) {
  const front = [
    field('title', draft.title),
    ...(draft.seoTitle ? [field('seoTitle', draft.seoTitle)] : []),
    field('slug', draft.slug),
    field('description', draft.description),
    field('market', draft.market),
    field('language', draft.language),
    ...(category ? [field('category', category)] : []),
    field('primaryQuery', draft.primaryQuery),
    field('relatedQueries', draft.relatedQueries ?? []),
    field('publishedAt', publishedAt),
    field('updatedAt', updatedAt),
    field('productIds', draft.productIds ?? []),
    field('offerIds', draft.offerIds ?? []),
    field('tools', draft.tools ?? []),
    ...(illustration ? [field('image', { illustration })] : []),
    field('claimsFile', `${PUBLISHED_DIR}/${draft.slug}.claims.json`),
    field('disclosure', true),
  ];
  return `---\n${front.join('\n')}\n---\n\n${draft.body.trim()}\n`;
}

const read = (root, item, name) => (item.artifacts[name] && existsSync(join(root, item.artifacts[name])) ? readJson(join(root, item.artifacts[name])) : null);

/** The agent that draws each guide's own drawing (agent.json `assists: illustration`), if there is one. */
export function illustratorName(dir = agentsDir) {
  for (const name of readdirSync(dir)) {
    const file = join(dir, name, 'agent.json');
    if (existsSync(file) && readJson(file).assists === 'illustration') return name;
  }
  return null;
}

/** The guide's own drawing id, or null. Throws nothing; publishProblems says when it's still missing. */
function guideDrawing(root, item, niche) {
  const name = niche.illustrations ? illustratorName() : null;
  return name ? illustrationFor(root, item, name) : null;
}

/** Everything that must be true before a post can go out. Returns problems (empty = ready). */
export function publishProblems(root, item) {
  const problems = [];
  if (item.status !== 'passed') problems.push(`it is ${item.status}; only drafts that passed the judge can be published`);
  const draft = read(root, item, 'writer');
  if (!draft) return [...problems, 'it has no draft'];
  const niche = loadNiche(defaultNicheId(root), root);
  const { cards } = loadCardsSync(join(root, 'knowledge'), categoryIds(niche));
  const checks = runChecks('writer', [{ itemId: item.id, artifact: draft }], {
    today: new Date().toISOString().slice(0, 10), cards, markets: niche.markets,
    existingContent: contentIndex(root), tools: new Set(listTools(root).map((t) => t.id)),
    ...(niche.figures ? { figures: figureIds(root, niche.figures) } : {}),
  });
  problems.push(...checks.blocking.map((b) => b.replace(/^[^:]+: /, '')));
  // Every guide gets its own drawing before it goes out (the illustrator, an assist agent, runs on
  // passed items). If it declined, the guide goes out with a shared drawing and the site's
  // drawing-reuse check says so on the pull request.
  if (niche.illustrations && illustratorName() && !guideDrawing(root, item, niche)) problems.push('it is waiting for its drawing (the illustrator draws it at a coming tick)');
  if (existsSync(join(root, PUBLISHED_DIR, `${draft.slug}.md`))) problems.push(`${PUBLISHED_DIR}/${draft.slug}.md already exists`);
  return problems;
}

/**
 * Open the publishing pull request. Pushes branch publish/<slug> with the post and its claims,
 * then opens the PR with the GitHub CLI when it's installed; otherwise returns the compare URL.
 * Writes data/publish/<itemId>.json (internal) and returns { written, prUrl, branch }.
 */
export function requestPublish(root, itemId, { by = 'human', now = new Date(), push = pushFilesToBranch, openPr = ghPullRequest } = {}) {
  const item = loadItems(root).items.find((i) => i.id === itemId);
  if (!item) throw new Error(`No item ${itemId}`);
  const problems = publishProblems(root, item);
  if (problems.length) throw new Error(`Can't publish yet: ${problems.join(' ')}`);
  const draft = read(root, item, 'writer');
  const niche = loadNiche(defaultNicheId(root), root);
  const drawing = guideDrawing(root, item, niche);
  const card = loadCardsSync(join(root, 'knowledge'), categoryIds(loadNiche(defaultNicheId(root), root))).cards.get(draft.offerIds?.[0] ?? draft.productIds?.[0]);
  const date = now.toISOString().slice(0, 10);
  const files = {
    [`${PUBLISHED_DIR}/${draft.slug}.md`]: publishedMarkdown(draft, { publishedAt: date, category: card?.category ?? null, illustration: drawing?.id ?? null }),
    [`${PUBLISHED_DIR}/${draft.slug}.claims.json`]: `${JSON.stringify({ slug: draft.slug, itemId, claims: draft.claims ?? [] }, null, 2)}\n`,
  };
  // The branch carries the guide's drawing too. The illustrator draws it in the same tick that
  // opens this PR, and that tick's commit reaches main only after the branch is cut, so without
  // this the PR's checks run against a main that doesn't have the drawing yet and stay red. When
  // main already has the same files they add nothing to the PR's diff.
  for (const ext of ['svg', 'json']) {
    const path = `${ILLUSTRATIONS_DIR}/${drawing?.id}.${ext}`;
    if (drawing?.id && existsSync(join(root, path))) files[path] = readFileSync(join(root, path), 'utf8');
  }
  // Likewise the diagrammer's figures the post shows (hand-made ones are already in site/).
  const agentMade = agentFigures(root);
  for (const id of new Set(figureMarkers(draft.body))) {
    if (!agentMade[id]) continue;
    for (const ext of ['svg', 'json']) {
      const path = `${FIGURES_DIR}/${id}.${ext}`;
      if (existsSync(join(root, path))) files[path] = readFileSync(join(root, path), 'utf8');
    }
  }
  const branch = `publish/${draft.slug}`;
  const title = `Publish: ${draft.slug}`;
  const sha = push(root, files, branch, `${title}\n\nApproved by ${by} from the dashboard. Item ${itemId}.`);
  const repo = githubUrl(root);
  const body = `Approved for publishing by ${by}.\n\n- Item: \`${itemId}\`\n- Post: \`${PUBLISHED_DIR}/${draft.slug}.md\`\n\nMerging this publishes the guide. The scheduler marks the item published at its next tick.`;
  const prUrl = openPr(root, { branch, title, body }) ?? (repo ? `${repo}/compare/main...${branch}?expand=1` : null);
  const path = `${REQUESTS_DIR}/${itemId}.json`;
  writeJsonAtomic(join(root, path), { itemId, slug: draft.slug, status: 'open', branch, sha, prUrl, requestedBy: by, at: now.toISOString() });
  return { written: [path], prUrl, branch };
}

/** Open a PR with the GitHub CLI if it's installed and signed in; null otherwise. */
export function ghPullRequest(root, { branch, title, body }) {
  const result = spawnSync('gh', ['pr', 'create', '--head', branch, '--base', 'main', '--title', title, '--body', body], { cwd: root, encoding: 'utf8' });
  if (result.status === 0) return result.stdout.trim().split('\n').at(-1);
  const existing = spawnSync('gh', ['pr', 'view', branch, '--json', 'url', '--jq', '.url'], { cwd: root, encoding: 'utf8' });
  return existing.status === 0 ? existing.stdout.trim() : null;
}

/** Items whose post is now on main move from passed to published. Returns the files written. */
export function syncPublished(root, items) {
  const written = [];
  for (const item of items.filter((i) => i.status === 'passed')) {
    const draft = read(root, item, 'writer');
    if (!draft || !existsSync(join(root, PUBLISHED_DIR, `${draft.slug}.md`))) continue;
    saveItem(root, transition(item, 'published', { by: 'scheduler', reason: `${PUBLISHED_DIR}/${draft.slug}.md is on main` }));
    written.push(`data/items/${item.id}.json`);
  }
  return written;
}

/**
 * Approve without pushing: writes a queued request (internal data). The scheduler opens the pull
 * request at its next tick, from the machine that can push. Used where git can't push (e.g. an
 * assistant working in a sandbox).
 */
export function queuePublish(root, itemId, { by = 'human', now = new Date() } = {}) {
  const item = loadItems(root).items.find((i) => i.id === itemId);
  if (!item) throw new Error(`No item ${itemId}`);
  const problems = publishProblems(root, item);
  if (problems.length) throw new Error(`Can't publish yet: ${problems.join(' ')}`);
  const path = `${REQUESTS_DIR}/${itemId}.json`;
  writeJsonAtomic(join(root, path), { itemId, status: 'queued', requestedBy: by, at: now.toISOString() });
  return path;
}

/** Open the pull requests for queued approvals. Returns the files written. */
export function processPublishQueue(root, options = {}) {
  const dir = join(root, REQUESTS_DIR);
  if (!existsSync(dir)) return [];
  const written = [];
  for (const name of readdirSync(dir).filter((n) => n.endsWith('.json'))) {
    const request = readJson(join(dir, name));
    if (request.status !== 'queued') continue;
    try {
      written.push(...requestPublish(root, request.itemId, { by: request.requestedBy, ...options }).written);
    } catch (error) {
      writeJsonAtomic(join(dir, name), { ...request, status: 'failed', error: error.message });
      written.push(`${REQUESTS_DIR}/${name}`);
    }
  }
  return written;
}
