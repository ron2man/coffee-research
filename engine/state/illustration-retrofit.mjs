// Drawings for guides that went out without one of their own (published before the illustrator
// existed, so they show a shared drawing picked by setup tags or category). On an idle tick the
// illustrator draws one such guide its own drawing. The guide's words are not touched: a
// deterministic step sets its frontmatter `image` and `updatedAt`, and the change reaches readers
// only through its own pull request (engine/publish/figure-prs.mjs, `autoIllustrationPullRequests`).
// Requests live in data/illustration-retrofits/<slug>.json.
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { readJson } from './store.mjs';
import { splitPublished } from './figure-retrofit.mjs';

export const ILLUSTRATION_RETROFITS_DIR = 'data/illustration-retrofits';
/** At most this many drawing PRs wait for the veto window at once. */
export const MAX_OPEN_ILLUSTRATION_RETROFITS = 10;

/** Every request: [{ path, slug, itemId, illustrationId, status, ... }]. */
export function illustrationRetrofitRequests(root) {
  const dir = join(root, ILLUSTRATION_RETROFITS_DIR);
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((n) => n.endsWith('.json')).sort().map((n) => ({ path: `${ILLUSTRATION_RETROFITS_DIR}/${n}`, ...readJson(join(dir, n)) }));
}

/** Requests still on their way to readers (queued for a PR, or a PR open). */
export const pendingIllustrationRetrofits = (root) => illustrationRetrofitRequests(root).filter((r) => ['queued', 'open'].includes(r.status));

/** True when a published guide's frontmatter names its own drawing (`image`). */
export function hasOwnImage(markdown) {
  const parts = splitPublished(markdown ?? '');
  return Boolean(parts?.front.some((line) => line.startsWith('image:')));
}

/**
 * The published file with `image: {"illustration":"<id>"}` and `updatedAt` set to `date`. Nothing
 * else changes. Throws when the guide already has an image of its own.
 */
export function setIllustration(markdown, { illustrationId, date }) {
  const parts = splitPublished(markdown);
  if (!parts) throw new Error('not a published guide (no frontmatter)');
  if (hasOwnImage(markdown)) throw new Error('the guide already has its own image');
  const image = `image: ${JSON.stringify({ illustration: illustrationId })}`;
  let dated = false;
  const front = parts.front.map((line) => {
    if (!line.startsWith('updatedAt:')) return line;
    dated = true;
    return `updatedAt: ${JSON.stringify(date)}`;
  });
  if (!dated) front.push(`updatedAt: ${JSON.stringify(date)}`);
  // Next to the other display fields, before the claims file line when there is one.
  const at = front.findIndex((line) => line.startsWith('claimsFile:'));
  if (at >= 0) front.splice(at, 0, image);
  else front.push(image);
  return `---\n${front.join('\n')}\n---\n\n${parts.body}`;
}
