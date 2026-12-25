// Pull requests that add a figure to an already-published guide (engine/state/figure-retrofit.mjs).
// Each tick, from the machine that can push:
//  1. a queued request becomes branch figure/<slug>: the guide's file with the `{{figure <id>}}`
//     line added after its anchor and `updatedAt` set, plus the figure's files, and a PR
//     "Figure: <slug>";
//  2. an open PR merges itself like a publishing PR (niche.json publishing.autoMerge): after
//     vetoHours, with green checks, unless it has the "hold" label. A red PR gets its branch
//     brought up to date with main at most every REFRESH_HOURS. A PR that conflicts with main
//     (another PR for the same guide merged first, and both set `updatedAt`) can't merge and
//     can't be brought up to date, so its branch is rebuilt on main: the same change made again to
//     the guide as main has it now, at most every REFRESH_HOURS. It merges once its checks pass
//     on the new branch; its veto window still counts from when the PR opened;
//  3. merged or closed PRs are recorded. `figureAddedAt` (the merge date) is what traffic is
//     compared against. A closed request is never retried.
// Drawings for published guides without one of their own (engine/state/illustration-retrofit.mjs)
// go out the same way: branch illustration/<slug>, the guide with its frontmatter `image` set plus
// the drawing's files, a PR "Drawing: <slug>", and `illustrationAddedAt` on merge.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { writeJsonAtomic } from '../state/store.mjs';
import { pushFilesToBranch } from '../scheduler/git.mjs';
import { FIGURES_DIR } from '../state/figures.mjs';
import { insertFigure, PUBLISHED_DIR, readPublished, retrofitRequests } from '../state/figure-retrofit.mjs';
import { ILLUSTRATIONS_DIR } from '../state/illustrations.mjs';
import { illustrationRetrofitRequests, setIllustration } from '../state/illustration-retrofit.mjs';
import { searchRefreshRequests, setSearchFields } from '../state/search-refresh.mjs';
import { checksGreen, checksRed, ghCli, HOLD_LABEL, REFRESH_HOURS } from './autopr.mjs';

export const branchFor = (slug) => `figure/${slug}`;

/** The files the PR changes: the guide with its figure line, and the figure itself. */
export function retrofitFiles(root, request, { date }) {
  const markdown = readPublished(root, request.slug);
  if (!markdown) throw new Error(`${PUBLISHED_DIR}/${request.slug}.md is missing`);
  const files = { [`${PUBLISHED_DIR}/${request.slug}.md`]: insertFigure(markdown, { anchor: request.anchor, figureId: request.figureId, date }) };
  for (const ext of ['svg', 'json']) {
    const path = `${FIGURES_DIR}/${request.figureId}.${ext}`;
    if (!existsSync(join(root, path))) throw new Error(`${path} is missing`);
    files[path] = readFileSync(join(root, path), 'utf8');
  }
  return files;
}

/** What differs between the two kinds of PR for a published guide. */
const FIGURE = {
  noun: 'figure',
  title: (r) => `Figure: ${r.slug}`,
  requests: retrofitRequests,
  branchFor,
  files: retrofitFiles,
  addedAt: 'figureAddedAt',
  commit: (r) => `Figure: ${r.slug}\n\nAdds figure ${r.figureId} to the published guide. The guide's text is unchanged.`,
  describe: (r) => [
    `Adds the numbered figure \`${r.figureId}\` to the published guide \`${r.slug}\`.`,
    '',
    `- Where: after "${r.anchor}". The guide's words are not changed; only the \`{{figure ${r.figureId}}}\` line is added and \`updatedAt\` is set.`,
    "- Every line of the figure's key cites claims from the guide's own claims file.",
  ],
  short: (r) => `Adds the numbered figure \`${r.figureId}\` to the published guide \`${r.slug}\`.`,
};

export const illustrationBranchFor = (slug) => `illustration/${slug}`;

/** The files a drawing PR changes: the guide with its `image` set, and the drawing itself. */
export function illustrationRetrofitFiles(root, request, { date }) {
  const markdown = readPublished(root, request.slug);
  if (!markdown) throw new Error(`${PUBLISHED_DIR}/${request.slug}.md is missing`);
  const files = { [`${PUBLISHED_DIR}/${request.slug}.md`]: setIllustration(markdown, { illustrationId: request.illustrationId, date }) };
  for (const ext of ['svg', 'json']) {
    const path = `${ILLUSTRATIONS_DIR}/${request.illustrationId}.${ext}`;
    if (!existsSync(join(root, path))) throw new Error(`${path} is missing`);
    files[path] = readFileSync(join(root, path), 'utf8');
  }
  return files;
}

