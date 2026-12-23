import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { figureIds, loadFigures } from '../lib/figures.mjs';
import { loadSiteData, siteDir } from '../lib/site-data.mjs';
import { diagram, localize, postBody } from '../lib/templates.mjs';

const figures = loadFigures(siteDir);
const handMade = Object.keys(figures).filter((id) => figures[id].source === 'site').sort();

test('every diagram has alt text, a caption, and one key line per number in the drawing', () => {
  const files = readdirSync(join(siteDir, 'public/assets/figures')).map((n) => n.replace(/\.svg$/, '')).sort();
  assert.deepEqual(files, handMade, 'one SVG per entry in figures.json');
  // The diagrammer's figures (content/figures) are held to the same rules.
  for (const [id, figure] of Object.entries(figures)) {
    const svg = readFileSync(figure.file, 'utf8');
    assert.ok(figure.alt?.length > 40 && figure.caption, `${id}: alt and caption`);
    assert.ok(figure.width > 0 && figure.height > 0, `${id}: size`);
    const numbers = [...svg.matchAll(/<text [^>]*>([^<]*)<\/text>/g)].map((m) => m[1]);
    assert.deepEqual(numbers, figure.key.map((_, i) => String(i + 1)), `${id}: the drawing holds the key's numbers and no words`);
    assert.doesNotMatch(svg, /<(image|script|foreignObject|style)\b|href=/, `${id}: shapes only`);
    assert.doesNotMatch(JSON.stringify(figure), /Breville|Sage|we tested|we measured/i, `${id}: no market brand or testing claim`);
  }
});

test('guides show the diagrams they ask for, in every market, before the sources section', () => {
  const data = loadSiteData({ mode: 'production' });
  const used = new Set();
  for (const post of data.posts) {
    const ids = figureIds(post.body);
    for (const market of data.markets.filter((m) => post.markets.includes(m.id))) {
      const { html } = postBody({ post: localize(post, data.site, market), site: data.site, market, offers: data.offers, now: data.now });
      assert.equal((html.match(/<figure class="diagram">/g) ?? []).length, ids.length, `${post.slug} ${market.id}`);
      assert.doesNotMatch(html, /\{\{\s*figure/, `${post.slug}: marker left in the text`);
    }
    ids.forEach((id) => used.add(id));
  }
  // Hand-made diagrams are site work made for a guide; the diagrammer's wait in content/figures
  // until their guide's publishing PR merges.
  assert.deepEqual(handMade.filter((id) => !used.has(id)), [], 'no unused hand-made diagram');
  for (const id of used) assert.ok(figures[id], `${id}: a guide uses a diagram that doesn't exist`);
});

test('an unknown diagram stops the build instead of leaving a gap', () => {
  assert.throws(() => diagram('nope', undefined), /Unknown figure nope/);
});
