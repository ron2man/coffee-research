// Pull requests from the operations agent (docs/operator.md) carry the "operator" label. Like a
// publishing PR, one merges itself after a veto window with green checks unless it has the "hold"
// label. A PR that touches a reader-facing path (git-policy.json publicPaths: the site, published
// posts, offers) never merges itself: site code still needs a human merge (principle 7).
import { ghCli, HOLD_LABEL } from './autopr.mjs';
import { isPublic } from '../scheduler/git.mjs';

export const OPERATOR_LABEL = 'operator';
const green = (rollup = []) => rollup.length > 0 && rollup.every((c) => ['SUCCESS', 'NEUTRAL', 'SKIPPED'].includes(c.conclusion ?? c.state));

export function mergeOperatorPullRequests(root, { gh = ghCli, now = new Date(), vetoHours = 24 } = {}) {
  const events = [];
  if (!gh(root, ['auth', 'status']).ok) return { events };
  const list = gh(root, ['pr', 'list', '--state', 'open', '--label', OPERATOR_LABEL, '--json', 'number,title,labels,statusCheckRollup,createdAt,files']);
  if (!list.ok) return { events };
  for (const pr of JSON.parse(list.out || '[]')) {
    if (pr.labels?.some((l) => l.name === HOLD_LABEL)) continue;
    if ((pr.files ?? []).some((f) => isPublic(f.path))) continue;
    if (now.getTime() - Date.parse(pr.createdAt) < vetoHours * 3_600_000) continue;
    if (!green(pr.statusCheckRollup)) continue;
    const merged = gh(root, ['pr', 'merge', String(pr.number), '--squash', '--delete-branch']);
    events.push(merged.ok ? `merged operator PR #${pr.number} after the veto window` : `operator PR #${pr.number} merge failed: ${merged.err.slice(0, 120)}`);
  }
  return { events };
}
