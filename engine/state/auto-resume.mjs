// Blocked items get one automatic retry. An item the scheduler blocked (an agent failed it twice)
// goes back to where it stopped after a cooling-off period, so a passing problem (a usage limit, a
// timeout, a site that was down) doesn't wait for a human. The retry gets `previousFailures`. If it
// is blocked again right after an automatic retry, it stays blocked for the operator (docs/operator.md).
import { transition } from './machine.mjs';
import { saveItem } from './store.mjs';

export const AUTO_RESUME_BY = 'scheduler (auto-resume)';
export const AUTO_RESUME_HOURS = 24;

/** Whether `item` is due an automatic retry now. */
export function autoResumeDue(item, { now = new Date(), hours = AUTO_RESUME_HOURS } = {}) {
  if (item.status !== 'blocked' || !item.resumeStatus) return false;
  const history = item.history ?? [];
  const blockedAt = history.length - 1 - [...history].reverse().findIndex((h) => h.to === 'blocked');
  const block = history[blockedAt];
  if (!block || block.by !== 'scheduler') return false;
  if (now.getTime() - Date.parse(block.at) < hours * 3_600_000) return false;
  // Blocked again right after an automatic retry: that one is for the operator.
  return history[blockedAt - 1]?.by !== AUTO_RESUME_BY;
}

/** Resume every due item. Returns the paths written and the ids resumed. */
export function autoResume(root, items, { now = new Date(), hours = AUTO_RESUME_HOURS } = {}) {
  const resumed = [];
  for (const item of items.filter((i) => autoResumeDue(i, { now, hours }))) {
    saveItem(root, transition(item, item.resumeStatus, { by: AUTO_RESUME_BY, reason: `automatic retry ${hours}h after: ${item.blockedReason ?? 'blocked'}`.slice(0, 600), at: now.toISOString() }));
    resumed.push(item.id);
  }
  return { written: resumed.map((id) => `data/items/${id}.json`), resumed };
}
