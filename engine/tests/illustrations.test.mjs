import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { repoRoot } from '../state/niche.mjs';
import { drawingProblems, svgProblems, svgRoot } from '../state/illustrations.mjs';

const style = { width: 240, height: 180, stroke: '#111', accent: '#d92b22', maxBytes: 4000, maxShapes: 40, maxAccents: 3 };
const drawing = JSON.parse(readFileSync(join(repoRoot, 'engine/agents/illustrator/fixtures/valid.json'), 'utf8')).artifact.drawing;
const svg = (inner) => `${svgRoot(style)}\n${inner}\n</svg>`;
const shapes = '<rect x="10" y="10" width="20" height="20"/><circle cx="50" cy="50" r="10"/>';

test('a plain line drawing in the house style passes', () => {
  assert.deepEqual(svgProblems(drawing.svg, style), []);
  assert.deepEqual(drawingProblems(drawing, { style }), []);
});

test('text, images, links, scripts, styles, other colours and a missing accent are rejected', () => {
  const cases = [
    [svg(`${shapes}<path d="M1 1h4" stroke="#d92b22"/><text x="1" y="1">Hi</text>`), /<text> is not allowed/],
    [svg(`${shapes}<path d="M1 1h4" stroke="#d92b22"/><image href="x.png"/>`), /<image> is not allowed/],
    [svg(`${shapes}<path d="M1 1h4" stroke="#d92b22" onclick="x()"/>`), /onclick/],
    [svg(`${shapes}<path d="M1 1h4" stroke="#d92b22" style="fill:red"/>`), /style="…" is not allowed/],
    [svg(`${shapes}<path d="M1 1h4" stroke="#00f"/>`), /stroke="#00f"/],
    [svg(`${shapes}<path d="M1 1h4"/>`), /no accent/],
    [svg(`${shapes}<path d="M1 1h4" stroke="#d92b22" transform="matrix(1 0 0 1 0 0)"/>`), /transform/],
    [svg(`${shapes}<path d="M1 1h4" stroke="#d92b22"/><!-- note -->`), /outside elements/],
    [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${shapes}<path d="M1 1" stroke="#d92b22"/></svg>`, /must start with exactly/],
    [svg(`${'<circle cx="5" cy="5" r="2" fill="#d92b22"/>'.repeat(4)}${shapes}`), /4 elements use the accent/],
    [svg('<g>'.concat(shapes, '<path d="M1 1h4" stroke="#d92b22"/>')), /does not close the open element/],
  ];
  for (const [source, expected] of cases) assert.match(svgProblems(source, style).join('\n'), expected, source);
});

test('ids must be new and words honest', () => {
  assert.match(drawingProblems({ ...drawing, id: 'Bad Id' }, { style }).join(), /lower-case/);
  assert.match(drawingProblems(drawing, { style, taken: new Set([drawing.id]) }).join(), /already used/);
  assert.match(drawingProblems({ ...drawing, caption: 'We tested this one at home.' }, { style }).join(), /testing/);
});
