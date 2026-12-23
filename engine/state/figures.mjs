// Numbered diagrams inside guides ({{figure <id>}} on its own line in a post). Two sources:
//   site/figures.json + site/public/assets/figures/<id>.svg   hand-made (design work, human merge)
//   content/figures/<id>.svg + <id>.json                       drawn by the diagrammer agent for one guide
// The numbers are in the drawing; what they mean is the `key`, real text on the page. Every key
// line of an agent figure cites the claim IDs it rests on, so a number never points at a part or
// step the guide's evidence doesn't have. The house style (width, height range, colours, limits)
// comes from niche.json `figures`. Agent figures reach readers only through a publishing PR.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { readJson } from './store.mjs';
import { claimStatus } from './knowledge.mjs';
import { marketWords } from './market-text.mjs';
import { testingClaims } from '../feedback/checks.mjs';

export const FIGURES_DIR = 'content/figures';
export const ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const SHAPES = new Set(['g', 'path', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon']);
const ELEMENTS = new Set(['svg', 'text', ...SHAPES]);
const PAINT = new Set(['fill', 'stroke']);
const SHAPE_ATTRIBUTES = new Set([
  'fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'stroke-dasharray', 'transform',
  'd', 'x', 'y', 'width', 'height', 'rx', 'ry', 'cx', 'cy', 'r', 'x1', 'y1', 'x2', 'y2', 'points',
]);
const TEXT_ATTRIBUTES = new Set(['x', 'y', 'text-anchor', 'font-family', 'font-size', 'font-weight', 'fill', 'stroke']);
const TRANSFORM = /^\s*(?:(?:translate|scale|rotate)\(\s*-?[\d.]+(?:[\s,]+-?[\d.]+){0,2}\s*\)\s*)+$/;

/** Figure ids a post body asks for ({{figure <id>}} on its own line). */
export const figureMarkers = (body) => [...(body ?? '').matchAll(/^\{\{\s*figure\s+([a-z0-9-]+)\s*\}\}\s*$/gm)].map((m) => m[1]);

/** The opening tag of a figure of the given height (the width is fixed by the style). */
export function figureRoot(style, height) {
  const { width, stroke, strokeWidth = 4 } = style;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" fill="none" stroke="${stroke}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round">`;
}

/** The style as agents get it: limits plus an example root tag. */
export const styleForInput = (style) => ({ ...style, root: figureRoot(style, 'H') });

/**
 * Problems with a figure's SVG (empty = fine). `numbers`: how many key lines it has; the drawing
 * must hold exactly the numbers 1..numbers as <text>, in that order, and no other text.
 */
export function figureSvgProblems(svg, style, { numbers } = {}) {
  const problems = [];
  if (typeof svg !== 'string' || !svg.trim()) return ['the figure is empty'];
  const source = svg.trim();
  const maxBytes = style.maxBytes ?? 3500;
  if (Buffer.byteLength(source) > maxBytes) problems.push(`the SVG is ${Buffer.byteLength(source)} bytes (max ${maxBytes}); use fewer, simpler shapes`);
  const rootMatch = /^<svg [^>]*>/.exec(source);
  const height = Number(/viewBox="0 0 \d+ (\d+)"/.exec(rootMatch?.[0] ?? '')?.[1]);
  const minHeight = style.minHeight ?? 200;
  const maxHeight = style.maxHeight ?? 520;
  if (!(height >= minHeight && height <= maxHeight)) problems.push(`the height must be ${minHeight} to ${maxHeight} (the width is fixed at ${style.width})`);
  else if (rootMatch[0] !== figureRoot(style, height)) problems.push(`the SVG must start with exactly ${figureRoot(style, height)}`);
  if (!source.endsWith('</svg>')) problems.push('the SVG must end with </svg>');
  const shapePaint = new Set(['none', style.stroke, style.accent, style.paper].filter(Boolean));
  const textPaint = new Set(['none', style.numberFill ?? '#fff', style.stroke, style.accent]);
  const tag = /<(\/?)([A-Za-z][\w:-]*)([^<>]*?)(\/?)>/g;
  let accents = 0;
  let shapes = 0;
  let roots = 0;
  const texts = [];
  const stack = [];
  for (const match of source.matchAll(tag)) {
    const [whole, closing, name, attrs, selfClosing] = match;
    if (!ELEMENTS.has(name)) {
      problems.push(`<${name}> is not allowed (only ${[...ELEMENTS].join(', ')}: no images, links, styles or scripts)`);
      continue;
    }
    if (closing) {
      if (stack.pop() !== name) problems.push(`</${name}> does not close the open element`);
      continue;
    }
    if (name === 'svg') { roots += 1; if (!selfClosing) stack.push(name); continue; }
    if (name === 'text') {
      if (selfClosing) { problems.push('<text/> must hold a number'); continue; }
      const end = source.indexOf('</text>', match.index);
      texts.push(end < 0 ? '' : source.slice(match.index + whole.length, end));
      stack.push(name);
    } else {
      shapes += 1;
      if (!selfClosing) stack.push(name);
    }
    const allowed = name === 'text' ? TEXT_ATTRIBUTES : SHAPE_ATTRIBUTES;
    const paint = name === 'text' ? textPaint : shapePaint;
    const attrPattern = /\s*([A-Za-z][\w:-]*)="([^"]*)"/g;
    const leftover = attrs.replace(attrPattern, '').trim();
    if (leftover) problems.push(`<${name}> has an attribute that isn't name="value": ${leftover.slice(0, 40)}`);
    let red = false;
    for (const [, key, value] of attrs.matchAll(attrPattern)) {
      if (!allowed.has(key)) problems.push(`<${name}> ${key}="…" is not allowed`);
      else if (PAINT.has(key) && !paint.has(value)) problems.push(`<${name}> ${key}="${value}": use only ${[...paint].join(', ')}`);
      else if (key === 'transform' && !TRANSFORM.test(value)) problems.push(`<${name}> transform="${value}": use translate, scale or rotate only`);
      else if (key === 'stroke-width' && !(Number(value) > 0 && Number(value) <= 24)) problems.push(`<${name}> stroke-width="${value}" is out of range`);
      else if (key === 'font-size' && !(Number(value) >= 12 && Number(value) <= 28)) problems.push(`<${name}> font-size="${value}" must be 12 to 28`);
      if (PAINT.has(key) && value === style.accent && name !== 'text') red = true;
    }
    if (red) accents += 1;
  }
  // Anything outside tags, other than the numbers inside <text>, is stray markup or words.
  const rest = source.replace(/(<text\b[^>]*>)[^<]*(<\/text>)/g, '$1$2').replace(tag, '');
  if (rest.trim()) problems.push(`the SVG has text or markup outside elements: ${rest.trim().slice(0, 40)}`);
  if (roots !== 1) problems.push('the SVG must have exactly one <svg> element');
  if (stack.length) problems.push(`unclosed elements: ${stack.join(', ')}`);
  if (shapes < 3) problems.push('the figure has fewer than 3 shapes');
  if (shapes > (style.maxShapes ?? 40)) problems.push(`the figure has ${shapes} shapes (max ${style.maxShapes ?? 40})`);
  if (accents === 0) problems.push(`the figure has no accent (${style.accent}) on what the reader checks`);
  if (accents > (style.maxAccents ?? 6)) problems.push(`${accents} elements use the accent colour (max ${style.maxAccents ?? 6})`);
  const want = Array.from({ length: numbers ?? texts.length }, (_, i) => String(i + 1));
  if (texts.join(',') !== want.join(',')) problems.push(`the drawing's <text> must be exactly the numbers ${want.join(', ')} in order, one per key line, and no words (found: ${texts.map((t) => JSON.stringify(t)).join(', ') || 'none'})`);
  return problems;
}

