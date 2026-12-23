// Pull requests that add a figure to an already-published guide (engine/state/figure-retrofit.mjs).
// Each tick, from the machine that can push:
//  1. a queued request becomes branch figure/<slug>: the guide's file with the `{{figure <id>}}`
//     line added after its anchor and `updatedAt` set, plus the figure's files, and a PR
//     "Figure: <slug>";
//  2. an open PR merges itself like a publishing PR (niche.json publishing.autoMerge): after
//     vetoHours, with green checks, unless it has the "hold" label. A red PR gets its branch
//     brought up to date with main at most every REFRESH_HOURS;
//  3. merged or closed PRs are recorded. `figureAddedAt` (the merge date) is what traffic is
//     compared against. A closed request is never retried.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { writeJsonAtomic } from '../state/store.mjs';
import { pushFilesToBranch } from '../scheduler/git.mjs';
import { FIGURES_DIR } from '../state/figures.mjs';
import { insertFigure, PUBLISHED_DIR, readPublished, retrofitRequests } from '../state/figure-retrofit.mjs';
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

export function autoFigurePullRequests(root, { gh = ghCli, now = new Date(), policy = {}, push = pushFilesToBranch } = {}) {
  const written = [];
  const events = [];
  const requests = retrofitRequests(root).filter((r) => ['queued', 'open'].includes(r.status));
  if (!requests.length || !gh(root, ['auth', 'status']).ok) return { written, events };
  const save = ({ path, ...rest }, update) => {
    writeJsonAtomic(join(root, path), { ...rest, ...update });
    written.push(path);
  };
  for (const request of requests) {
    const branch = request.branch ?? branchFor(request.slug);
    if (request.status === 'queued') {
      try {
        const files = retrofitFiles(root, request, { date: now.toISOString().slice(0, 10) });
        const sha = push(root, files, branch, `Figure: ${request.slug}\n\nAdds figure ${request.figureId} to the published guide. The guide's text is unchanged.`);
        const veto = policy.autoMerge
          ? `It merges itself ${policy.vetoHours ?? 24} hours after it opens if the checks pass. To stop that, add the **${HOLD_LABEL}** label, or close it (a closed request is not retried).`
          : 'Merging this adds the figure on the live site. Close it to leave the guide as it is.';
        const body = [
          `Adds the numbered figure \`${request.figureId}\` to the published guide \`${request.slug}\`.`,
          '',
          `- Where: after "${request.anchor}". The guide's words are not changed; only the \`{{figure ${request.figureId}}}\` line is added and \`updatedAt\` is set.`,
          "- Every line of the figure's key cites claims from the guide's own claims file.",
          '',
          veto,
        ].join('\n');
        const created = gh(root, ['pr', 'create', '--head', branch, '--base', 'main', '--title', `Figure: ${request.slug}`, '--body', body]);
        const prUrl = created.ok ? created.out.split('\n').at(-1) : null;
        save(request, { status: 'open', branch, sha, prUrl, prOpenedAt: now.toISOString() });
        events.push(created.ok ? `opened figure PR for ${request.slug}` : `pushed ${branch}; PR not opened yet: ${created.err.slice(0, 120)}`);
      } catch (error) {
        save(request, { status: 'failed', error: error.message.slice(0, 500), at: now.toISOString() });
        events.push(`figure for ${request.slug} failed: ${error.message.slice(0, 120)}`);
      }
      continue;
    }
    const view = gh(root, ['pr', 'view', branch, '--json', 'number,url,state,labels,statusCheckRollup,createdAt,mergedAt']);
    if (!view.ok) {
      // The branch is pushed but no PR exists (the first create failed): try again.
      const created = gh(root, ['pr', 'create', '--head', branch, '--base', 'main', '--title', `Figure: ${request.slug}`, '--body', `Adds the numbered figure \`${request.figureId}\` to the published guide \`${request.slug}\`.`]);
      if (created.ok) {
        save(request, { prUrl: created.out.split('\n').at(-1), prOpenedAt: now.toISOString() });
        events.push(`opened figure PR for ${request.slug}`);
      }
      continue;
    }
    const pr = JSON.parse(view.out);
    if (pr.state === 'MERGED' || pr.state === 'CLOSED') {
      const merged = pr.state === 'MERGED';
      save(request, { status: merged ? 'merged' : 'closed', prUrl: pr.url, ...(merged ? { figureAddedAt: (pr.mergedAt ?? now.toISOString()).slice(0, 10) } : {}) });
      events.push(`figure for ${request.slug}: PR ${pr.state.toLowerCase()}`);
      continue;
    }
    const held = pr.labels?.some((l) => l.name === HOLD_LABEL);
    const age = now.getTime() - Date.parse(pr.createdAt ?? request.prOpenedAt ?? now.toISOString());
    if (policy.autoMerge && !held && age >= (policy.vetoHours ?? 24) * 3_600_000 && checksGreen(pr.statusCheckRollup)) {
      const merged = gh(root, ['pr', 'merge', String(pr.number), '--squash', '--delete-branch']);
      if (merged.ok) {
        save(request, { status: 'merged', prUrl: pr.url, mergedAt: now.toISOString(), figureAddedAt: now.toISOString().slice(0, 10), mergedBy: 'scheduler (veto window passed)' });
        events.push(`merged figure for ${request.slug} after the veto window`);
        continue;
      }
      events.push(`merge failed for figure ${request.slug}: ${merged.err.slice(0, 120)}`);
    }
    const lastRefresh = Date.parse(request.branchRefreshedAt ?? '') || 0;
    if (!held && checksRed(pr.statusCheckRollup) && now.getTime() - lastRefresh >= REFRESH_HOURS * 3_600_000) {
      const refreshed = gh(root, ['api', '-X', 'PUT', `repos/{owner}/{repo}/pulls/${pr.number}/update-branch`]);
      save(request, { prUrl: pr.url, branchRefreshedAt: now.toISOString() });
      events.push(refreshed.ok ? `updated figure branch ${request.slug} from main to re-run its red checks` : `could not update figure branch ${request.slug}`);
      continue;
    }
    if (request.prUrl !== pr.url || Boolean(request.held) !== Boolean(held)) save(request, { prUrl: pr.url, held: Boolean(held) });
  }
  return { written, events };
}
