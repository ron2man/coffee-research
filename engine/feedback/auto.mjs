// Prompt proposals apply themselves after a veto window, like publishing PRs (principle 7): a
// human can still stop one (`npm run prompt -- hold <id>` or `reject <id>`), but the learning loop
// no longer waits for one. An open proposal also stops the tuner for that agent, so a proposal
// nobody looks at freezes the agent's prompt.
//
// Safety: a proposal replaces whole files, so it applies only if every file is still the text the
// tuner saw (`baseSha256`, or for older proposals no commit to the file since the proposal), and
// only if the engine contract tests pass with the new text. Otherwise it is rejected with the
// reason; its feedback stays open, so the tuner proposes again from the current text.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { writeTextAtomic } from '../state/store.mjs';
import { listProposals } from './store.mjs';
import { applyProposal, rejectProposal } from './cli.mjs';
import { sha256 } from './loop.mjs';

export const DEFAULT_VETO_HOURS = 48;
const hourMs = 3_600_000;

const readIf = (root, path) => (existsSync(join(root, path)) ? readFileSync(join(root, path), 'utf8') : null);

function lastCommitAt(root, path) {
  const result = spawnSync('git', ['log', '-1', '--format=%cI', '--', path], { cwd: root, encoding: 'utf8' });
  if (result.status !== 0) return undefined;
  const at = result.stdout.trim();
  return at ? Date.parse(at) : null;
}

/** Why a proposal can't be applied as is, or null. */
export function staleReason(root, proposal) {
  for (const change of proposal.changes) {
    const current = readIf(root, change.path);
    if ('baseSha256' in change) {
      if (sha256(current) !== change.baseSha256) return `${change.path} changed after the proposal was written`;
    } else {
      const committed = lastCommitAt(root, change.path);
      if (committed === undefined) return `can't tell whether ${change.path} changed since the proposal (no git history)`;
      if (committed !== null && committed > Date.parse(proposal.at)) return `${change.path} was committed after the proposal was written`;
    }
  }
  return null;
}

function contractTests(root) {
  const result = spawnSync(process.execPath, ['--test', 'engine/tests/contracts.test.mjs'], { cwd: root, encoding: 'utf8', timeout: 120_000 });
  return { ok: result.status === 0, output: `${result.stdout ?? ''}${result.stderr ?? ''}`.slice(-1200) };
}

/**
 * Apply open proposals older than the veto window. Returns { written, events }.
 * `check` runs after applying (default: the engine contract tests).
 */
export function autoApplyProposals(root, { now = new Date(), hours = DEFAULT_VETO_HOURS, check = contractTests } = {}) {
  const written = [];
  const events = [];
  for (const proposal of listProposals(root)) {
    if (proposal.status !== 'open' || proposal.hold) continue;
    if (now.getTime() - Date.parse(proposal.at) < hours * hourMs) continue;
    const stale = staleReason(root, proposal);
    if (stale) {
      written.push(...rejectProposal(root, proposal.id, { reason: `Not applied automatically: ${stale}. Its feedback stays open, so the tuner proposes again from the current text.`, by: 'scheduler' }));
      events.push({ id: proposal.id, outcome: 'stale', reason: stale });
      continue;
    }
    // Try the new text first; only a version that passes the checks is applied for real.
    const before = Object.fromEntries(proposal.changes.map((change) => [change.path, readIf(root, change.path)]));
    for (const change of proposal.changes) writeTextAtomic(join(root, change.path), change.newText.endsWith('\n') ? change.newText : `${change.newText}\n`);
    const result = check(root);
    for (const [path, text] of Object.entries(before)) {
      if (text !== null) writeTextAtomic(join(root, path), text);
      else rmSync(join(root, path), { force: true });
    }
    if (!result.ok) {
      written.push(...rejectProposal(root, proposal.id, { reason: `Not applied automatically: the engine checks failed with it.\n${result.output}`, by: 'scheduler' }));
      events.push({ id: proposal.id, outcome: 'failed-checks' });
      continue;
    }
    const applied = applyProposal(root, proposal.id, { by: `scheduler (no veto in ${hours}h)` });
    written.push(...applied);
    events.push({ id: proposal.id, outcome: 'applied' });
  }
  return { written: [...new Set(written)], events };
}
