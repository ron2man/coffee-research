// Posts are written once for every market: tokens resolve per market from the knowledge cards.
import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveTokens, shortName } from '../state/tokens.mjs';

const US = { id: 'US' };
const GB = { id: 'GB' };
const cards = new Map([
  ['plus', { card: { name: 'Bambino Plus', variants: [
    { markets: ['US'], name: 'Breville Bambino Plus', brand: 'Breville' },
    { markets: ['GB'], name: 'Sage Bambino Plus', brand: 'Sage' },
  ] } }],
  // A card whose own name carries one market's brand.
  ['bambino', { card: { name: 'Sage Bambino', variants: [
    { markets: ['GB'], name: 'Sage Bambino', brand: 'Sage' },
    { markets: ['US'], name: 'Breville Bambino', brand: 'Breville' },
  ] } }],
  // Sold under one brand everywhere: the brand is part of the name.
  ['classika', { card: { name: 'ECM Classika', variants: [{ markets: ['US', 'GB'], name: 'ECM Classika', brand: 'ECM' }] } }],
]);

test('short token: the name without a market brand, the same in every market', () => {
  const text = 'The {{product:plus}} is fine. Descale the {{short:plus}} first.';
  assert.equal(resolveTokens(text, { cards, market: US }), 'The Breville Bambino Plus is fine. Descale the Bambino Plus first.');
  assert.equal(resolveTokens(text, { cards, market: GB }), 'The Sage Bambino Plus is fine. Descale the Bambino Plus first.');
  assert.equal(shortName(cards, US, 'bambino'), 'Bambino');
  assert.equal(shortName(cards, GB, 'classika'), 'ECM Classika');
  assert.equal(shortName(cards, US, 'missing'), 'missing');
});
