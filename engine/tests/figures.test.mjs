import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { categoryIds, loadNiche, repoRoot } from '../state/niche.mjs';
import { loadCardsSync } from '../state/knowledge.mjs';
import { figureMarkers, figureProblems, figureRecordProblems, figureRoot, figureSvgProblems, handMadeFigures } from '../state/figures.mjs';
import { runChecks } from '../feedback/checks.mjs';

const niche = loadNiche('coffee', repoRoot);
const style = niche.figures;
const { cards } = loadCardsSync(join(repoRoot, 'knowledge'), categoryIds(niche));
const figure = JSON.parse(readFileSync(join(repoRoot, 'engine/agents/diagrammer/fixtures/valid.json'), 'utf8')).artifact.figure;
const citable = new Set(figure.key.flatMap((line) => line.claimIds));
const context = { style, cards, markets: niche.markets, citable };
const badge = (n, x = 30) => `<circle cx="${x}" cy="30" r="16" fill="#111" stroke="none"/><text x="${x}" y="37" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="20" font-weight="700" fill="#fff" stroke="none">${n}</text>`;
const svg = (inner, height = 300) => `${figureRoot(style, height)}\n<rect x="60" y="60" width="200" height="150"/><path d="M60 100h200"/><path d="M100 140v10" stroke="#d92b22"/>${inner}\n</svg>`;

test('the hand-made figures and the fixture pass the checker the diagrammer is held to', () => {
  assert.equal(Object.keys(handMadeFigures(repoRoot, style)).length, 5);
  assert.deepEqual(figureRecordProblems(repoRoot, style, { cards, markets: niche.markets }), []);
  assert.deepEqual(figureProblems(figure, context), []);
});

test('the drawing holds exactly the numbers 1..n in order, and no words', () => {
  assert.deepEqual(figureSvgProblems(svg(badge(1) + badge(2, 80)), style, { numbers: 2 }), []);
  const cases = [
    [svg(badge(2) + badge(1, 80)), /exactly the numbers 1, 2 in order/],
    [svg(badge(1)), /exactly the numbers 1, 2/],
    [svg(badge(1) + badge('Tank', 80)), /exactly the numbers 1, 2/],
    [svg(`${badge(1) + badge(2, 80)}<image href="x.png"/>`), /<image> is not allowed/],
    [svg(`${badge(1) + badge(2, 80)}<path d="M1 1h4" stroke="#00f"/>`), /stroke="#00f"/],
    [svg(`${badge(1) + badge(2, 80)}<path d="M1 1h4" style="fill:red"/>`), /style="…" is not allowed/],
    [svg(`${badge(1) + badge(2, 80)}stray words`), /outside elements/],
    [svg(badge(1) + badge(2, 80), 900), /height must be 200 to 520/],
    [svg(badge(1) + badge(2, 80)).replace('<path d="M100 140v10" stroke="#d92b22"/>', ''), /no accent/],
    [svg(`${badge(1) + badge(2, 80)}<g>`), /unclosed elements|does not close/],
  ];
  for (const [source, expected] of cases) assert.match(figureSvgProblems(source, style, { numbers: 2 }).join('\n'), expected, source);
});

test('every key line rests on a supported claim the guide cites; words stay honest and market-neutral', () => {
  const withKey = (key) => ({ ...figure, key });
  const [first, ...rest] = figure.key;
  assert.match(figureProblems(withKey([{ ...first, claimIds: [] }, ...rest]), context).join(), /key 1: cite at least one claim/);
  assert.match(figureProblems(withKey([{ ...first, claimIds: ['bambino-plus/us-cleaning-alert'] }, ...rest]), context).join(), /not one the guide's research or brief cites/);
  assert.match(figureProblems(withKey([{ ...first, claimIds: ['gaggia-classic-e24/nope'] }, ...rest]), { ...context, citable: null }).join(), /missing, not supported/);
  assert.match(figureProblems(withKey([{ ...first, text: '**Steam wand.** We tested this outlet first.' }, ...rest]), context).join(), /must not claim testing/);
  assert.match(figureProblems({ ...figure, caption: 'Check both outlets on your Sage before you buy anything.' }, context).join(), /"Sage" names one market/);
  assert.match(figureProblems(figure, { ...context, taken: new Set([figure.id]) }).join(), /already used/);
  assert.match(figureProblems(withKey([first]), context).join(), /2 to 6 lines/);
});

test('a draft may only use a figure that exists, on a line of its own', () => {
  const draft = JSON.parse(readFileSync(join(repoRoot, 'engine/agents/writer/fixtures/valid.json'), 'utf8')).artifact;
  const run = (body, figures = new Set(['wand-flows-group-dry'])) => runChecks('writer', [{ itemId: 'x', artifact: { ...draft, body } }], { today: '2026-12-23', cards, markets: niche.markets, figures }).blocking.join('\n');
  const [head, ...tail] = draft.body.split('\n\n');
  assert.doesNotMatch(run([head, '{{figure wand-flows-group-dry}}', ...tail].join('\n\n')), /figure/);
  assert.match(run([head, '{{figure made-up-figure}}', ...tail].join('\n\n')), /uses figure made-up-figure, which doesn't exist/);
  assert.match(run([`${head} {{figure wand-flows-group-dry}}`, ...tail].join('\n\n')), /on a line of its own/);
  assert.deepEqual(figureMarkers('a\n{{figure one}}\nb\n{{ figure two }}\n'), ['one', 'two']);
});
