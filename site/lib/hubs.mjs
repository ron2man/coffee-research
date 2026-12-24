// Machine pages: one page per machine the setup finder asks about ("Which espresso machine?",
// content/finder.json), listing every guide for that machine by what brought the reader there.
// A guide belongs to a machine when the machine is its main product (its first productId), its
// title or summary names it, or the finder option lists the guide by slug (`guides`). A machine gets
// a page once enough guides are about it, so no page is thin. Path: /<locale>/<category>/<option>/,
// the category being the machine's own (from its knowledge card).
import { optionGuides, optionProducts } from './finder.mjs';

export const HUB_QUESTION = 'model';
/** Guides whose main subject is the machine, needed before it gets a page. */
export const HUB_MIN_OWN = 3;

const tokenIds = (text) => [...String(text ?? '').matchAll(/\{\{(?:product|short|model|brand):([a-z0-9-]+)\}\}/g)].map((m) => m[1]);
const optionExtra = (o) => (o[2] && typeof o[2] === 'object' ? o[2] : {});

/** [{ id, label, category, guides: [post], own }] for every machine with enough guides. */
export function machineHubs({ finder, posts, cards }) {
  const question = finder?.questions?.find((q) => q.key === HUB_QUESTION);
  if (!question) return [];
  const hubs = [];
  for (const option of question.options) {
    if (option[0] === 'other') continue;
    const products = optionProducts(option);
    const isOwn = (post) => products.includes(post.productIds?.[0]) || tokenIds(`${post.title} ${post.description}`).some((id) => products.includes(id));
    const named = new Set(optionGuides(option));
    const guides = posts.filter((post) => isOwn(post) || named.has(post.slug));
    const own = guides.filter(isOwn).length;
    const category = products.map((id) => cards?.get(id)?.card?.category).find(Boolean) ?? null;
    if (own < HUB_MIN_OWN || !category) continue;
    hubs.push({ id: option[0], label: optionExtra(option).hub ?? option[1], category, guides, own });
  }
  return hubs;
}

export const hubPath = (market, hub) => `/${market.locale}/${hub.category}/${hub.id}/`;

/** The machine pages a guide belongs to (for its "More for your …" line). */
export const hubsForPost = (hubs, post) => (hubs ?? []).filter((hub) => hub.guides.some((g) => g.slug === post.slug));

/** The hub's guides grouped by the reader's goal (the finder's `goal` tags), each guide once. */
export function hubSections(hub) {
  const order = [
    ['problem', 'Something isn’t right'],
    ['upgrade', 'Thinking of upgrading'],
    ['better', 'Better coffee from what you have'],
  ];
  const used = new Set();
  const sections = order.map(([goal, title]) => {
    const guides = hub.guides.filter((g) => !used.has(g.slug) && (g.setupTags?.goal ?? []).includes(goal));
    guides.forEach((g) => used.add(g.slug));
    return { goal, title, guides };
  });
  sections.push({ goal: 'more', title: 'More guides', guides: hub.guides.filter((g) => !used.has(g.slug)) });
  return sections.filter((s) => s.guides.length);
}