/**
 * Problems with a figure the diagrammer returned ({ id, alt, caption, key: [{ text, claimIds }], svg }).
 * `citable`: the claim IDs the guide's research and brief cite; `cards`, `markets` for the
 * evidence and market-word rules.
 */
export function figureProblems(figure, { style, taken = new Set(), citable = null, cards = new Map(), markets = [] }) {
  const problems = [];
  if (!ID_PATTERN.test(figure.id ?? '') || figure.id.length > 48) problems.push(`id "${figure.id}" must be lower-case words joined by "-" (max 48 characters)`);
  else if (taken.has(figure.id)) problems.push(`id "${figure.id}" is already used by another figure; pick a new one`);
  if (!figure.alt || figure.alt.length < 40 || figure.alt.length > 300) problems.push('alt must be 40 to 300 characters and say what the drawing shows');
  if (!figure.caption || figure.caption.length < 10 || figure.caption.length > 140) problems.push('caption must be 10 to 140 characters');
  const key = figure.key ?? [];
  const [minKey, maxKey] = [style.minKey ?? 2, style.maxKey ?? 6];
  if (key.length < minKey || key.length > maxKey) problems.push(`the key must have ${minKey} to ${maxKey} lines (it has ${key.length})`);
  const words = [figure.alt, figure.caption, ...key.map((k) => (typeof k === 'string' ? k : k.text))].join('\n');
  const testing = testingClaims(words);
  if (testing.length || /hands-on/i.test(words)) problems.push(`alt, caption and key must not claim testing ("${testing[0] ?? 'hands-on'}")`);
  for (const word of marketWords(words, { cards, markets })) problems.push(`"${word.word}" names one market (${word.kind}); every market reads this figure`);
  key.forEach((line, index) => {
    if (typeof line === 'string') return; // hand-made figures: text only
    const n = index + 1;
    if (!line.text || line.text.length < 10 || line.text.length > 160) problems.push(`key ${n}: text must be 10 to 160 characters`);
    if (!line.claimIds?.length) problems.push(`key ${n}: cite at least one claim ID the part or step comes from`);
    for (const ref of line.claimIds ?? []) {
      if (citable && !citable.has(ref)) problems.push(`key ${n}: claim ${ref} is not one the guide's research or brief cites`);
      else if (cards.size && claimStatus(cards, ref) !== 'supported') problems.push(`key ${n}: claim ${ref} is ${claimStatus(cards, ref)}, not supported`);
    }
  });
  problems.push(...figureSvgProblems(figure.svg, style, { numbers: key.length }));
  return problems;
}