const ILLUSTRATION = {
  noun: 'drawing',
  title: (r) => `Drawing: ${r.slug}`,
  requests: illustrationRetrofitRequests,
  branchFor: illustrationBranchFor,
  files: illustrationRetrofitFiles,
  addedAt: 'illustrationAddedAt',
  commit: (r) => `Drawing: ${r.slug}\n\nGives the published guide its own drawing, ${r.illustrationId}. The guide's text is unchanged.`,
  describe: (r) => [
    `Gives the published guide \`${r.slug}\` its own drawing, \`${r.illustrationId}\`, in place of the shared one it shows now.`,
    '',
    "- Only the frontmatter changes: `image` is set and `updatedAt` too. The guide's words are not changed.",
    '- The drawing passed the house-style checks (niche.json `illustrations`).',
  ],
  short: (r) => `Gives the published guide \`${r.slug}\` its own drawing, \`${r.illustrationId}\`.`,
};

export const searchBranchFor = (slug) => `search-title/${slug}`;

/** The file a search-title PR changes: the guide with its seoTitle and description replaced. */
export function searchRefreshFiles(root, request) {
  const markdown = readPublished(root, request.slug);
  if (!markdown) throw new Error(`${PUBLISHED_DIR}/${request.slug}.md is missing`);
  return { [`${PUBLISHED_DIR}/${request.slug}.md`]: setSearchFields(markdown, { seoTitle: request.seoTitle, description: request.description }) };
}

const SEARCH = {
  noun: 'search title',
  title: (r) => `Search title: ${r.slug}`,
  requests: searchRefreshRequests,
  branchFor: searchBranchFor,
  files: (root, r) => searchRefreshFiles(root, r),
  addedAt: 'searchTitleAddedAt',
  commit: (r) => `Search title: ${r.slug}\n\nNew seoTitle and description for searches the guide already shows for. The guide's text is unchanged.`,
  describe: (r) => [
    `New search title and description for \`${r.slug}\`, for searches Google already shows it for on positions 4–20:`,
    '',
    ...(r.queries ?? []).slice(0, 5).map((q) => `- "${q.query}": ${q.impressions} impressions, ${q.clicks} clicks, position ${q.position}`),
    '',
    `- seoTitle: ${JSON.stringify(r.before?.seoTitle ?? null)} → ${JSON.stringify(r.seoTitle)}`,
    `- description: ${JSON.stringify(r.before?.description ?? null)} → ${JSON.stringify(r.description)}`,
    "- Only these two frontmatter lines change. The guide's words, title and claims don't; `updatedAt` stays.",
  ],
  short: (r) => `New search title and description for \`${r.slug}\`.`,
};

export const autoFigurePullRequests = (root, options = {}) => autoGuidePullRequests(root, FIGURE, options);
export const autoSearchPullRequests = (root, options = {}) => autoGuidePullRequests(root, SEARCH, options);
export const autoIllustrationPullRequests = (root, options = {}) => autoGuidePullRequests(root, ILLUSTRATION, options);

