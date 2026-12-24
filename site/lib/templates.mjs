// Page bodies and components (PriceBox, Picker, pick card) as plain functions returning HTML.
// The Astro pages in src/ wrap these; the page shell (head, nav, footer) is src/layouts/Base.astro.
import { escape, inline, parseMarkdown } from './markdown.mjs';
import { formatPrice, offersFor } from './offers.mjs';
import { figurePath } from './figures.mjs';
import { localizeFinder } from './finder.mjs';
import { hubPath, hubSections, hubsForPost } from './hubs.mjs';
export { hubPath as hubPathFor };
import { ILLUSTRATION_SIZE, illustrationFile, illustrationPath } from './illustrations.mjs';
import { productName as engineProductName, resolveTokens as engineResolveTokens } from '../../engine/state/tokens.mjs';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// Static assets are cached for a year (public/_headers), so every URL the HTML uses carries a hash
// of the file: a changed file gets a new URL. Fonts keep a fixed name; rename the file to change one.
const publicDir = fileURLToPath(new URL('../public', import.meta.url));
const versions = new Map();
export function assetUrl(path, file = publicDir + path) {
  if (!versions.has(path)) versions.set(path, createHash('sha256').update(readFileSync(file)).digest('hex').slice(0, 10));
  return `${path}?v=${versions.get(path)}`;
}

/** A guide drawing's URL; the illustrator's drawings live in content/illustrations, not public/. */
const drawingUrl = (id) => assetUrl(illustrationPath(id), illustrationFile(id, { siteDir: fileURLToPath(new URL('..', import.meta.url)) }));

const region = new Intl.DisplayNames(['en'], { type: 'region' });
export const marketLabel = (market) => region.of(market.id === 'GB' ? 'GB' : market.id);
export const shortLabel = (market) => (market.id === 'GB' ? 'UK' : market.id);
export const postPath = (market, slug) => `/${market.locale}/guides/${slug}/`;

// Posts are written once for every market. Products are named with tokens that resolve per market
// from the knowledge card's variants: {{product:id}} → that market's name, {{model:id}} → its SKU,
// {{brand:id}} → its brand. {{guide:slug|text}} links to another guide (plain text if it isn't built).
export function productName(site, market, productId) {
  return engineProductName(site.cards, market, productId);
}
export function resolveTokens(text, { site, market, links = true }) {
  return engineResolveTokens(text, {
    cards: site.cards,
    market,
    guideLink: (slug, label) => {
      const path = postPath(market, site.guideAliases?.[slug] ?? slug);
      return links && site.pages?.has(path) ? `[${label}](${path})` : label;
    },
  });
}
/** Title-tag text: the SEO title (or the title), with the site name only when it still fits 60 characters. */
export function pageTitle(post, siteName, max = 60) {
  const base = post.seoTitle || post.title;
  const full = `${base} | ${siteName}`;
  return full.length <= max ? full : base;
}

/** The post as readers in this market see it: names, models and guide links resolved. */
export function localize(post, site, market) {
  return {
    ...post,
    title: resolveTokens(post.title, { site, market, links: false }),
    seoTitle: post.seoTitle ? resolveTokens(post.seoTitle, { site, market, links: false }) : null,
    description: resolveTokens(post.description, { site, market, links: false }),
    body: resolveTokens(post.body, { site, market }),
  };
}

// Wordmark: a CamelCase name like "YourCoffeeSetup" becomes accent / bold / light parts.
const nameParts = (name) => name.match(/[A-Z][a-z]*|[^A-Z\s]+/g) ?? [name];
export function brandMark(name) {
  const parts = nameParts(name);
  if (parts.length < 3 || /\s/.test(name)) return escape(name);
  return `<span class="b1">${escape(parts[0])}</span>${escape(parts.slice(1, -1).join(''))}<span class="b3">${escape(parts.at(-1))}</span>`;
}
// Preview-only mock photos, credited. Production builds pass site.mock = null.
function mockPhoto(img, cls) {
  if (!img) return '';
  return `<figure class="${cls}"><img src="/assets/mock/${escape(img.file)}" alt="${escape(img.alt)}"><figcaption>Photo: ${escape(img.credit)}. Mock image for the preview.</figcaption></figure>`;
}
const pick = (list, key) => (list?.length ? list[[...key].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % list.length] : null);
const postPhoto = (site, slug) => (site.mock ? site.mock.posts.get(slug) ?? pick(site.mock.wide, slug) : null);
// Short nav labels: "Home espresso machines" → "Machines".
export const navLabel = (category) => category.nav ?? category.label.replace(/^home espresso /i, '').replace(/^./, (c) => c.toUpperCase());
const categoryLabel = (site, id) => site.allCategories?.find((c) => c.id === id)?.label ?? null;
function dateLabel(post, market) {
  if (!post.updatedAt) return post.status === 'published' ? '' : 'Draft';
  const d = new Date(`${post.updatedAt}T12:00:00Z`);
  if (Number.isNaN(d.getTime())) return escape(post.updatedAt);
  const text = new Intl.DateTimeFormat(`${market.language}-${market.id}`, { day: 'numeric', month: 'short', year: 'numeric' }).format(d);
  return `<time datetime="${escape(post.updatedAt.slice(0, 10))}">${text}</time>`;
}
const byDate = (a, b) => (b.updatedAt ?? '').localeCompare(a.updatedAt ?? '');