/** The hand-made figures: { id: { alt, key, caption, svg } } from site/figures.json and its SVGs. */
export function handMadeFigures(root, style = {}) {
  const file = style.libraryFile && join(root, style.libraryFile);
  if (!file || !existsSync(file)) return {};
  const { figures = {} } = readJson(file);
  return Object.fromEntries(Object.entries(figures).map(([id, entry]) => {
    const path = join(root, style.libraryDir ?? '', `${id}.svg`);
    return [id, { ...entry, svg: existsSync(path) ? readFileSync(path, 'utf8').trim() : null }];
  }));
}

/** The diagrammer's figures: { id: { alt, caption, key: [{ text, claimIds }], itemId, svg } }. */
export function agentFigures(root) {
  const dir = join(root, FIGURES_DIR);
  if (!existsSync(dir)) return {};
  const out = {};
  for (const name of readdirSync(dir).filter((n) => n.endsWith('.json')).sort()) {
    const id = name.slice(0, -5);
    const svg = join(dir, `${id}.svg`);
    out[id] = { ...readJson(join(dir, name)), svg: existsSync(svg) ? readFileSync(svg, 'utf8').trim() : null };
  }
  return out;
}

/** Every figure id a post may use: hand-made and the diagrammer's. */
export function figureIds(root, style = {}) {
  return new Set([...Object.keys(handMadeFigures(root, style)), ...Object.keys(agentFigures(root))]);
}

/** Up to `max` figures (id, alt, key, caption, svg) for the agent to match: hand-made first. */
export function exampleFigures(root, style = {}, max = 5) {
  const all = { ...handMadeFigures(root, style), ...agentFigures(root) };
  return Object.entries(all).slice(0, max).map(([id, f]) => ({
    id, alt: f.alt, caption: f.caption, key: (f.key ?? []).map((k) => (typeof k === 'string' ? k : k.text)), svg: f.svg,
  }));
}

/** Every figure in content/figures and the hand-made library, held to the house style. */
export function figureRecordProblems(root, style, { cards = new Map(), markets = [] } = {}) {
  const problems = [];
  for (const [id, figure] of Object.entries(handMadeFigures(root, style))) {
    if (!figure.svg) { problems.push(`figure ${id}: ${style.libraryDir}/${id}.svg is missing`); continue; }
    for (const problem of figureProblems({ id, ...figure }, { style, cards, markets })) problems.push(`figure ${id} (hand-made): ${problem}`);
  }
  const dir = join(root, FIGURES_DIR);
  if (!existsSync(dir)) return problems;
  const names = readdirSync(dir);
  for (const [id, figure] of Object.entries(agentFigures(root))) {
    if (!figure.svg) { problems.push(`figure ${id}: ${FIGURES_DIR}/${id}.svg is missing`); continue; }
    if (figure.id !== id) problems.push(`figure ${id}: ${id}.json has id "${figure.id}"`);
    for (const problem of figureProblems({ ...figure, id }, { style, cards, markets })) problems.push(`figure ${id}: ${problem}`);
  }
  for (const name of names.filter((n) => n.endsWith('.svg'))) {
    if (!names.includes(name.replace(/\.svg$/, '.json'))) problems.push(`figure ${name.slice(0, -4)}: ${FIGURES_DIR}/${name.replace(/\.svg$/, '.json')} is missing`);
  }
  return problems;
}
