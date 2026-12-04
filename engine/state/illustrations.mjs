// Guide drawings made by the illustrator agent: content/illustrations/<id>.svg plus <id>.json (alt,
// caption, the item it was drawn for). Internal files, committed to main by the tick; a drawing
// reaches readers only through the frontmatter `image` of a post in its publishing PR. The house
// style (size, colours, the exact <svg> root) comes from niche.json `illustrations`.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { readJson } from './store.mjs';

export const ILLUSTRATIONS_DIR = 'content/illustrations';
export const ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const ELEMENTS = new Set(['svg', 'g', 'path', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon']);
const PAINT = new Set(['fill', 'stroke']);
const ATTRIBUTES = new Set([
  'fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'stroke-dasharray', 'transform',
  'd', 'x', 'y', 'width', 'height', 'rx', 'ry', 'cx', 'cy', 'r', 'x1', 'y1', 'x2', 'y2', 'points',
]);
const TRANSFORM = /^\s*(?:(?:translate|scale|rotate)\(\s*-?[\d.]+(?:[\s,]+-?[\d.]+){0,2}\s*\)\s*)+$/;

/** The exact opening tag every drawing starts with. */
export function svgRoot(style) {
  const { width, height, stroke, strokeWidth = 4 } = style;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" fill="none" stroke="${stroke}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round">`;
}

/** Problems with one drawing's SVG source (empty = fine). Strict on purpose: shapes and two colours only. */
export function svgProblems(svg, style) {
  const problems = [];
  if (typeof svg !== 'string' || !svg.trim()) return ['the drawing is empty'];
  const source = svg.trim();
  const maxBytes = style.maxBytes ?? 4000;
  if (Buffer.byteLength(source) > maxBytes) problems.push(`the SVG is ${Buffer.byteLength(source)} bytes (max ${maxBytes}); use fewer, simpler shapes`);
  if (!source.startsWith(svgRoot(style))) problems.push(`the SVG must start with exactly ${svgRoot(style)}`);
  if (!source.endsWith('</svg>')) problems.push('the SVG must end with </svg>');
  const allowed = new Set(['none', style.stroke, style.accent]);
  const tag = /<(\/?)([A-Za-z][\w:-]*)([^<>]*?)(\/?)>/g;
  let rest = source;
  let accents = 0;
  let shapes = 0;
  let roots = 0;
  const stack = [];
  for (const match of source.matchAll(tag)) {
    const [whole, closing, name, attrs, selfClosing] = match;
    rest = rest.replace(whole, '');
    if (!ELEMENTS.has(name)) {
      problems.push(`<${name}> is not allowed (only ${[...ELEMENTS].join(', ')}: no text, images, links, styles or scripts)`);
      continue;
    }
    if (closing) {
      if (stack.pop() !== name) problems.push(`</${name}> does not close the open element`);
      continue;
    }
    if (name === 'svg') roots += 1;
    else shapes += 1;
    if (!selfClosing) stack.push(name);
    if (name === 'svg') continue; // the root is checked as a whole above
    const attrPattern = /\s*([A-Za-z][\w:-]*)="([^"]*)"/g;
    const leftover = attrs.replace(attrPattern, '').trim();
    if (leftover) problems.push(`<${name}> has an attribute that isn't name="value": ${leftover.slice(0, 40)}`);
    let red = false;
    for (const [, key, value] of attrs.matchAll(attrPattern)) {
      if (!ATTRIBUTES.has(key)) problems.push(`<${name}> ${key}="…" is not allowed`);
      else if (PAINT.has(key) && !allowed.has(value)) problems.push(`<${name}> ${key}="${value}": use only ${[...allowed].join(', ')}`);
      else if (key === 'transform' && !TRANSFORM.test(value)) problems.push(`<${name}> transform="${value}": use translate, scale or rotate only`);
      else if (key === 'stroke-width' && !(Number(value) > 0 && Number(value) <= 24)) problems.push(`<${name}> stroke-width="${value}" is out of range`);
      if (PAINT.has(key) && value === style.accent) red = true;
    }
    if (red) accents += 1;
  }
  if (rest.trim()) problems.push(`the SVG has text or markup outside elements: ${rest.trim().slice(0, 40)}`);
  if (roots !== 1) problems.push('the SVG must have exactly one <svg> element');
  if (stack.length) problems.push(`unclosed elements: ${stack.join(', ')}`);
  if (shapes < 3) problems.push('the drawing has fewer than 3 shapes');
  if (shapes > (style.maxShapes ?? 40)) problems.push(`the drawing has ${shapes} shapes (max ${style.maxShapes ?? 40})`);
  if (accents === 0) problems.push(`the drawing has no accent (${style.accent}) on the one detail that matters`);
  if (accents > (style.maxAccents ?? 3)) problems.push(`${accents} elements use the accent colour (max ${style.maxAccents ?? 3}): keep it to the one detail that matters`);
  return problems;
}