/** Compact guide rows: tag, title, one-line summary, date. */
/**
 * Rows of guides. With `finder` (the setup finder's questions) the list can filter and sort itself
 * by a reader's setup (public/assets/finder.js): each row carries its guide's tags, and the list
 * says which questions filter and which sort. The list knows nothing else about the finder.
 */
export function guideRows({ site, market, posts, showTag = true, finder = null }) {
  if (!posts.length) return '<p class="empty">No guides here yet.</p>';
  const tag = (post) => {
    const label = showTag ? escape(navLabel({ label: categoryLabel(site, post.category) ?? post.type })) : '';
    const badge = STATUS_BADGE[post.status] ? (label ? ' · preview' : 'Preview') : '';
    return label || badge ? `<span class="gr-tag">${label}${badge}</span>` : '';
  };
  const keys = (use) => (finder?.questions ?? []).filter((q) => q.use === use).map((q) => q.key).join(' ');
  const listAttrs = finder ? ` data-setup-list data-filter="${keys('filter')}" data-rank="${keys('rank')}"` : '';
  const rowAttrs = (post) => (finder ? ` data-setup="${escape(JSON.stringify(post.setupTags ?? {}))}"` : '');
  // The guide's drawing as a thumbnail. Decorative here (the title says what the guide is).
  const art = (post) => (post.illustration ? `<span class="gr-art"><img src="${drawingUrl(post.illustration.id)}" alt="" width="${ILLUSTRATION_SIZE.width}" height="${ILLUSTRATION_SIZE.height}" loading="lazy" decoding="async"></span>` : '');
  const withArt = posts.some((p) => p.illustration);
  return `<ol class="guide-rows${showTag ? '' : ' no-tag'}${withArt ? ' has-art' : ''}"${listAttrs}>${posts.map((source) => localize(source, site, market)).map((post) => `<li${rowAttrs(post)}><a href="${postPath(market, post.slug)}">
${art(post)}${tag(post)}
<span class="gr-main"><span class="gr-title">${escape(post.title)}</span><span class="gr-summary">${escape(post.description)}</span></span>
<span class="gr-date">${dateLabel(post, market)}</span>
</a></li>`).join('')}</ol>`;
}

/** The machine pages in a category, as a row of links ("By machine: …"). */
function hubLinks({ site, market, category }) {
  const hubs = (site.hubs ?? []).filter((h) => !category || h.category === category.id);
  if (!hubs.length) return '';
  return `<nav class="hub-links" aria-label="Guides by machine"><span class="hub-links-label">By machine</span>${hubs.map((h) => `<a href="${hubPath(market, h)}">${escape(hubName({ site, market, hub: h }))}</a>`).join('')}</nav>`;
}

export const hubName = ({ site, market, hub }) => resolveTokens(hub.label, { site, market, links: false });

/** Search-result description for a category page or the all-guides page: what's there, in a line. */
export function categoryDescription({ market, posts, category }) {
  const n = posts.filter((p) => p.markets?.includes(market.id) && (!category || p.category === category.id)).length;
  const subject = category ? category.label.toLowerCase() : 'home espresso machines, grinders and accessories';
  return `${n} guides on ${subject}: what to fix for free, when an upgrade is worth it, and when to keep what you have.`;
}

export function guideListPage({ site, market, posts, category }) {
  const list = posts.filter((p) => p.markets.includes(market.id) && (!category || p.category === category.id)).sort(byDate);
  return `<section class="wrap list-page">
<h1 class="list-title">${escape(category ? navLabel(category) : 'All guides')}</h1>
${category ? hubLinks({ site, market, category }) : ''}
<p class="meta">${list.length} ${list.length === 1 ? 'guide' : 'guides'}, newest first</p>
${guideRows({ site, market, posts: list, showTag: !category })}
</section>`;
}

export const spokenName = (name) => (/\s/.test(name) ? name : nameParts(name).join(' '));

const STATUS_BADGE = {
  draft: 'Draft · not published',
  reference: 'Quality reference · not published',
  archived: 'Archived pilot draft · not published',
};

// One source for product offers, used by both the PriceBox and the sidebar pick card, so the two
// can never show different products or prices.
function productOffers({ site, market, productId, offers, now }) {
  const card = site.cards.get(productId)?.card;
  return {
    name: productName(site, market, productId),
    sold: !card || card.variants.some((v) => v.markets.includes(market.id)),
    list: offersFor(offers, productId, market.id, { now }).slice(0, 3),
  };
}
// Read by site.js for the affiliate_click event (rebuild-spec 9).
const trackAttrs = (productId, offer, market, position) => `data-product="${escape(productId)}" data-seller="${escape(offer.seller)}" data-market="${escape(market.id)}" data-position="${position}" data-link-type="${escape(offer.type ?? 'affiliate')}"`;
const priceText = (offer, market) => `${offer.manual ? 'about ' : ''}${formatPrice(offer.price, offer.currency, `${market.language}-${market.id}`)}`;
// A hand-entered price shows the day it was checked; a live one how many hours ago.
const checkedText = (offer, market) => (offer.manual
  ? `checked ${new Intl.DateTimeFormat(`${market.language}-${market.id}`, { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(offer.checkedAt))}`
  : `checked ${Math.max(1, Math.round(offer.ageHours))}h ago`);
