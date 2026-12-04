import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { drawingUse, guideIllustration, illustrationFile, illustrationProblems, loadIllustrations, reuseProblems } from '../lib/illustrations.mjs';
import { svgProblems } from '../../engine/state/illustrations.mjs';
import { loadNiche } from '../../engine/state/niche.mjs';
import { loadSiteData, siteDir } from '../lib/site-data.mjs';
import { illustrationPng } from '../lib/og.mjs';

const library = loadIllustrations(siteDir);
const style = loadNiche('coffee').illustrations;

test('the illustration library is valid and every drawing is a plain line drawing', () => {
  assert.deepEqual(illustrationProblems(library, [], { siteDir }), []);
  for (const id of Object.keys(library.illustrations)) {
    const svg = readFileSync(illustrationFile(id, { siteDir }), 'utf8');
    assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 240 180"/, `${id}: 240×180`);
    assert.doesNotMatch(svg, /<(text|image|script|foreignObject)\b|href=/, `${id}: no text, images, scripts or links`);
    assert.deepEqual(svgProblems(svg, style), [], `${id}: the same house style the illustrator is held to`);
    const png = illustrationPng(id);
    assert.equal(png.readUInt32BE(16), 1200, `${id}: PNG 1200 wide`);
    assert.equal(png.readUInt32BE(20), 900, `${id}: PNG 900 high`);
  }
});

test('a guide gets its frontmatter drawing, else one matching its setup tags, else its category\'s', () => {
  const post = { slug: 'g', category: 'machines' };
  assert.equal(guideIllustration(post, {}, library).id, 'espresso-machine', 'category');
  assert.equal(guideIllustration(post, { symptom: ['fast-sour'] }, library).id, 'fast-sour-shot', 'setup tag');
  assert.equal(guideIllustration(post, { symptom: ['grinder-too-coarse', 'fast-sour'] }, library).id, 'grind-dial', 'the first match in list order');
  const chosen = guideIllustration({ ...post, image: { illustration: 'grinder', caption: 'Own words.' } }, { symptom: ['fast-sour'] }, library);
  assert.deepEqual([chosen.id, chosen.caption], ['grinder', 'Own words.'], 'frontmatter wins, with its caption');
  assert.equal(guideIllustration({ slug: 'x', category: 'unknown' }, {}, library), null, 'no drawing for an unknown category');
});

test('every guide with a category has a drawing; broken references are reported', () => {
  const data = loadSiteData({ mode: 'preview' });
  const current = data.posts.filter((p) => p.category);
  assert.ok(current.some((p) => p.status === 'published'));
  for (const post of current) assert.ok(post.illustration, `${post.slug} has a drawing`);
  const problems = illustrationProblems(
    { illustrations: { 'Bad Id': { alt: '' } }, categories: { machines: 'missing' } },
    [{ slug: 'g', image: { illustration: 'nope' } }],
    { siteDir },
  ).join('\n');
  for (const text of ['lower-case', 'no alt text', 'no caption', 'is missing', 'category "machines"', 'g: image']) assert.match(problems, new RegExp(text));
});

test('no drawing is on more than maxGuidesPerDrawing published guides', () => {
  const data = loadSiteData({ mode: 'production' });
  assert.equal(library.maxGuidesPerDrawing, 2);
  assert.deepEqual(reuseProblems(data.posts, library), []);
  const posts = ['a', 'b', 'c'].map((slug) => ({ slug, illustration: { id: 'grinder' } }));
  assert.match(reuseProblems(posts, library).join(), /drawing "grinder" is on 3 guides \(max 2\): a, b, c/);
  assert.deepEqual(drawingUse(posts).get('grinder'), ['a', 'b', 'c']);
});

test("the illustrator's drawings (content/illustrations) join the library and are served next to the hand-made ones", (t) => {
  const root = mkdtempSync(join(tmpdir(), 'site-art-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const dir = join(root, 'content/illustrations');
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'new-art.svg'), readFileSync(illustrationFile('grinder', { siteDir }), 'utf8'));
  writeFileSync(join(dir, 'new-art.json'), JSON.stringify({ id: 'new-art', alt: 'Line drawing of a thing.', caption: 'A caption.' }));
  const withAgent = loadIllustrations(siteDir, root);
  assert.equal(withAgent.illustrations['new-art'].source, 'agent');
  assert.deepEqual(illustrationProblems(withAgent, [{ slug: 'g', image: { illustration: 'new-art' } }], { siteDir }), []);
  const picked = guideIllustration({ slug: 'g', category: 'machines', image: { illustration: 'new-art' } }, {}, withAgent);
  assert.deepEqual([picked.id, picked.caption, picked.source], ['new-art', 'A caption.', 'agent']);
  assert.equal(illustrationFile('new-art', { siteDir, root }), join(dir, 'new-art.svg'));
  assert.equal(illustrationFile('grinder', { siteDir, root }), join(siteDir, 'public/assets/illustrations/grinder.svg'), 'hand-made ones stay in public/');
});