/** Ids already used by a drawing: the site's hand-made library (style.libraryDir) and the illustrator's. */
export function takenIllustrationIds(root, style = {}) {
  const ids = new Set();
  for (const dir of [style.libraryDir, ILLUSTRATIONS_DIR].filter(Boolean)) {
    const path = join(root, dir);
    if (!existsSync(path)) continue;
    for (const name of readdirSync(path)) if (name.endsWith('.svg')) ids.add(name.slice(0, -4));
  }
  return ids;
}

/** Up to `max` existing drawings (id, alt, svg) for the agent to match the style. Illustrator's own first, newest last. */
export function exampleIllustrations(root, style = {}, max = 4) {
  const out = [];
  const fromDir = (dir, meta) => {
    const path = join(root, dir);
    if (!existsSync(path)) return;
    for (const name of readdirSync(path).filter((n) => n.endsWith('.svg')).sort()) {
      const id = name.slice(0, -4);
      out.push({ id, alt: meta(id)?.alt ?? null, svg: readFileSync(join(path, name), 'utf8').trim() });
    }
  };
  fromDir(ILLUSTRATIONS_DIR, (id) => (existsSync(join(root, ILLUSTRATIONS_DIR, `${id}.json`)) ? readJson(join(root, ILLUSTRATIONS_DIR, `${id}.json`)) : null));
  if (style.libraryDir) fromDir(style.libraryDir, () => null);
  return out.slice(-max);
}

/** Problems with a drawing the illustrator returned (id, alt, caption, svg). */
export function drawingProblems(drawing, { style, taken = new Set() }) {
  const problems = [];
  if (!ID_PATTERN.test(drawing.id ?? '') || drawing.id.length > 48) problems.push(`id "${drawing.id}" must be lower-case words joined by "-" (max 48 characters)`);
  else if (taken.has(drawing.id)) problems.push(`id "${drawing.id}" is already used by another drawing; pick a new one`);
  if (!drawing.alt || drawing.alt.length < 20 || drawing.alt.length > 200) problems.push('alt must be 20 to 200 characters and say what the drawing shows');
  if (!drawing.caption || drawing.caption.length < 10 || drawing.caption.length > 120) problems.push('caption must be 10 to 120 characters');
  if (/\b(we|I)\s+(tested|measured|tried)\b|hands-on/i.test(`${drawing.alt} ${drawing.caption}`)) problems.push('alt and caption must not claim testing');
  problems.push(...svgProblems(drawing.svg, style));
  return problems;
}

/** Every drawing in content/illustrations: an SVG in the house style with its <id>.json (alt, caption). */
export function illustrationRecordProblems(root, style) {
  const dir = join(root, ILLUSTRATIONS_DIR);
  if (!existsSync(dir)) return [];
  const problems = [];
  const names = readdirSync(dir);
  for (const name of names.filter((n) => n.endsWith('.svg'))) {
    const id = name.slice(0, -4);
    const meta = names.includes(`${id}.json`) ? readJson(join(dir, `${id}.json`)) : null;
    if (!meta) { problems.push(`drawing ${id}: ${ILLUSTRATIONS_DIR}/${id}.json is missing`); continue; }
    const drawing = { id, alt: meta.alt, caption: meta.caption, svg: readFileSync(join(dir, name), 'utf8') };
    for (const problem of drawingProblems(drawing, { style })) problems.push(`drawing ${id}: ${problem}`);
    if (meta.id !== id) problems.push(`drawing ${id}: ${id}.json has id "${meta.id}"`);
  }
  for (const name of names.filter((n) => n.endsWith('.json'))) {
    if (!names.includes(name.replace(/\.json$/, '.svg'))) problems.push(`drawing ${name.slice(0, -5)}: ${ILLUSTRATIONS_DIR}/${name.replace(/\.json$/, '.svg')} is missing`);
  }
  return problems;
}