// Affiliate links are sponsored; a plain store link (no program yet) is not.
const offerRel = (offer) => (offer.type === 'store' ? 'nofollow noopener' : 'sponsored nofollow noopener');
const noOffersText = (market, sold) => (sold ? `No ${shortLabel(market)} listing tracked yet` : `No ${shortLabel(market)} model in our records yet`);

export function priceBox({ site, market, productIds, offers, now }) {
  if (!productIds.length) return '';
  let anyManual = false;
  const rows = productIds.map((productId) => {
    const { name, sold, list } = productOffers({ site, market, productId, offers, now });
    if (list.some((offer) => offer.manual && offer.showPrice)) anyManual = true;
    let action;
    if (!sold || !list.length) action = `<span class="pb-none">${escape(noOffersText(market, sold))}</span>`;
    else {
      action = list.map((offer) => {
        const price = offer.showPrice
          ? `<span class="pb-price">${escape(priceText(offer, market))}</span><span class="pb-age">${checkedText(offer, market)}</span>`
          : '<span class="pb-price pb-stale">Check current price</span>';
        return `<span class="pb-offer"><a class="pb-button" href="${escape(offer.url)}" rel="${offerRel(offer)}" target="_blank" ${trackAttrs(productId, offer, market, 'pricebox')}>${escape(offer.sellerName ?? offer.seller)}</a>${price}${offer.mock ? '<span class="pb-mock">mock</span>' : ''}</span>`;
      }).join('');
    }
    return `<li class="pb-row" id="buy-${escape(productId)}"><span class="pb-name">${escape(name)}</span><span class="pb-action">${action}</span></li>`;
  }).join('');
  return `<aside class="pricebox" aria-label="Where to buy">
<h2 class="pb-title">Where to buy <span>${escape(marketLabel(market))}</span></h2>
<ul>${rows}</ul>
<p class="pb-note">${anyManual ? 'Prices marked “about” were checked by hand on the date shown; the shop has today’s price.' : 'Prices older than 48 hours are hidden.'} The recommendation above doesn’t change with the price, and keeping what you have is always an option.</p>
</aside>`;
}

/** A tool as one market sees it: {{product:…}} and other tokens in its texts resolved (plain text, no links). */
export function toolFor(tool, { site, market }) {
  if (!tool) return tool;
  const walk = (value) => (typeof value === 'string' ? resolveTokens(value, { site, market, links: false })
    : Array.isArray(value) ? value.map(walk)
      : value && typeof value === 'object' ? Object.fromEntries(Object.entries(value).map(([k, v]) => [k, walk(v)])) : value);
  return walk(tool);
}

export function picker(tool) {
  if (!tool) return '';
  const fallback = Object.values(tool.results).map((r) => `<li><strong>${escape(r.title)}</strong>: ${escape(r.text)}</li>`).join('');
  return `<div class="picker" data-tool="${escape(tool.id)}">
<h3 class="picker-title">${escape(tool.title)}</h3>
<script type="application/json" class="picker-data">${JSON.stringify(tool).replace(/</g, '\\u003c')}</script>
<noscript><ul>${fallback}</ul></noscript>
</div>`;
}

// Honesty about testing: half a line under the opening answer, the full note inside the sources section.
// Guides with human data (a named person, a date) carry neither.
const SHORT_HONESTY = 'From manuals, published tests and owner reports, not our own testing. <a href="#how-made">How this guide was put together</a>.';
const FULL_HONESTY = 'We haven’t tested these products ourselves. This guide is built from the makers’ manuals, published tests and owner reports, listed below. When a guide includes a measurement or a photo of our own, it names who took it and when.';

// The collapsed sources section; the PriceBox goes right before it.
const SOURCES_OPEN = '<details class="sources" id="how-made">';

/** A numbered diagram with its key. */
export function diagram(id, figure) {
  if (!figure) throw new Error(`Unknown figure ${id}: add it to site/figures.json or content/figures`);
  return `<figure class="diagram"><div class="diagram-tile"><img src="${figure.file ? assetUrl(figurePath(id), figure.file) : assetUrl(figurePath(id))}" alt="${escape(figure.alt)}" width="${figure.width}" height="${figure.height}" loading="lazy"></div>
<ol class="diagram-key">${figure.key.map((text) => `<li>${inline(text)}</li>`).join('')}</ol>
<figcaption>Illustration. ${escape(figure.caption)}</figcaption></figure>`;
}

