// Numbered diagrams inside guides ({{figure <id>}}). Two sources, one library:
//   site/figures.json + public/assets/figures/<id>.svg   hand-made (design work, human merge)
//   content/figures/<id>.svg + <id>.json                 drawn by the diagrammer agent for one guide
// Both are served at /assets/figures/<id>.svg (the agent's through src/pages/assets/figures/). The
// numbers are in the drawing; what they mean is text on the page, so it can be read aloud,
// selected and found. They are labelled as illustrations. An agent figure reaches readers only
// through the publishing PR of the guide that uses it.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

export const figurePath = (id) => `/assets/figures/${id}.svg`;
export const AGENT_DIR = 'content/figures';

const size = (svg) => {
  const [, width, height] = svg.match(/^<svg [^>]*viewBox="0 0 (\d+) (\d+)"/) ?? [];
  return { width: Number(width), height: Number(height) };
};

/** { id: { alt, key: [text], caption, width, height, file, source } }: hand-made, then the diagrammer's. */
export function loadFigures(siteDir, root = resolve(siteDir, '..')) {
  const out = {};
  const file = join(siteDir, 'figures.json');
  if (existsSync(file)) {
    const { figures = {} } = JSON.parse(readFileSync(file, 'utf8'));
    for (const [id, figure] of Object.entries(figures)) {
      const path = join(siteDir, 'public', figurePath(id));
      out[id] = { ...figure, ...size(readFileSync(path, 'utf8')), file: path, source: 'site' };
    }
  }
  const dir = join(root, AGENT_DIR);
  if (existsSync(dir)) {
    for (const name of readdirSync(dir).filter((n) => n.endsWith('.json')).sort()) {
      const id = name.slice(0, -5);
      const path = join(dir, `${id}.svg`);
      if (out[id] || !existsSync(path)) continue;
      const meta = JSON.parse(readFileSync(join(dir, name), 'utf8'));
      out[id] = {
        alt: meta.alt, caption: meta.caption, key: (meta.key ?? []).map((line) => (typeof line === 'string' ? line : line.text)),
        ...size(readFileSync(path, 'utf8')), file: path, source: 'agent',
      };
    }
  }
  return out;
}

/** Diagram ids a post asks for. */
export const figureIds = (body) => [...(body ?? '').matchAll(/^\{\{\s*figure\s+([a-z0-9-]+)\s*\}\}\s*$/gm)].map((m) => m[1]);
