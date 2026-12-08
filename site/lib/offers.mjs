// Offers (rebuild-spec 6.4): data/offers/<productId>.json. The site never shows a price older
// than maxAgeHours; a stale price is hidden and the button kept.
// Until an offers service feeds live prices (docs/offers-service.md), offers can be entered by hand:
// `priceSource: "manual"` prices show as "about …, checked <date>" for MANUAL_MAX_AGE_DAYS, and
// `type: "store"` links (no affiliate program) are not marked sponsored.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export const DEFAULT_MAX_AGE_HOURS = 48;
export const MANUAL_MAX_AGE_DAYS = 45;
export const OFFER_TYPES = ['affiliate', 'store'];
export const PRICE_SOURCES = ['live', 'manual'];

export function loadOffers(dir) {
  const offers = new Map();
  if (!dir || !existsSync(dir)) return offers;
  for (const name of readdirSync(dir).filter((n) => n.endsWith('.json'))) {
    const data = JSON.parse(readFileSync(join(dir, name), 'utf8'));
    offers.set(data.productId, data);
  }
  return offers;
}

/** Offers for one product in one market, newest first, with `showPrice` decided. */
export function offersFor(offers, productId, market, { now = Date.now(), maxAgeHours = DEFAULT_MAX_AGE_HOURS } = {}) {
  const data = offers.get(productId);
  if (!data) return [];
  return data.variants
    .filter((variant) => variant.market === market)
    .flatMap((variant) => variant.offers.map((offer) => ({ ...offer, sku: variant.sku })))
    .filter((offer) => offer.linkOk !== false)
    .map((offer) => {
      const ageHours = (now - Date.parse(offer.checkedAt)) / 3_600_000;
      const manual = offer.priceSource === 'manual';
      const limit = manual ? MANUAL_MAX_AGE_DAYS * 24 : maxAgeHours;
      return { ...offer, manual, ageHours, showPrice: Number.isFinite(ageHours) && ageHours <= limit && offer.availability !== 'out_of_stock' };
    })
    .sort((a, b) => a.ageHours - b.ageHours);
}

export function formatPrice(price, currency, locale) {
  return new Intl.NumberFormat(locale, { style: 'currency', currency }).format(price);
}

const MOCK_SELLERS = [
  ['mock-marketplace', 'Mock marketplace'],
  ['mock-brand-store', 'Mock brand store'],
  ['mock-specialty-shop', 'Mock specialty shop'],
];

/**
 * Mock offers for previews: clearly labelled sellers (three per product, like a real page), recent
 * timestamps, and one stale market per odd product so the stale-price rule is visible. `prices`
 * ({ productId: { US: 299.95 } }) keeps mock prices in line with the guides; others are generated.
 */
export function mockOffers(productIds, markets, { now = Date.now(), prices = {} } = {}) {
  const offers = new Map();
  productIds.forEach((productId, index) => {
    const variants = markets.map((market, m) => {
      const generated = 150 + ((index * 37) % 250);
      const price = prices[productId]?.[market.id] ?? (m === 0 ? generated + 0.95 : Math.round(generated * 0.85) + 0.99);
      const stale = m > 0 && index % 2 === 1;
      return {
        market: market.id,
        sku: `${productId}-${market.id.toLowerCase()}`,
        offers: MOCK_SELLERS.map(([seller, name], s) => ({
          seller: `${seller}-${market.id.toLowerCase()}`,
          sellerName: `${name} (${market.id})`,
          type: 'affiliate',
          url: '#mock-offer',
          price,
          currency: market.currency,
          availability: 'in_stock',
          checkedAt: new Date(now - (stale ? 72 + s : 3 + index + s * 2) * 3_600_000).toISOString(),
          matchConfidence: 'high',
          linkOk: true,
          mock: true,
        })),
      };
    });
    offers.set(productId, { productId, variants });
  });
  return offers;
}

/** Problems in one data/offers file (empty when valid). */
export function offerFileProblems(data, { file = 'offers', cards, markets } = {}) {
  const problems = [];
  const where = (rest) => `${file}: ${rest}`;
  if (!data || typeof data.productId !== 'string') return [where('missing productId')];
  if (file !== 'offers' && file !== `${data.productId}.json`) problems.push(where(`file name must be ${data.productId}.json`));
  if (cards && !cards.has(data.productId)) problems.push(where(`no knowledge card ${data.productId}`));
  if (!Array.isArray(data.variants) || !data.variants.length) return [...problems, where('no variants')];
  for (const variant of data.variants) {
    const market = markets?.find((m) => m.id === variant.market);
    if (markets && !market) problems.push(where(`unknown market ${variant.market}`));
    for (const offer of variant.offers ?? []) {
      const at = `${variant.market} ${offer.seller ?? '?'}`;
      if (!offer.seller || !offer.sellerName) problems.push(where(`${at}: seller and sellerName are required`));
      if (!/^https:\/\//.test(offer.url ?? '')) problems.push(where(`${at}: url must be https`));
      if (!(typeof offer.price === 'number' && offer.price > 0)) problems.push(where(`${at}: price must be a positive number`));
      if (market && offer.currency !== market.currency) problems.push(where(`${at}: currency ${offer.currency} is not ${market.currency}`));
      if (!Number.isFinite(Date.parse(offer.checkedAt))) problems.push(where(`${at}: checkedAt must be a date`));
      if (!OFFER_TYPES.includes(offer.type)) problems.push(where(`${at}: type must be one of ${OFFER_TYPES.join(', ')}`));
      if (offer.priceSource !== undefined && !PRICE_SOURCES.includes(offer.priceSource)) problems.push(where(`${at}: priceSource must be one of ${PRICE_SOURCES.join(', ')}`));
    }
  }
  return problems;
}