/** Render a post body: lead paragraph, components, and a collapsed sources section. */
export function postBody({ post, site, market, offers, now }) {
  const { blocks, headings } = parseMarkdown(post.body);
  let html = '';
  let inSources = false;
  let priceBoxShown = false;
  let lead = true;
  for (const block of blocks) {
    if (block.type === 'heading' && /^how this guide was put together/i.test(block.text)) {
      inSources = true;
      html += `${SOURCES_OPEN}<summary>${inline(block.text)}</summary>`;
      // The full honesty note; the top of the guide carries the short one (postPage).
      if (!post.humanData?.length) html += `<p class="sources-note">${FULL_HONESTY}</p>`;
      continue;
    }
    if (block.type === 'component') {
      if (block.name === 'tool') html += picker(toolFor(site.tools.get(block.arg), { site, market }));
      if (block.name === 'figure') html += diagram(block.arg, site.figures?.[block.arg]);
      if (block.name === 'pricebox') {
        html += priceBox({ site, market, productIds: block.arg ? [block.arg] : post.offerIds ?? [], offers, now });
        priceBoxShown = true;
      }
      continue;
    }
    if (lead && block.html.startsWith('<p>')) {
      html += block.html.replace('<p>', '<p class="lead">');
      lead = false;
      continue;
    }
    html += block.html;
  }
  if (inSources) html += '</details>';
  // Offers are what the guide recommends buying, never the product the reader already owns.
  if (!priceBoxShown && post.offerIds?.length) {
    const box = priceBox({ site, market, productIds: post.offerIds, offers, now });
    html = inSources ? html.replace(SOURCES_OPEN, `${box}${SOURCES_OPEN}`) : html + box;
  }
  return { html, headings: headings.filter((h) => h.level === 2 && !/^how this guide/i.test(h.text)) };
}

/** Sidebar card for the guide's pick (first product id). Same data and price as the PriceBox row. */
export function pickCard({ site, market, productId, offers, now, keep }) {
  if (!productId) return '';
  const { name, sold, list } = productOffers({ site, market, productId, offers, now });
  const offer = sold ? list[0] : null;
  const price = !offer ? `<p class="pick-none">${escape(noOffersText(market, sold))}</p>`
    : offer.showPrice ? `<p class="pick-price-line"><span class="pick-price">${escape(priceText(offer, market))}</span> <span class="pick-age">${checkedText(offer, market)}</span></p>`
    : '<p class="pick-price-line"><span class="pick-price pick-stale">Check current price</span></p>';
  const button = offer ? `<a class="pick-button" href="${escape(offer.url)}" rel="${offerRel(offer)}" target="_blank" ${trackAttrs(productId, offer, market, 'pick')}>View at ${escape(offer.sellerName ?? offer.seller)}</a>${offer.mock ? ' <span class="pb-mock">mock</span>' : ''}` : '';
  const more = list.length > 1 ? `Compare ${list.length} sellers` : 'Where to buy';
  return `<section class="pick" aria-label="Our pick">
<p class="pick-label">Our pick</p>
<p class="pick-name">${escape(name)}</p>
${price}
${offer?.type === 'affiliate' ? '<p class="pick-note">Affiliate link: we may earn a commission. It never changes the pick.</p>' : ''}
${button}
<a class="pick-compare" href="#buy-${escape(productId)}">${more}</a>
${keep ? `<p class="pick-keep">Keep yours? <a href="#${keep.id}">${inline(keep.text)}</a></p>` : ''}
</section>`;
}

// --- Internal links and structured data (SEO) ---------------------------------------------

