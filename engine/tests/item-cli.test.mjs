import test from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { act } from '../state/item-cli.mjs';
import { newItem, transition } from '../state/machine.mjs';
import { repoRoot } from '../state/niche.mjs';
import { loadItems, readRuns, saveItem } from '../state/store.mjs';

function sandbox(t) {
  const root = mkdtempSync(join(tmpdir(), 'engine-item-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  cpSync(join(repoRoot, 'niches'), join(root, 'niches'), { recursive: true });
  return root;
}
const by = 'test';
const get = (root) => loadItems(root).items[0];

test('resume returns a blocked item to where it stopped, with a logged reason', (t) => {
  const root = sandbox(t);
  let item = transition(newItem({ id: 'x', niche: 'coffee', by }), 'idea_approved', { by });
  saveItem(root, transition({ ...item, attempts: 2 }, 'blocked', { by: 'scheduler', reason: 'research failed 2 times' }));
  assert.throws(() => act(root, 'resume', 'x', {}), /--reason is required/);
  item = act(root, 'resume', 'x', { reason: 'Fixed the source list', by: 'ron' });
  assert.equal(item.status, 'idea_approved');
  assert.equal(item.attempts, 0);
  assert.equal(item.history.at(-1).by, 'human:ron');
  assert.equal(readRuns(root).at(-1).outcome, 'resume');
});

test('reject, park and reopen follow the status machine', (t) => {
  const root = sandbox(t);
  saveItem(root, { ...newItem({ id: 'x', niche: 'coffee', by: 'idea' }), artifacts: { idea: 'data/ideas/x.json' } });
  assert.throws(() => act(root, 'resume', 'x', { reason: 'r' }), /only blocked or needs_human/);
  assert.throws(() => act(root, 'reopen', 'x', { reason: 'r' }), /only rejected/);
  assert.equal(act(root, 'park', 'x', { reason: 'Unsure about demand' }).status, 'needs_human');
  assert.equal(act(root, 'reject', 'x', { reason: 'Duplicate' }).status, 'rejected');
  const reopened = act(root, 'reopen', 'x', { reason: 'New forum threads' });
  assert.equal(reopened.status, 'idea');
  assert.deepEqual(get(root).artifacts, { idea: 'data/ideas/x.json' });
  assert.throws(() => act(root, 'reject', 'missing', { reason: 'r' }), /No item missing/);
});

test('revise sends a passed draft back to the writer with the note', async (t) => {
  const root = sandbox(t);
  let item = newItem({ id: 'x', niche: 'coffee', by });
  for (const to of ['idea_approved', 'researched', 'briefed', 'drafted', 'passed']) item = transition(item, to, { by });
  saveItem(root, item);
  const { tick } = await import('../scheduler/tick.mjs');
  const { loadAgents } = await import('../agents/registry.mjs');
  const { fakeRunner } = await import('../runner/index.mjs');
  assert.throws(() => act(root, 'reopen', 'x', { reason: 'r' }), /only rejected/);
  const revised = act(root, 'revise', 'x', { reason: 'End with: if nothing works, buy a grinder, not a new machine', by: 'ron' });
  assert.equal(revised.status, 'briefed');
  let seen;
  await tick({ root, agents: loadAgents().filter((a) => a.name === 'writer'), runner: fakeRunner({ writer: (input) => { seen = input; throw new Error('stop'); } }) });
  assert.match(seen.humanNotes[0].note, /buy a grinder, not a new machine/);
});

test('revise also sends a draft stopped at the judge revision limit back to the writer', (t) => {
  const root = sandbox(t);
  let item = newItem({ id: 'x', niche: 'coffee', by });
  for (const to of ['idea_approved', 'researched', 'briefed', 'drafted']) item = transition(item, to, { by });
  saveItem(root, transition({ ...item, revisions: 1 }, 'needs_human', { by: 'post-judge', reason: 'revise limit (1) reached' }));
  const revised = act(root, 'revise', 'x', { reason: 'Drop the tool embed; the prose covers every step', by: 'ron' });
  assert.equal(revised.status, 'briefed');
  assert.equal(revised.resumeStatus, undefined);
  assert.equal(revised.revisions, 1);
  // Other stopped items still can't be revised.
  const early = transition(newItem({ id: 'y', niche: 'coffee', by }), 'idea_approved', { by });
  saveItem(root, transition(early, 'needs_human', { by: 'research', reason: 'needs a shared card' }));
  assert.throws(() => act(root, 'revise', 'y', { reason: 'r' }), /only passed drafts or drafts stopped/);
});
