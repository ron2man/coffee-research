// Numbered diagrams inside guides ({{figure <id>}}): site/figures.json plus an SVG per diagram in
// public/assets/figures/. The numbers are in the drawing; what they mean is text on the page, so
// it can be read aloud, selected and found. These are design work (human merge), like the
// hand-made drawings in illustrations.mjs, and are labelled as illustrations.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export const figurePath = (id) => `/assets/figures/${id}.svg`;

/** { id: { alt, key, caption, width, height } }. */
export function loadFigures(siteDir) {
  const file = join(siteDir, 'figures.json');
  if (!existsSync(file)) return {};
  const { figures = {} } = JSON.parse(readFileSync(file, 'utf8'));
  return Object.fromEntries(Object.entries(figures).map(([id, figure]) => {
    const svg = readFileSync(join(siteDir, 'public', figurePath(id)), 'utf8');
    const [, width, height] = svg.match(/^<svg [^>]*viewBox="0 0 (\d+) (\d+)"/) ?? [];
    return [id, { ...figure, width: Number(width), height: Number(height) }];
  }));
}

/** Diagram ids a post asks for. */
export const figureIds = (body) => [...(body ?? '').matchAll(/^\{\{\s*figure\s+([a-z0-9-]+)\s*\}\}\s*$/gm)].map((m) => m[1]);
