// Demand collection: real data, no AI, gathered by the scheduler before the idea agent runs.
//  - Search autocomplete per market: how people actually phrase searches (not volumes).
//  - Web search restricted to the niche's community sites (forums, subreddits) through a search
//    API: Tavily (TAVILY_API_KEY, free monthly credits), Serper (SERPER_API_KEY, Google results,
//    one-time free credits) or Brave (BRAVE_SEARCH_API_KEY), in the order niche.json lists them,
//    falling back to the next when one is out of credit. The community pages themselves are never
//    fetched: we keep the search engine's title, URL, date and snippet. This is how forum and Reddit
//    threads reach the idea agent now that Reddit's API, JSON and RSS are closed to new projects.
//  - "People also ask" questions and related searches from Google results (Serper, SERPER_API_KEY,
//    or SerpApi, SERPAPI_API_KEY, whichever has a key and budget first): the questions Google itself
//    groups around a query.
//  - YouTube: videos for the focus products and the questions owners leave in their comments
//    (YouTube Data API, YOUTUBE_API_KEY).
//  - Reddit posts through Arctic Shift (arctic-shift.photon-reddit.com, a public archive of Reddit
//    fed by Reddit's API; free, no key): the newest posts in the niche's subreddits and a title
//    search per focus product, each with its date, author, title and the start of its text. Web
//    search providers stopped returning Reddit threads on 2026-12-12 (Reddit admits few crawlers).
//    The archive stopped collecting new posts on 2026-12-17 (Reddit blocked it) and its API has
//    failed often since 2026-12-21, so `sources.reddit.note` tells the agent when the archive
//    is stale or down, and `failures` records each refused request. A niche can switch the source
//    off (`demand.reddit.enabled: false`): it then makes no request and says so in `skipped`.
//  - Forums with a public JSON API (`demand.forums`, no key; Flarum for now): the newest
//    discussions and a search per focus product and per extra term, each with its id, title,
//    author, date, the start of the opening post and the thread's own URL (`<base>/d/<id>`), so
//    the agent gets dated owner questions without spending its run on finding them. One request
//    every `pauseMs`, at most `maxRequests` per forum per collection.
// Every source reports what worked, what failed and what was skipped, so a gap is visible.
// Keyed sources stay within a monthly budget counted from earlier collections in data/demand/.
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { productName, shortName } from '../state/tokens.mjs';