function autoGuidePullRequests(root, kind, { gh = ghCli, now = new Date(), policy = {}, push = pushFilesToBranch } = {}) {
  const written = [];
  const events = [];
  const requests = kind.requests(root).filter((r) => ['queued', 'open'].includes(r.status));
  if (!requests.length || !gh(root, ['auth', 'status']).ok) return { written, events };
  const save = ({ path, ...rest }, update) => {
    writeJsonAtomic(join(root, path), { ...rest, ...update });
    written.push(path);
  };
  for (const request of requests) {
    const branch = request.branch ?? kind.branchFor(request.slug);
    if (request.status === 'queued') {
      try {
        const files = kind.files(root, request, { date: now.toISOString().slice(0, 10) });
        const sha = push(root, files, branch, kind.commit(request));
        const veto = policy.autoMerge
          ? `It merges itself ${policy.vetoHours ?? 24} hours after it opens if the checks pass. To stop that, add the **${HOLD_LABEL}** label, or close it (a closed request is not retried).`
          : `Merging this adds the ${kind.noun} on the live site. Close it to leave the guide as it is.`;
        const body = [...kind.describe(request), '', veto].join('\n');
        const created = gh(root, ['pr', 'create', '--head', branch, '--base', 'main', '--title', kind.title(request), '--body', body]);
        const prUrl = created.ok ? created.out.split('\n').at(-1) : null;
        save(request, { status: 'open', branch, sha, prUrl, prOpenedAt: now.toISOString() });
        events.push(created.ok ? `opened ${kind.noun} PR for ${request.slug}` : `pushed ${branch}; PR not opened yet: ${created.err.slice(0, 120)}`);
      } catch (error) {
        save(request, { status: 'failed', error: error.message.slice(0, 500), at: now.toISOString() });
        events.push(`${kind.noun} for ${request.slug} failed: ${error.message.slice(0, 120)}`);
      }
      continue;
    }
    const view = gh(root, ['pr', 'view', branch, '--json', 'number,url,state,labels,statusCheckRollup,createdAt,mergedAt,mergeable']);
    if (!view.ok) {
      // The branch is pushed but no PR exists (the first create failed): try again.
      const created = gh(root, ['pr', 'create', '--head', branch, '--base', 'main', '--title', kind.title(request), '--body', kind.short(request)]);
      if (created.ok) {
        save(request, { prUrl: created.out.split('\n').at(-1), prOpenedAt: now.toISOString() });
        events.push(`opened ${kind.noun} PR for ${request.slug}`);
      }
      continue;
    }
    const pr = JSON.parse(view.out);
    if (pr.state === 'MERGED' || pr.state === 'CLOSED') {
      const merged = pr.state === 'MERGED';
      save(request, { status: merged ? 'merged' : 'closed', prUrl: pr.url, ...(merged ? { [kind.addedAt]: (pr.mergedAt ?? now.toISOString()).slice(0, 10) } : {}) });
      events.push(`${kind.noun} for ${request.slug}: PR ${pr.state.toLowerCase()}`);
      continue;
    }
    const held = pr.labels?.some((l) => l.name === HOLD_LABEL);
    if (!held && pr.mergeable === 'CONFLICTING') {
      const lastRebuild = Date.parse(request.branchRebuiltAt ?? '') || 0;
      if (now.getTime() - lastRebuild < REFRESH_HOURS * 3_600_000) continue;
      try {
        const files = kind.files(root, request, { date: now.toISOString().slice(0, 10) });
        const sha = push(root, files, branch, kind.commit(request));
        save(request, { prUrl: pr.url, sha, branchRebuiltAt: now.toISOString(), rebuildError: null });
        events.push(`rebuilt ${kind.noun} branch ${request.slug} on main: it conflicted with main`);
      } catch (error) {
        save(request, { prUrl: pr.url, branchRebuiltAt: now.toISOString(), rebuildError: error.message.slice(0, 500) });
        events.push(`could not rebuild conflicting ${kind.noun} branch ${request.slug}: ${error.message.slice(0, 120)}`);
      }
      continue;
    }
    const age = now.getTime() - Date.parse(pr.createdAt ?? request.prOpenedAt ?? now.toISOString());
    if (policy.autoMerge && !held && age >= (policy.vetoHours ?? 24) * 3_600_000 && checksGreen(pr.statusCheckRollup)) {
      const merged = gh(root, ['pr', 'merge', String(pr.number), '--squash', '--delete-branch']);
      if (merged.ok) {
        save(request, { status: 'merged', prUrl: pr.url, mergedAt: now.toISOString(), [kind.addedAt]: now.toISOString().slice(0, 10), mergedBy: 'scheduler (veto window passed)' });
        events.push(`merged ${kind.noun} for ${request.slug} after the veto window`);
        continue;
      }
      events.push(`merge failed for ${kind.noun} ${request.slug}: ${merged.err.slice(0, 120)}`);
    }
    const lastRefresh = Date.parse(request.branchRefreshedAt ?? '') || 0;
    if (!held && checksRed(pr.statusCheckRollup) && now.getTime() - lastRefresh >= REFRESH_HOURS * 3_600_000) {
      const refreshed = gh(root, ['api', '-X', 'PUT', `repos/{owner}/{repo}/pulls/${pr.number}/update-branch`]);
      save(request, { prUrl: pr.url, branchRefreshedAt: now.toISOString() });
      events.push(refreshed.ok ? `updated ${kind.noun} branch ${request.slug} from main to re-run its red checks` : `could not update ${kind.noun} branch ${request.slug}`);
      continue;
    }
    if (request.prUrl !== pr.url || Boolean(request.held) !== Boolean(held)) save(request, { prUrl: pr.url, held: Boolean(held) });
  }
  return { written, events };
}
