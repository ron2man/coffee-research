// Guide illustrations: original line drawings, one per guide. Two sources, one library:
//   site/illustrations.json + public/assets/illustrations/<id>.svg   hand-made (design work, human merge)
//   content/illustrations/<id>.svg + <id>.json                        drawn by the illustrator agent for one guide
// Both are served at /assets/illustrations/<id>.svg (the agent's through src/pages/assets/illustrations/).
// They are labelled as illustrations wherever they appear, so a drawing never passes for a photo
// of something we did. A guide's drawing is, in order: its frontmatter `image` ({ "illustration":
// id, "caption"?: text }), the first drawing whose `match` fits the guide's setup-finder tags, then
// its category's drawing. Guides that are none of these get no image. No drawing may appear on more
// than `maxGuidesPerDrawing` published guides (checked by site/tests/illustrations.test.mjs, so a
// publishing PR that breaks it stays red).
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const ILLUSTRATION_SIZE = { width: 240, height: 180 };
export const AGENT_DIR = 'content/illustrations';
export const DEFAULT_MAX_GUIDES_PER_DRAWING = 2;

/** The library: hand-made drawings, then the illustrator's (source: "agent"). Null without illustrations.json. */
export function loadIllustrations(siteDir, root = resolve(siteDir, '..')) {
  const file = join(siteDir, 'illustrations.json');
  if (!existsSync(file)) return null;
  const library = JSON.parse(readFileSync(file, 'utf8'));
  const dir = join(root, AGENT_DIR);
  if (existsSync(dir)) {
    for (const name of readdirSync(dir).filter((n) => n.endsWith('.json')).sort()) {
      const meta = JSON.parse(readFileSync(join(dir, name), 'utf8'));
      const id = name.slice(0, -5);
      if (!library.illustrations[id]) library.illustrations[id] = { alt: meta.alt, caption: meta.caption, source: 'agent' };
    }
  }
  library.root = root;
  return library;
}

export const illustrationPath = (id) => `/assets/illustrations/${id}.svg`;

/** Absolute path of a drawing's SVG file, whichever source it comes from. */
export function illustrationFile(id, { siteDir, root = resolve(siteDir, '..') }) {
  const handMade = join(siteDir, 'public', illustrationPath(id));
  return existsSync(handMade) ? handMade : join(root, AGENT_DIR, `${id}.svg`);
}

/** { id, alt, caption } for a guide, or null. `tags` are the guide's setup-finder tags. */
export function guideIllustration(post, tags, library) {
  if (!library) return null;
  const all = library.illustrations ?? {};
  const pick = (id, caption) => (all[id] ? { id, alt: all[id].alt, caption: caption ?? all[id].caption, source: all[id].source ?? 'site' } : null);
  if (post.image?.illustration) return pick(post.image.illustration, post.image.caption);
  const matched = Object.keys(all).find((id) => {
    const match = Object.entries(all[id].match ?? {});
    return match.length && match.every(([key, values]) => (tags?.[key] ?? []).some((v) => values.includes(v)));
  });
  if (matched) return pick(matched);
  const byCategory = library.categories?.[post.category];
  return byCategory ? pick(byCategory) : null;
}

/** Problems with the library, its files, and the guides' `image` fields. Empty when all is well. */
export function illustrationProblems(library, posts = [], { siteDir } = {}) {
  if (!library) return [];
  const problems = [];
  const all = library.illustrations ?? {};
  for (const [id, entry] of Object.entries(all)) {
    if (!ID.test(id)) problems.push(`illustration "${id}": id must be lower-case words joined by "-"`);
    if (!entry.alt) problems.push(`illustration "${id}": no alt text`);
    if (!entry.caption) problems.push(`illustration "${id}": no caption`);
    if (siteDir && !existsSync(illustrationFile(id, { siteDir, root: library.root }))) problems.push(`illustration "${id}": ${illustrationPath(id)} is missing`);
  }
  for (const [category, id] of Object.entries(library.categories ?? {})) {
    if (!all[id]) problems.push(`illustrations: category "${category}" uses "${id}", which is not in the list`);
  }
  for (const post of posts) {
    if (post.image === undefined) continue;
    if (!post.image || typeof post.image !== 'object' || !all[post.image.illustration]) problems.push(`${post.slug}: image must be {"illustration": <id>} with an id from site/illustrations.json or content/illustrations`);
  }
  return problems;
}

/** Drawing id → slugs of the guides that show it. Posts need `illustration` set (site-data does it). */
export function drawingUse(posts) {
  const use = new Map();
  for (const post of posts) {
    const id = post.illustration?.id;
    if (id) use.set(id, [...(use.get(id) ?? []), post.slug]);
  }
  return use;
}

/** Drawings shown on more guides than the library allows. Empty when every guide looks different enough. */
export function reuseProblems(posts, library) {
  const max = library?.maxGuidesPerDrawing ?? DEFAULT_MAX_GUIDES_PER_DRAWING;
  return [...drawingUse(posts)].filter(([, slugs]) => slugs.length > max)
    .map(([id, slugs]) => `drawing "${id}" is on ${slugs.length} guides (max ${max}): ${slugs.join(', ')}. Give some of them their own drawing: frontmatter image {"illustration": <id>} with a drawing from site/illustrations.json or content/illustrations.`);
}