const guideTokens = (text) => [...(text ?? '').matchAll(/\{\{guide:([a-z0-9-]+)/g)].map((m) => m[1]);

/**
 * Guides to link from the end of a guide: other guides in this market, ranked by shared products,
 * links between the two, and category. Grows on its own as guides are published.
 */
export function relatedPosts({ post, posts, market, max = 4 }) {
  const mine = new Set(post.productIds ?? []);
  const linksOut = new Set(guideTokens(post.body));
  return posts
    .filter((p) => p.slug !== post.slug && p.markets?.includes(market.id))
    .map((p) => {
      const shared = (p.productIds ?? []).filter((id) => mine.has(id)).length;
      const linked = (linksOut.has(p.slug) ? 1 : 0) + (guideTokens(p.body).includes(post.slug) ? 1 : 0);
      return { p, score: shared * 3 + linked * 2 + (p.category && p.category === post.category ? 1 : 0) };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || (b.p.updatedAt ?? '').localeCompare(a.p.updatedAt ?? ''))
    .slice(0, max)
    .map((x) => x.p);
}

/** Home › Category › Guide, for the page and for BreadcrumbList. */
export function breadcrumbItems({ site, market, post }) {
  const items = [{ name: 'Home', path: `/${market.locale}/` }];
  const category = site.allCategories?.find((c) => c.id === post.category);
  const categoryPath = category ? `/${market.locale}/${category.id}/` : null;
  if (category && site.pages?.has(categoryPath)) items.push({ name: navLabel(category), path: categoryPath });
  else items.push({ name: 'Guides', path: `/${market.locale}/guides/` });
  items.push({ name: post.title, path: postPath(market, post.slug) });
  return items;
}

const jsonLd = (data) => `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;

/** Default share image (rendered by site/og/render.py) and the logo used in structured data. */
export const SHARE_IMAGE = { src: assetUrl('/assets/og-default.png'), width: 1200, height: 630, alt: 'YourCoffeeSetup: straight answers for home espresso' };
export const LOGO = { src: assetUrl('/assets/logo-512.png'), width: 512, height: 512 };
const organization = (site, siteUrl) => ({
  '@type': 'Organization', name: site.name ?? '', url: `${siteUrl}/`,
  logo: { '@type': 'ImageObject', url: `${siteUrl}${LOGO.src}`, width: LOGO.width, height: LOGO.height },
});

/** WebSite + Organization, for the root chooser and the market homes. */
export function siteStructuredData({ site, siteUrl, market }) {
  const url = market ? `${siteUrl}/${market.locale}/` : `${siteUrl}/`;
  return jsonLd({
    '@context': 'https://schema.org', '@type': 'WebSite', name: site.name ?? '', url,
    ...(market ? { inLanguage: `${market.language}-${market.id}` } : {}),
    publisher: organization(site, siteUrl),
  }) + jsonLd({ '@context': 'https://schema.org', ...organization(site, siteUrl), email: 'hello@yourcoffeesetup.com' });
}

/** Where the guide's drawing is rendered as a PNG for search engines (src/pages/og/illustration/). */
export const illustrationPngPath = (id) => `/og/illustration/${id}.png`;

/** Article + BreadcrumbList structured data. No author person: the site does not claim one. */
export function postStructuredData({ site, market, post, siteUrl, crumbs }) {
  const url = `${siteUrl}${postPath(market, post.slug)}`;
  const org = organization(site, siteUrl);
  const article = {
    '@context': 'https://schema.org', '@type': 'Article', headline: post.title, description: post.description,
    // Rendered by src/pages/og/: the share card (1200×630) and the guide's drawing (1200×900).
    image: [`${siteUrl}/og/${market.locale}/${post.slug}.png`, ...(post.illustration ? [`${siteUrl}${illustrationPngPath(post.illustration.id)}`] : [])],
    inLanguage: `${market.language}-${market.id}`, mainEntityOfPage: url, url, author: org, publisher: org,
    ...(post.publishedAt ? { datePublished: post.publishedAt } : {}),
    ...(post.updatedAt ? { dateModified: post.updatedAt } : {}),
  };
  const breadcrumbs = {
    '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: `${siteUrl}${c.path}` })),
  };
  return jsonLd(article) + jsonLd(breadcrumbs);
}

export function postPage({ site, market, post: source, offers, now, preview, posts = [], siteUrl = '' }) {
  const post = localize(source, site, market);
  const { html, headings } = postBody({ post, site, market, offers, now });
  const elsewhere = ''; // one post for every market: no "written for another market" notice
  const badge = STATUS_BADGE[post.status] ? `<span class="badge">${STATUS_BADGE[post.status]}</span>` : '';
  const updated = post.updatedAt ? `Updated ${dateLabel(post, market)} · ` : '';
  const pickId = post.pick ?? post.offerIds?.[0] ?? null;
  const toc = headings.length ? `<nav class="toc" aria-label="On this page"><strong>On this page</strong><ol>${headings.map((h) => `<li><a href="#${h.id}">${inline(h.text)}</a></li>`).join('')}</ol></nav>` : '';
  const honesty = post.humanData?.length ? '' : SHORT_HONESTY;
  // The disclosure lives in the page footer only (Base layout), never above the content.
  const notes = [honesty].filter(Boolean);
  const topNotes = notes.length ? `<div class="post-notes">${notes.map((n) => `<p>${n}</p>`).join('')}</div>` : '';
  // The guide's keep-what-you-have section, linked from the pick card.
  const keep = headings.find((h) => /already (own|have)|keep (yours|what you have)|try this first/i.test(h.text));
  const pick = pickCard({ site, market, productId: pickId, offers, now, keep });
  // Notes go right after the opening answer.
  // On narrow screens the drawing and the contents follow the opening answer instead of preceding
  // it (site.css hides the header drawing and the rail there). Same image URL: loaded once.
  const art0 = post.illustration;
  const inlineFigure = art0 ? `<figure class="post-art"><div class="post-art-tile"><img src="${drawingUrl(art0.id)}" alt="${escape(art0.alt)}" width="${ILLUSTRATION_SIZE.width}" height="${ILLUSTRATION_SIZE.height}" loading="lazy"></div><figcaption>Illustration. ${escape(art0.caption)}</figcaption></figure>` : '';
  const inlineBlock = inlineFigure || toc ? `<div class="post-inline">${inlineFigure}${toc}</div>` : '';
  let placed = false;
  const withNotes = html.replace(/<p class="lead">[\s\S]*?<\/p>/, (lead) => { placed = true; return lead + topNotes + inlineBlock; });
  const notesFirst = placed ? '' : topNotes + inlineBlock;
  const crumbs = breadcrumbItems({ site, market, post });
  const breadcrumbNav = `<nav class="breadcrumbs" aria-label="Breadcrumb"><ol>${crumbs.map((c, i) => (i === crumbs.length - 1 ? `<li aria-current="page">${escape(c.name)}</li>` : `<li><a href="${c.path}">${escape(c.name)}</a></li>`)).join('')}</ol></nav>`;
  const summary = `<p class="post-summary">${escape(post.description)}</p>
<p class="meta">${(updated + (pickId ? `Prices for the ${escape(shortLabel(market))}` : '')).replace(/ · $/, '')}</p>
${pickId ? `<a class="jump-pick" href="#buy-${escape(pickId)}">Jump to the pick</a>` : ''}`;
  // The guide's drawing, labelled as one: it never stands in for a photo of something we did.
  const art = post.illustration;
  const figure = art ? `<figure class="post-art"><div class="post-art-tile"><img src="${drawingUrl(art.id)}" alt="${escape(art.alt)}" width="${ILLUSTRATION_SIZE.width}" height="${ILLUSTRATION_SIZE.height}" fetchpriority="high"></div><figcaption>Illustration. ${escape(art.caption)}</figcaption></figure>` : '';
  const related = relatedPosts({ post: source, posts, market });
  const hubs = hubsForPost(site.hubs, post).slice(0, 2);
  const moreFor = hubs.length ? `<p class="hub-more">More for your ${hubs.map((h) => `<a href="${hubPath(market, h)}">${escape(hubName({ site, market, hub: h }))}</a>`).join(' or ')}: every guide, by what brought you here.</p>` : '';
  const relatedSection = related.length || moreFor ? `<section class="wrap related" aria-labelledby="related-title"><h2 id="related-title">Related guides</h2>${moreFor}${related.length ? guideRows({ site, market, posts: related }) : ''}</section>` : '';
  return `<article class="post">
${postStructuredData({ site, market, post, siteUrl, crumbs })}
${figure ? `<header class="wrap post-head has-art">
<div class="post-head-main">
${breadcrumbNav}
<p class="kicker">${badge}${escape(post.type)}</p>
<h1>${escape(post.title)}</h1>
${summary}
</div>
${figure}
</header>` : `<header class="wrap post-head">
<div class="post-head-main">
${breadcrumbNav}
<p class="kicker">${badge}${escape(post.type)}</p>
<h1>${escape(post.title)}</h1>
</div>
<div class="post-head-side">
${summary}
</div>
</header>
${mockPhoto(postPhoto(site, post.slug), 'wrap post-photo')}`}
<div class="wrap post-layout">
<div class="post-main">
${notesFirst}
${elsewhere}
<div class="prose">${withNotes}</div>
</div>
${pick || toc ? `<aside class="post-rail" aria-label="Guide tools"><div class="rail-sticky">${pick}${toc}</div></aside>` : ''}
</div>
${relatedSection}
</article>`;
}

// Line drawing for the home hero: group head, portafilter, an animated shot filling a cup. Decorative.
// The animation CSS (cs- classes) is in site.css so style-src can stay 'self'.
const HERO_ART = '<svg aria-hidden="true" viewBox="0 0 420 360" width="420" height="360" fill="none" stroke="#111" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" class="hero-art" focusable="false"> <defs> <clipPath id="cs-cup-clip"><path d="M140 246h140v34a40 40 0 0 1-40 40h-60a40 40 0 0 1-40-40z"/></clipPath> </defs> <rect x="40" y="18" width="340" height="56" rx="6"/> <circle cx="86" cy="46" r="13"/><path d="M86 46l7-7"/> <path d="M318 34h34M318 58h34"/> <path d="M168 74h84l-8 34h-68z"/> <path d="M150 108h120v26a14 14 0 0 1-14 14h-92a14 14 0 0 1-14-14z"/> <path d="M270 120l118 10" stroke-width="10"/> <path d="M210 148v14"/> <path class="cs-stream" d="M210 163V318" pathLength="1" stroke="#b9773f" stroke-width="3.5"/> <path class="cs-hl" d="M210 163V318" stroke="#ecc792" stroke-width="1.2"/> <g stroke="none" fill="#b9773f"> <g transform="translate(210 164)"><path class="cs-drop cs-drop-1" d="M0-4.5C1.8-1.8 3-.2 3 1.5a3 3 0 0 1-6 0c0-1.7 1.2-3.3 3-6z"/></g> <g transform="translate(210 164)"><path class="cs-drop cs-drop-2" d="M0-4.5C1.8-1.8 3-.2 3 1.5a3 3 0 0 1-6 0c0-1.7 1.2-3.3 3-6z"/></g> <g transform="translate(210 164)"><path class="cs-drop cs-drop-3" d="M0-4.5C1.8-1.8 3-.2 3 1.5a3 3 0 0 1-6 0c0-1.7 1.2-3.3 3-6z"/></g> <g transform="translate(210 164)"><path class="cs-drop cs-drop-4" d="M0-4.5C1.8-1.8 3-.2 3 1.5a3 3 0 0 1-6 0c0-1.7 1.2-3.3 3-6z"/></g> <g transform="translate(210 164)"><path class="cs-drop cs-drop-5" d="M0-4.5C1.8-1.8 3-.2 3 1.5a3 3 0 0 1-6 0c0-1.7 1.2-3.3 3-6z"/></g> <g transform="translate(210 164)"><path class="cs-drop cs-drop-6" d="M0-4.5C1.8-1.8 3-.2 3 1.5a3 3 0 0 1-6 0c0-1.7 1.2-3.3 3-6z"/></g> </g> <g clip-path="url(#cs-cup-clip)" stroke="none"> <g class="cs-liquid"> <rect x="136" y="252" width="148" height="80" fill="#4a2a17"/> <rect x="136" y="246" width="148" height="7" fill="#c98b4f"/> </g> </g> <path class="cs-steam" d="M200 236c-6-7 6-12 0-20M220 236c-6-7 6-12 0-20" stroke-width="3"/> <path d="M140 246h140v34a40 40 0 0 1-40 40h-60a40 40 0 0 1-40-40z"/> <path d="M280 262h14a20 20 0 0 1 0 40h-18"/> <path d="M100 338h220"/> </svg>';

export function homePage({ site, market, posts }) {
  // Superseded drafts stay reachable by URL in previews but are left off the home lists.
  const local = posts.filter((p) => p.markets.includes(market.id) && !p.supersededBy);
  const list = [...local].sort(byDate).slice(0, 12);
  // The setup finder and the guide list below share only the reader's answers (finder.js).
  const finder = site.finder ? localizeFinder(site.finder, site, market) : null;
  const finderMount = finder ? `<div class="finder" data-finder hidden><script type="application/json" class="finder-data">${JSON.stringify(finder).replace(/</g, '\\u003c')}</script></div>` : '';
  // One category is already the nav link; tiles help once there are two to choose from.
  const tiles = site.categories.length < 2 ? '' : site.categories.map((c) => `<a class="tile" href="/${market.locale}/${c.id}/"><span class="tile-title">${escape(navLabel(c))}</span><span class="tile-count">${c.count} guides</span></a>`).join('');
  return `<section class="wrap" id="guides" aria-labelledby="guides-title">
<div class="hero">
<div class="hero-text">
<h1 class="intro" id="guides-title">Straight answers for home&nbsp;espresso.</h1>
<p class="intro-sub">Fix it, upgrade it, or keep it. Including when to buy nothing.</p>
</div>
${HERO_ART}
</div>
${finderMount}
</section>
<section class="wrap guide-list" aria-labelledby="list-title">
<div class="section-head"><h2 class="section-title" id="list-title">Guides <span class="list-count" data-list-count></span></h2><button type="button" class="link-button list-toggle" data-list-toggle hidden></button></div>
${list.length ? guideRows({ site, market, posts: list, finder }) : '<p class="empty">No guides for this market yet.</p>'}
<p class="list-empty" data-list-empty hidden>Nothing for your setup yet: we write guides machine by machine.</p>
<p class="list-more"><a href="/${market.locale}/guides/">All guides</a></p>
</section>
${tiles ? `<section class="wrap categories" aria-labelledby="cat-title">
<div class="section-head"><h2 class="section-title" id="cat-title">Browse by category</h2></div>
<div class="tiles">${tiles}</div>
</section>` : ''}
<section class="wrap band" aria-label="Keep what you have">
<div class="band-inner">
<h2>Keep yours first.</h2>
<div class="band-text">
<p>Every guide has a test you can run on the gear you already own. If it passes, you keep your money.</p>
<a class="band-link" href="/${market.locale}/how-we-work/">How we work</a>
</div>
</div>
</section>
<div class="band-gap"></div>`;
}

/**
 * Privacy notice: what the site actually collects and stores. Keep it in step with Analytics.astro,
 * consent.js and site.js; a test checks that every localStorage key the scripts use is listed here.
 */
export function privacyPage({ site, market, updated }) {
  return `<article class="post wrap-narrow">
<h1>Privacy</h1>
<div class="prose">
<p class="lead">${escape(site.name)} has no accounts, no forms and no ads. We measure how the site is used, with your choice where the law asks for it, and nothing else.</p>
<h2>Analytics (Google Analytics)</h2>
<p>We use Google Analytics 4, loaded directly from Google, to count visits and see which guides and checks help. It records the pages you view, your market (US or UK site), and a few events: finishing a guide’s check, how far you scroll, and clicks on links to sellers.</p>
<p>In the UK, the EEA and Switzerland, analytics cookies are off until you choose <strong>Accept</strong> in the cookie banner. Until then, Google receives only cookieless signals that it uses to estimate visits. Elsewhere they are on by default. Wherever you are, <strong>Cookie settings</strong> at the bottom of every page lets you accept or reject. If you accept, Google Analytics sets the <code>_ga</code> cookies. Analytics data is kept for 14 months.</p>
<h2>Hosting (Cloudflare)</h2>
<p>The site is served by Cloudflare, which handles each request (including your IP address) to deliver and protect the site. Cloudflare Web Analytics also measures how fast pages load; it sets no cookies.</p>
<h2>Stored in your browser</h2>
<p>A few choices are kept in your browser’s local storage and never sent to us: <code>market</code> (whether you chose the US or UK site), <code>analytics-consent</code> (your answer in the cookie banner), <code>no-track</code> (set only if this browser was excluded from analytics, which we do for our own browsers) and <code>setup</code> (your answers in “Your setup” on the home page, so guide lists can show what fits your machine). Clearing your browser’s site data removes them.</p>
<p>If analytics is on, we count which setup questions are answered or skipped and which answers are chosen, to learn what to write next. Your answers are not linked to your name or email.</p>
<h2>Links to sellers</h2>
<p>Some links go to shops and may earn us a commission. When you follow one, the shop and its affiliate network may set their own cookies under their own privacy policies.</p>
<h2>Email</h2>
<p>If you write to <a href="mailto:hello@yourcoffeesetup.com">hello@yourcoffeesetup.com</a>, we use your address only to reply.</p>
<h2>Your choices and questions</h2>
<p>To ask what we hold about you, or to have it deleted, write to the address above. You can also complain to your data protection authority (in the UK, the Information Commissioner’s Office).</p>
<p class="meta">Updated ${escape(updated)}</p>
</div>
</article>`;
}

export function howWeWorkPage({ site, market }) {
  return `<article class="post wrap-narrow">
<h1>How we work</h1>
<div class="prose">
<p class="lead">${escape(site.name)} answers the questions home espresso owners actually ask, with one clear recommendation and an honest account of how we got there.</p>
<h2>Where topics come from</h2>
<p>We start from people: questions in owner forums and communities, gaps in the answers that rank today, and changes in the market. Not from a list of products to sell.</p>
<h2>What we check</h2>
<p>Every fact about a product traces back to a source we keep on file: manufacturer manuals and spec pages first, then published tests, then owner reports, each labelled for what it can prove. When sources disagree, we say so.</p>
<h2>Who does the work</h2>
<p>AI agents do the research and write the drafts: they find reader questions, read the manuals and tests behind each answer, and write the guide and its interactive checks. Automatic checks reject a draft whose facts don’t trace to a source on file, that claims testing nobody did, or that only reads right in one country. A person can stop any guide before it goes live, and changes to the site itself are reviewed by a person.</p>
<h2>What we don’t do</h2>
<p>We don’t claim to have tested products. When a guide includes a measurement or a photo of our own, it names who took it and when.</p>
<h2>Buying, or not</h2>
<p>Every guide includes a way to keep what you have. When we recommend buying, the recommendation doesn’t depend on which shop pays us.</p>
<h2 id="disclosure">Disclosure</h2>
<p>${escape(site.disclosure(market))}</p>
</div>
</article>`;
}

/** A machine's page: every guide for it, grouped by what brought the reader there (site/lib/hubs.mjs). */
export function hubPage({ site, market, hub, siteUrl = '' }) {
  const name = hubName({ site, market, hub });
  const local = hub.guides.filter((p) => p.markets?.includes(market.id));
  const sections = hubSections({ ...hub, guides: local });
  const category = site.allCategories?.find((c) => c.id === hub.category);
  const crumbs = [{ name: 'Home', path: `/${market.locale}/` }];
  if (category && site.pages?.has(`/${market.locale}/${category.id}/`)) crumbs.push({ name: navLabel(category), path: `/${market.locale}/${category.id}/` });
  crumbs.push({ name, path: hubPath(market, hub) });
  const breadcrumbNav = `<nav class="breadcrumbs" aria-label="Breadcrumb"><ol>${crumbs.map((c, i) => (i === crumbs.length - 1 ? `<li aria-current="page">${escape(c.name)}</li>` : `<li><a href="${c.path}">${escape(c.name)}</a></li>`)).join('')}</ol></nav>`;
  const data = jsonLd({
    '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: `${siteUrl}${c.path}` })),
  }) + jsonLd({
    '@context': 'https://schema.org', '@type': 'ItemList', name: `${name} guides`,
    itemListElement: local.map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: `${siteUrl}${postPath(market, p.slug)}` })),
  });
  return `${data}<section class="wrap list-page hub-page">
${breadcrumbNav}
<h1 class="list-title">${escape(name)}: fix it, upgrade it or keep it</h1>
<p class="hub-intro">${local.length} guides for the ${escape(name)}, sorted by what brought you here. Each one starts with what you can check or change for free, and says when to keep what you have.</p>
${sections.length > 1 ? `<nav class="hub-jump" aria-label="On this page">${sections.map((sec) => `<a href="#hub-${sec.goal}">${escape(sec.title)} (${sec.guides.length})</a>`).join('')}</nav>` : ''}
${sections.map((sec) => `<section class="hub-section" id="hub-${sec.goal}" aria-labelledby="hub-${sec.goal}-title"><h2 id="hub-${sec.goal}-title">${escape(sec.title)}</h2>${guideRows({ site, market, posts: [...sec.guides].sort(byDate), showTag: false })}</section>`).join('\n')}
</section>`;
}