const UA = 'research-engine/1.0 (site owner research; low volume)';
const isAscii = (text) => /^[\x20-\x7E]+$/.test(text);
const clip = (text, n = 280) => String(text ?? '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim().slice(0, n);

// YouTube Data API quota costs (units): search.list 100, commentThreads.list 1. Daily quota 10,000.
const YT_SEARCH_UNITS = 100;
const YT_COMMENTS_UNITS = 1;

/** Search phrases to look up: focus products per market, plus English seeds. */
export function demandQueries(niche, { cards, seeds = [] }) {
  const suffixes = niche.demand?.querySuffixes ?? [''];
  const prefixes = niche.demand?.queryPrefixes ?? [];
  const max = niche.demand?.maxQueries ?? 24;
  // One list per focus product, then taken in turns, so the cap leaves every product its share
  // (the first products used to fill it on their own).
  const perProduct = (niche.focus?.products ?? []).map((productId) => {
    // Each phrasing in every market before the next phrasing, so a cut list still covers all markets.
    // Question openings ("why is my <product>") make autocomplete complete the problems people type.
    const phrasings = [...suffixes.map((suffix) => (name) => `${name}${suffix}`), ...prefixes.map((prefix) => (name) => `${prefix.trim()} ${name}`)];
    return phrasings.flatMap((phrase) => niche.markets.map((market) => ({ market: market.id, q: phrase(productName(cards, market, productId).toLowerCase()), source: `focus:${productId}` })));
  });
  // Journeys (readers in transition) take turns with the products: each phrase in every market,
  // with {product:<id>} as that product's name there.
  const perJourney = (niche.focus?.journeys ?? []).map((journey) => journey.queries.flatMap((phrase) => niche.markets.map((market) => ({
    market: market.id,
    q: phrase.replace(/\{product:([a-z0-9-]+)\}/g, (_, id) => productName(cards, market, id)).toLowerCase(),
    source: `journey:${journey.id}`,
  }))));
  const lists = [...perProduct, ...perJourney];
  const queries = [];
  for (let i = 0; lists.some((list) => i < list.length); i += 1) {
    for (const list of lists) if (i < list.length) queries.push(list[i]);
  }
  const seedQueries = [];
  for (const seed of seeds) {
    const text = seed.text.split(/[?.!(]/)[0].trim();
    if (isAscii(text)) seedQueries.push({ market: niche.markets[0].id, q: text.split(/\s+/).slice(0, 8).join(' ').toLowerCase(), source: `seed:${seed.id}` });
  }
  // Seeds are kept inside the cap (focus queries make room): a cut seed query left the seed without
  // demand data, and reusableDemand never matched, so every run collected again.
  const seen = new Set();
  const unique = (x) => !seen.has(`${x.market}:${x.q}`) && seen.add(`${x.market}:${x.q}`);
  const keptSeeds = seedQueries.filter(unique).slice(0, max);
  return [...queries.filter(unique).slice(0, max - keptSeeds.length), ...keptSeeds];
}

/**
 * Today's earlier collection, if it still fits: the same day, every focus product and every open
 * seed among its queries. The idea agent can run several times a day; demand data barely changes
 * within a day, and each collection spends search API budget, so later runs reuse it.
 * Returns { path, data } or null.
 */
export function reusableDemand(root, niche, { seeds = [], today = new Date().toISOString().slice(0, 10) } = {}) {
  const dir = join(root, 'data', 'demand');
  if (!existsSync(dir)) return null;
  for (const file of readdirSync(dir).filter((n) => n.endsWith('.json')).sort().reverse()) {
    let data;
    try {
      data = JSON.parse(readFileSync(join(dir, file), 'utf8'));
    } catch {
      continue;
    }
    if (data.date !== today) continue;
    const sources = new Set((data.queries ?? []).map((q) => q.source));
    const covers = (niche.focus?.products ?? []).every((id) => sources.has(`focus:${id}`))
      && (niche.focus?.journeys ?? []).every((journey) => sources.has(`journey:${journey.id}`))
      && seeds.every((seed) => sources.has(`seed:${seed.id}`) || !isAscii(seed.text.split(/[?.!(]/)[0].trim()));
    return covers ? { path: `data/demand/${file}`, data } : null; // only the latest of today counts
  }
  return null;
}

/** Take `count` items from `list`, starting at an offset that moves every day, so runs cover different combinations over time. */
export function rotate(list, count, today) {
  if (!list.length || count <= 0) return [];
  const day = Math.floor(Date.parse(`${today}T00:00:00Z`) / 86_400_000);
  const start = ((day * count) % list.length + list.length) % list.length;
  return Array.from({ length: Math.min(count, list.length) }, (_, i) => list[(start + i) % list.length]);
}

/**
 * Keyed-source usage this month, from earlier collections:
 * { web: community searches, youtube: units, providers: { <search provider>: requests } }.
 */
export function demandUsage(root, month = new Date().toISOString().slice(0, 7)) {
  const dir = join(root, 'data', 'demand');
  const usage = { month, web: 0, youtube: 0, providers: {} };
  if (!existsSync(dir)) return usage;
  const add = (id, n) => { if (n) usage.providers[id] = (usage.providers[id] ?? 0) + n; };
  for (const file of readdirSync(dir)) {
    if (!file.endsWith('.json')) continue;
    try {
      const data = JSON.parse(readFileSync(join(dir, file), 'utf8'));
      if (!String(data.date ?? '').startsWith(month)) continue;
      const web = data.sources?.web ?? {};
      usage.web += (web.ok ?? 0) + (web.failed ?? 0);
      if (web.byProvider) for (const [id, n] of Object.entries(web.byProvider)) add(id, n);
      else add('brave', (web.ok ?? 0) + (web.failed ?? 0)); // collections before providers were Brave only
      const questions = data.sources?.questions ?? {};
      add(questions.provider ?? 'serper', (questions.ok ?? 0) + (questions.failed ?? 0));
      usage.youtube += data.sources?.youtube?.units ?? 0;
    } catch { /* a broken file doesn't block collection */ }
  }
  return usage;
}

async function getJson(fetchImpl, url, options = {}) {
  const response = await fetchImpl(url, { ...options, headers: { 'User-Agent': UA, ...(options.headers ?? {}) }, signal: AbortSignal.timeout(10_000) });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

export async function autocomplete(fetchImpl, { q, market }) {
  const url = `https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=${market.toLowerCase()}&q=${encodeURIComponent(q)}`;
  const data = await getJson(fetchImpl, url);
  return (data?.[1] ?? []).filter((s) => s.toLowerCase() !== q.toLowerCase()).slice(0, 10);
}

const bareSite = (site) => site.replace(/^www\./, '');
const onSite = (site) => (r) => r.url && r.url.replace(/^https?:\/\/(www\.|old\.)?/, '').startsWith(bareSite(site));
const thread = ({ title, url, date, age, excerpt }) => ({ title: clip(title, 200), url, date: date ? String(date).slice(0, 10) : null, age: age ?? null, excerpt: clip(excerpt) });

/** Brave Search API: `<q> site:<site>`. */
async function braveSearch(fetchImpl, { q, site, key, country }) {
  const query = `${q} site:${site}`;
  const url = `https://api.search.brave.com/res/v1/web/search?q=${encodeURIComponent(query)}&count=10&freshness=py&country=${country.toLowerCase()}&search_lang=en&safesearch=moderate`;
  const data = await getJson(fetchImpl, url, { headers: { Accept: 'application/json', 'X-Subscription-Token': key } });
  return (data?.web?.results ?? []).filter(onSite(site))
    .map((r) => thread({ title: r.title, url: r.url, date: r.page_age, age: r.age, excerpt: [r.description, ...(r.extra_snippets ?? [])].join(' ') }));
}

/** Tavily: domain filter plus the site's path (a subreddit) as words in the query; results are re-filtered to the site. */
async function tavilySearch(fetchImpl, { q, site, key }) {
  const [domain, ...path] = bareSite(site).split('/');
  const body = { query: path.length ? `${q} ${path.join('/')}` : q, include_domains: [domain], search_depth: 'basic', max_results: 10, time_range: 'year', topic: 'general' };
  const data = await getJson(fetchImpl, 'https://api.tavily.com/search', { method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  return (data?.results ?? []).filter(onSite(site))
    .map((r) => thread({ title: r.title, url: r.url, date: r.published_date, excerpt: r.content }));
}

/** Serper (Google results): `<q> site:<site>`, past year. Google gives relative dates ("3 weeks ago"), kept as `age`. */
async function serperSearch(fetchImpl, { q, site, key, country }) {
  const body = { q: `${q} site:${site}`, gl: country.toLowerCase(), hl: 'en', num: 10, tbs: 'qdr:y' };
  const data = await getJson(fetchImpl, 'https://google.serper.dev/search', { method: 'POST', headers: { 'X-API-KEY': key, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  return (data?.organic ?? []).map((r) => ({ ...r, url: r.link })).filter(onSite(site))
    .map((r) => thread({ title: r.title, url: r.url, age: r.date ?? null, excerpt: r.snippet }));
}

/** SerpApi (serpapi.com) Google results: free plan of 250 searches a month. */
function serpapiGoogle(fetchImpl, { q, key, country, num = 10, extra = {} }) {
  const params = new URLSearchParams({ engine: 'google', q, gl: country.toLowerCase(), hl: 'en', num: String(num), api_key: key, ...extra });
  return getJson(fetchImpl, `https://serpapi.com/search.json?${params}`);
}

/** SerpApi: `<q> site:<site>`, past year. */
async function serpapiSearch(fetchImpl, { q, site, key, country }) {
  const data = await serpapiGoogle(fetchImpl, { q: `${q} site:${site}`, key, country, extra: { tbs: 'qdr:y' } });
  return (data?.organic_results ?? []).map((r) => ({ title: r.title, url: r.link, date: r.date, snippet: r.snippet })).filter(onSite(site))
    .map((r) => thread({ title: r.title, url: r.url, age: r.date ?? null, excerpt: r.snippet }));
}

/** Search providers in the order of preference niche.json gives; each needs its key in the environment. */
export const SEARCH_PROVIDERS = {
  tavily: { env: 'TAVILY_API_KEY', search: tavilySearch },
  serper: { env: 'SERPER_API_KEY', search: serperSearch },
  brave: { env: 'BRAVE_SEARCH_API_KEY', search: braveSearch },
  serpapi: { env: 'SERPAPI_API_KEY', search: serpapiSearch },
};

/** Providers of Google's "People also ask" boxes. */
export const QUESTION_PROVIDERS = ['serper', 'serpapi'];

/** One web search limited to a site. Returns search-engine metadata only. */
export async function webSearch(fetchImpl, { q, site, key, country = 'us', provider = 'brave' }) {
  return SEARCH_PROVIDERS[provider].search(fetchImpl, { q, site, key, country });
}

/** Google's "People also ask" questions and related searches for a query (Serper or SerpApi). */
export async function peopleAlsoAsk(fetchImpl, { q, key, country = 'us', provider = 'serper' }) {
  if (provider === 'serpapi') {
    const data = await serpapiGoogle(fetchImpl, { q, key, country });
    return {
      questions: (data?.related_questions ?? []).map((x) => ({ question: clip(x.question, 200), answerSnippet: clip(x.snippet), url: x.link ?? null })).filter((x) => x.question),
      related: (data?.related_searches ?? []).map((x) => clip(x.query, 120)).filter(Boolean).slice(0, 10),
    };
  }
  const data = await getJson(fetchImpl, 'https://google.serper.dev/search', { method: 'POST', headers: { 'X-API-KEY': key, 'Content-Type': 'application/json' }, body: JSON.stringify({ q, gl: country.toLowerCase(), hl: 'en', num: 10 }) });
  return {
    questions: (data?.peopleAlsoAsk ?? []).map((x) => ({ question: clip(x.question, 200), answerSnippet: clip(x.snippet), url: x.link ?? null })).filter((x) => x.question),
    related: (data?.relatedSearches ?? []).map((x) => clip(x.query, 120)).filter(Boolean).slice(0, 10),
  };
}

// Errors that mean "this provider can't serve more today" (bad key, no credit, rate limit): use the next one.
const EXHAUSTED = /HTTP (400|401|402|403|429|432|433)/;

const QUESTION = /\?|^(how|why|what|which|is|are|can|does|do|should|any|my|mine|i can't|i cant|help)\b/i;

/** Videos for a query and the question-like comments under them (YouTube Data API). */
export async function youtubeQuestions(fetchImpl, { q, key, videos = 3, comments = 50, keep = 10, country = 'US' }) {
  const api = 'https://www.googleapis.com/youtube/v3';
  const search = await getJson(fetchImpl, `${api}/search?part=snippet&type=video&order=relevance&relevanceLanguage=en&regionCode=${country}&maxResults=${videos}&q=${encodeURIComponent(q)}&key=${key}`);
  let units = YT_SEARCH_UNITS;
  const out = [];
  for (const item of search?.items ?? []) {
    const id = item.id?.videoId;
    if (!id) continue;
    const video = { title: clip(item.snippet?.title, 200), url: `https://www.youtube.com/watch?v=${id}`, date: String(item.snippet?.publishedAt ?? '').slice(0, 10) || null, channel: clip(item.snippet?.channelTitle, 100), questions: [], error: null };
    try {
      units += YT_COMMENTS_UNITS;
      const threads = await getJson(fetchImpl, `${api}/commentThreads?part=snippet&videoId=${id}&order=relevance&maxResults=${comments}&textFormat=plainText&key=${key}`);
      video.questions = (threads?.items ?? [])
        .map((t) => ({ c: t.snippet?.topLevelComment?.snippet, commentId: t.snippet?.topLevelComment?.id ?? t.id ?? null, replies: t.snippet?.totalReplyCount ?? 0 }))
        .filter(({ c }) => c?.textDisplay && QUESTION.test(c.textDisplay.trim()))
        // The commenter's display name and a link to the comment itself, so a card can cite who asked
        // and a judge can tell different people apart.
        .map(({ c, commentId, replies }) => ({
          text: clip(c.textDisplay), likes: c.likeCount ?? 0, replies, date: String(c.publishedAt ?? '').slice(0, 10) || null,
          author: clip(c.authorDisplayName, 100) || null, url: commentId ? `${video.url}&lc=${commentId}` : null,
        }))
        .sort((a, b) => b.likes - a.likes)
        .slice(0, keep);
    } catch (error) {
      video.error = error.message; // comments disabled on a video is common (403)
    }
    out.push(video);
  }
  return { videos: out, units };
}

/** Collect demand data. Never throws: failures are recorded per source. */
const ARCTIC_SHIFT = 'https://arctic-shift.photon-reddit.com/api/posts/search';
const REDDIT_FIELDS = 'id,created_utc,author,title,selftext,num_comments';

/**
 * Reddit posts from Arctic Shift: `title` searches post titles (all words), without it the newest
 * posts. Removed and deleted posts are dropped. Each post keeps its permalink, so the agent can
 * cite it, and the start of its text.
 */
export async function redditPosts(fetchImpl, { subreddit, title = null, limit = 25, after }) {
  const params = new URLSearchParams({ subreddit, sort: 'desc', limit: String(Math.min(100, limit)), fields: REDDIT_FIELDS });
  if (title) params.set('title', title);
  if (after) params.set('after', after);
  const data = await getJson(fetchImpl, `${ARCTIC_SHIFT}?${params}`);
  if (data?.error) throw new Error(`Arctic Shift: ${clip(data.error, 120)}`); // e.g. {"data":null,"error":"Timeout. Maybe slow down a bit"}
  const posts = Array.isArray(data) ? data : data?.data ?? [];
  return posts
    .filter((p) => p?.id && p.title && !/^\[(removed|deleted)\]$/.test(p.author ?? '') && !/^\[(removed|deleted)\]$/.test(p.selftext ?? ''))
    .map((p) => ({
      title: clip(p.title, 200),
      url: `https://www.reddit.com/r/${subreddit}/comments/${p.id}/`,
      date: p.created_utc ? new Date(Number(p.created_utc) * 1000).toISOString().slice(0, 10) : null,
      author: p.author ?? null,
      comments: p.num_comments ?? null,
      excerpt: clip(p.selftext, 300),
    }));
}

/**
 * Discussions from a Flarum forum's public API: the newest (q null) or a search, newest first.
 * Each keeps its thread URL (`<base>/d/<id>`, the page a reader can open), the author's username,
 * the date it was started, the reply count and the start of the opening post.
 */
export async function flarumDiscussions(fetchImpl, { base, q = null, limit = 20 }) {
  const params = new URLSearchParams({ sort: '-createdAt', 'page[limit]': String(Math.min(50, limit)), include: 'user,firstPost' });
  if (q) params.set('filter[q]', q);
  const root = base.replace(/\/+$/, '');
  const data = await getJson(fetchImpl, `${root}/api/discussions?${params}`, { headers: { Accept: 'application/vnd.api+json' } });
  if (!Array.isArray(data?.data)) throw new Error('unexpected response (no data list)');
  const included = new Map((data.included ?? []).map((x) => [`${x.type}:${x.id}`, x.attributes ?? {}]));
  return data.data
    .filter((d) => d?.id && d.attributes?.title)
    .map((d) => {
      const user = included.get(`users:${d.relationships?.user?.data?.id}`);
      const post = included.get(`posts:${d.relationships?.firstPost?.data?.id}`);
      return {
        id: String(d.id),
        title: clip(d.attributes.title, 200),
        url: `${root}/d/${d.id}`,
        date: String(d.attributes.createdAt ?? '').slice(0, 10) || null,
        author: user?.username ?? user?.displayName ?? null,
        replies: Number.isInteger(d.attributes.commentCount) ? Math.max(0, d.attributes.commentCount - 1) : null,
        excerpt: clip(post?.contentHtml ?? post?.content ?? '', 300) || null,
      };
    });
}

/** Forums with a public API (`demand.forums`): newest discussions, then a search per term. Never throws. */
async function collectForums(niche, { cards, today, fetchImpl, pauseMs }) {
  const forums = niche.demand?.forums ?? [];
  const posts = [];
  const states = {};
  for (const forum of forums) {
    const state = { ok: 0, failed: 0, discussions: 0, requests: 0, error: null, skipped: null, newest: null, failures: [], note: null };
    states[forum.id] = state;
    if (forum.enabled === false) { state.skipped = `disabled in niche.json (demand.forums ${forum.id})`; continue; }
    if (forum.type !== 'flarum') { state.skipped = `unsupported forum type ${forum.type}`; continue; }
    const market = niche.markets.find((m) => m.id === forum.market) ?? niche.markets[0];
    const after = new Date(Date.parse(`${today}T00:00:00Z`) - (forum.maxAgeDays ?? 120) * 86_400_000).toISOString().slice(0, 10);
    const skip = forum.skipTitles ? new RegExp(forum.skipTitles, 'i') : null;
    const terms = [...new Set([...(niche.focus?.products ?? []).map((id) => shortName(cards, market, id)), ...(forum.terms ?? [])])];
    const searches = [
      ...(forum.latest ? [{ q: null, limit: forum.latest }] : []),
      ...terms.map((q) => ({ q, limit: forum.perQuery ?? 10 })),
    ].slice(0, forum.maxRequests ?? 12);
    const seen = new Set();
    let failedInARow = 0;
    for (const [i, search] of searches.entries()) {
      if (i && pauseMs) await new Promise((done) => setTimeout(done, pauseMs)); // a volunteer-run forum: go slowly
      state.requests += 1;
      try {
        const found = (await flarumDiscussions(fetchImpl, { base: forum.base, ...search }))
          .filter((d) => (!d.date || d.date >= after) && !(skip && skip.test(d.title)) && !seen.has(d.id) && seen.add(d.id));
        posts.push({ forum: forum.id, market: market.id, q: search.q, discussions: found });
        state.ok += 1;
        state.discussions += found.length;
        for (const d of found) if (d.date && (!state.newest || d.date > state.newest)) state.newest = d.date;
        failedInARow = 0;
      } catch (error) {
        state.failed += 1;
        state.error = error.message;
        state.failures.push({ q: search.q, error: clip(error.message, 120) });
        failedInARow += 1;
        if (failedInARow >= 3) break; // down or refusing: stop for this collection
      }
    }
    if (!state.ok && state.failed) state.note = `${forum.id} did not answer (${state.failed} requests failed, last: ${state.error}); open its threads only if the niche guidance says they load.`;
  }
  return { posts, states };
}

export async function collectDemand(niche, { cards, seeds = [], fetchImpl = fetch, env = process.env, today = new Date().toISOString().slice(0, 10), usage = { web: 0, youtube: 0, providers: {} }, redditPauseMs = 2000, forumPauseMs = 1500 } = {}) {
  const queries = demandQueries(niche, { cards, seeds });
  const first = niche.markets[0].id;
  const englishQueries = [...new Set(queries.filter((x) => x.market === first).map((x) => x.q))];
  const result = {
    date: today,
    queries: [],
    web: [],
    questions: [],
    youtube: [],
    reddit: [],
    forums: [],
    sources: {
      autocomplete: { ok: 0, failed: 0 },
      web: { ok: 0, failed: 0, error: null, skipped: null },
      questions: { provider: null, ok: 0, failed: 0, error: null, skipped: null },
      youtube: { ok: 0, failed: 0, units: 0, error: null, skipped: null },
      reddit: { ok: 0, failed: 0, posts: 0, error: null, skipped: null, newest: null, failures: [], note: null },
      forums: {},
    },
  };

  for (const query of queries) {
    try {
      result.queries.push({ ...query, suggestions: await autocomplete(fetchImpl, query) });
      result.sources.autocomplete.ok += 1;
    } catch (error) {
      result.sources.autocomplete.failed += 1;
      result.sources.autocomplete.error = error.message;
    }
  }

  // Search providers: monthly budgets per provider, shared by every use in this collection.
  const web = niche.demand?.webSearch;
  const budgets = niche.demand?.searchBudgets ?? {};
  const used = { ...(usage.providers ?? { brave: usage.web ?? 0 }) };
  const room = (id) => Math.max(0, (budgets[id] ?? web?.monthlyMax ?? 900) - (used[id] ?? 0));
  const dead = new Set();
  const spend = (id) => { used[id] = (used[id] ?? 0) + 1; };

  // Community threads through web search.
  const webState = result.sources.web;
  webState.byProvider = {};
  const order = (web?.providers ?? Object.keys(SEARCH_PROVIDERS)).filter((id) => SEARCH_PROVIDERS[id]);
  const keyed = order.filter((id) => env[SEARCH_PROVIDERS[id].env]);
  const nextProvider = () => keyed.find((id) => !dead.has(id) && room(id) > 0);
  if (!web?.sites?.length) webState.skipped = 'no demand.webSearch.sites in niche.json';
  else if (!keyed.length) webState.skipped = `no search API key set (${order.map((id) => SEARCH_PROVIDERS[id].env).join(', ')})`;
  else {
    const pairs = englishQueries.flatMap((q) => web.sites.map((site) => ({ q, site })));
    const capacity = keyed.reduce((sum, id) => sum + room(id), 0);
    const picked = rotate(pairs, Math.min(web.maxQueries ?? 8, capacity), today);
    if (!picked.length) webState.skipped = capacity ? 'no queries' : 'monthly search budget reached for every provider';
    for (const { q, site } of picked) {
      let provider = nextProvider();
      while (provider) {
        spend(provider);
        webState.byProvider[provider] = (webState.byProvider[provider] ?? 0) + 1;
        try {
          result.web.push({ site, q, provider, results: await webSearch(fetchImpl, { q, site, key: env[SEARCH_PROVIDERS[provider].env], country: first, provider }) });
          webState.ok += 1;
          break;
        } catch (error) {
          webState.failed += 1;
          webState.error = `${provider}: ${error.message}`;
          if (!EXHAUSTED.test(error.message)) break; // a one-off failure: move on to the next query
          dead.add(provider); // out of credit or bad key: try this query with the next provider
          provider = nextProvider();
        }
      }
      if (!provider) break;
    }
  }

  // "People also ask" and related searches (Google's own question boxes): the first provider in
  // demand.peopleAlsoAsk.providers with a key, that hasn't refused and has budget left.
  const paa = niche.demand?.peopleAlsoAsk;
  const paaState = result.sources.questions;
  const paaKeyed = (paa?.providers ?? QUESTION_PROVIDERS).filter((id) => env[SEARCH_PROVIDERS[id]?.env]);
  const paaProvider = paaKeyed.find((id) => !dead.has(id) && room(id) > 0);
  if (!paa) paaState.skipped = 'no demand.peopleAlsoAsk in niche.json';
  else if (!paaKeyed.length) paaState.skipped = `no key set (${(paa.providers ?? QUESTION_PROVIDERS).map((id) => SEARCH_PROVIDERS[id].env).join(', ')})`;
  else if (!paaProvider) paaState.skipped = paaKeyed.every((id) => dead.has(id)) ? `${paaKeyed.join(', ')} refused earlier in this collection` : `monthly ${paaKeyed.join(', ')} budget reached`;
  else {
    paaState.provider = paaProvider;
    const picked = rotate(englishQueries, Math.min(paa.maxQueries ?? 4, room(paaProvider)), today);
    if (!picked.length) paaState.skipped = 'no queries';
    for (const q of picked) {
      spend(paaProvider);
      try {
        result.questions.push({ q, ...(await peopleAlsoAsk(fetchImpl, { q, key: env[SEARCH_PROVIDERS[paaProvider].env], country: first, provider: paaProvider })) });
        paaState.ok += 1;
      } catch (error) {
        paaState.failed += 1;
        paaState.error = error.message;
        if (EXHAUSTED.test(error.message)) break;
      }
    }
  }

  // YouTube videos and the questions in their comments.
  const yt = niche.demand?.youtube;
  const ytState = result.sources.youtube;
  if (!yt) ytState.skipped = 'no demand.youtube in niche.json';
  else if (!env.YOUTUBE_API_KEY) ytState.skipped = 'YOUTUBE_API_KEY not set';
  else {
    const perSearch = YT_SEARCH_UNITS + (yt.videosPerSearch ?? 3) * YT_COMMENTS_UNITS;
    const room = Math.max(0, (yt.monthlyUnits ?? 60_000) - (usage.youtube ?? 0));
    const count = Math.min(yt.maxSearches ?? 3, Math.floor(room / perSearch));
    const picked = rotate(englishQueries, count, today);
    if (!picked.length) ytState.skipped = room >= perSearch ? 'no queries' : 'monthly budget reached';
    for (const q of picked) {
      try {
        const { videos, units } = await youtubeQuestions(fetchImpl, { q, key: env.YOUTUBE_API_KEY, videos: yt.videosPerSearch ?? 3, comments: yt.commentsPerVideo ?? 50, country: first });
        result.youtube.push({ q, videos });
        ytState.units += units;
        ytState.ok += 1;
      } catch (error) {
        ytState.units += YT_SEARCH_UNITS;
        ytState.failed += 1;
        ytState.error = error.message;
        if (/HTTP (400|401|403)/.test(error.message)) break; // bad key or quota exceeded: stop
      }
    }
  }

  // Reddit: the newest posts in each subreddit, then a title search per focus product. No key.
  const rd = niche.demand?.reddit;
  const rdState = result.sources.reddit;
  if (rd?.enabled === false) rdState.skipped = 'disabled in niche.json (demand.reddit.enabled: false)';
  else if (!rd?.subreddits?.length) rdState.skipped = 'no demand.reddit.subreddits in niche.json';
  else {
    const after = new Date(Date.parse(`${today}T00:00:00Z`) - (rd.maxAgeDays ?? 60) * 86_400_000).toISOString().slice(0, 10);
    const terms = [...new Set((niche.focus?.products ?? []).map((id) => shortName(cards, niche.markets[0], id)))];
    // The newest posts first: title searches are slower on the archive and time out more often.
    const searches = [
      ...(rd.latest ? rd.subreddits.map((subreddit) => ({ subreddit, title: null, limit: rd.latest })) : []),
      ...rd.subreddits.flatMap((subreddit) => terms.map((title) => ({ subreddit, title, limit: rd.perProduct ?? 10 }))),
    ];
    const seen = new Set();
    const noTitleSearch = new Set(); // subreddits whose title search the archive refused (HTTP 422) in this collection
    let failedInARow = 0;
    for (const [i, search] of searches.entries()) {
      if (search.title && noTitleSearch.has(search.subreddit)) continue;
      if (i && redditPauseMs) await new Promise((done) => setTimeout(done, redditPauseMs)); // a free archive: one request every 2 seconds
      try {
        const posts = (await redditPosts(fetchImpl, { ...search, after })).filter((p) => !seen.has(p.url) && seen.add(p.url));
        result.reddit.push({ subreddit: search.subreddit, q: search.title, posts });
        rdState.ok += 1;
        rdState.posts += posts.length;
        for (const p of posts) if (p.date && (!rdState.newest || p.date > rdState.newest)) rdState.newest = p.date;
        failedInARow = 0;
      } catch (error) {
        rdState.failed += 1;
        rdState.error = error.message;
        rdState.failures.push({ subreddit: search.subreddit, q: search.title, error: clip(error.message, 120) });
        // 422 is a refusal of this kind of search (keyword search on a very active subreddit), not an outage.
        if (search.title && /HTTP 422/.test(error.message)) { noTitleSearch.add(search.subreddit); continue; }
        failedInARow += 1;
        if (failedInARow >= 3) break; // the archive is down or refusing: stop for this collection
      }
    }
    // Tell the agent what the archive is worth this time, so it doesn't spend its run on it.
    const ageDays = rdState.newest ? Math.round((Date.parse(`${today}T00:00:00Z`) - Date.parse(`${rdState.newest}T00:00:00Z`)) / 86_400_000) : null;
    if (!rdState.ok && rdState.failed) {
      rdState.note = `The Reddit archive did not answer (${rdState.failed} of ${rdState.failed} requests failed, last: ${rdState.error}). Don't open arctic-shift URLs in this run; use the other sites in the niche guidance.`;
    } else if (ageDays !== null && ageDays > (rd.staleDays ?? 3)) {
      rdState.note = `The newest Reddit post the archive returned is from ${rdState.newest}, ${ageDays} days before today: the archive has stopped collecting new posts, so questions from the last ${ageDays} days are missing. Look for recent questions on the other sites in the niche guidance.`;
    }
  }

  // Forums with a public API: dated owner questions, no key.
  const forums = await collectForums(niche, { cards, today, fetchImpl, pauseMs: forumPauseMs });
  result.forums = forums.posts;
  result.sources.forums = forums.states;
  return result;
}
