import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { collectDemand, demandQueries, demandUsage, reusableDemand, rotate } from '../demand/collect.mjs';

const niche = {
  markets: [{ id: 'US' }, { id: 'GB' }],
  focus: { products: ['m'], why: 'x' },
  demand: {
    querySuffixes: ['', ' problems'],
    maxQueries: 10,
    webSearch: { sites: ['forum.example', 'reddit.com/r/x'], maxQueries: 3, monthlyMax: 10 },
    youtube: { maxSearches: 1, videosPerSearch: 2, commentsPerVideo: 20 },
  },
};
const cards = new Map([['m', { card: { name: 'M', variants: [{ markets: ['US'], name: 'Brand M' }, { markets: ['GB'], name: 'Other M' }] } }]]);
const keys = { BRAVE_SEARCH_API_KEY: 'b', YOUTUBE_API_KEY: 'y' };

const fakeFetch = (calls = []) => async (url, options = {}) => {
  calls.push({ url, headers: options.headers ?? {} });
  const ok = (body) => ({ ok: true, json: async () => body });
  if (url.includes('suggestqueries')) return ok(['q', ['brand m grinder setting', 'brand m sour']]);
  if (url.includes('api.search.brave.com')) {
    const site = decodeURIComponent(url).match(/site:(\S+?)(&|$)/)[1];
    return ok({ web: { results: [
      { title: 'Shots <strong>too fast</strong>?', url: `https://www.${site}/t/1`, description: 'help', page_age: '2026-10-02T10:00:00', age: '1 month ago' },
      { title: 'Unrelated', url: 'https://elsewhere.example/a', description: 'x' },
    ] } });
  }
  if (url.includes('/youtube/v3/search')) return ok({ items: [{ id: { videoId: 'v1' }, snippet: { title: 'Dial in', publishedAt: '2026-01-05T00:00:00Z', channelTitle: 'C' } }, { id: { videoId: 'v2' }, snippet: { title: 'Clean', publishedAt: '2026-02-01T00:00:00Z' } }] });
  if (url.includes('commentThreads') && url.includes('videoId=v1')) {
    return ok({ items: [
      { snippet: { topLevelComment: { snippet: { textDisplay: 'Great video!', likeCount: 99 } } } },
      { id: 't2', snippet: { totalReplyCount: 2, topLevelComment: { id: 'c2', snippet: { textDisplay: 'Why is my shot sour at grind 5?', likeCount: 3, publishedAt: '2026-03-01T00:00:00Z', authorDisplayName: '@sourshots' } } } },
      { snippet: { topLevelComment: { snippet: { textDisplay: 'How often should I descale', likeCount: 8 } } } },
    ] });
  }
  return { ok: false, status: 403 };
};

test('queries come from focus products per market and English seeds', () => {
  const q = demandQueries(niche, { cards, seeds: [{ id: 's1', text: 'Which grinder should I buy? (more)' }, { id: 's2', text: 'איזה מטחנה' }] });
  assert.deepEqual(q.map((x) => `${x.market}:${x.q}`), ['US:brand m', 'GB:other m', 'US:brand m problems', 'GB:other m problems', 'US:which grinder should i buy']);
});

test('a capped query list still covers every focus product and every market', () => {
  const two = { ...niche, focus: { ...niche.focus, products: [niche.focus.products[0], niche.focus.products[0] + '-b'] }, demand: { ...niche.demand, maxQueries: 4 } };
  const q = demandQueries(two, { cards });
  assert.deepEqual(new Set(q.map((x) => x.source)).size, 2, 'both products');
  assert.deepEqual(new Set(q.map((x) => x.market)).size, 2, 'both markets');
});

test('a full cap still keeps every English seed, so today\'s collection can be reused', () => {
  const full = { ...niche, demand: { ...niche.demand, querySuffixes: ['', ' problems', ' tips'], maxQueries: 4 } };
  const seeds = [{ id: 's1', text: 'Which grinder should I buy?', status: 'open' }];
  const q = demandQueries(full, { cards, seeds });
  assert.equal(q.length, 4);
  assert.ok(q.some((x) => x.source === 'seed:s1'), 'the seed query survives the cap');
  assert.ok(q.some((x) => x.source === 'focus:m'), 'focus queries keep the rest');
  const root = mkdtempSync(join(tmpdir(), 'demand-reuse-'));
  mkdirSync(join(root, 'data', 'demand'), { recursive: true });
  writeFileSync(join(root, 'data', 'demand', '2026-12-07T05-06-23-222Z.json'), JSON.stringify({ date: '2026-12-07', queries: q }));
  assert.ok(reusableDemand(root, full, { seeds, today: '2026-12-07' }), 'a later run the same day reuses it');
});

test('journeys take turns with the products, per market, with product names resolved', () => {
  const withJourney = { ...niche, demand: { ...niche.demand, querySuffixes: [''], maxQueries: 6 }, focus: { ...niche.focus, journeys: [
    { id: 'j1', reader: 'r', decision: 'd', queries: ['upgrade from pods', 'grinder for {product:m}', 'third phrase'] },
  ] } };
  const q = demandQueries(withJourney, { cards });
  assert.deepEqual(q.map((x) => `${x.source} ${x.market}:${x.q}`), [
    'focus:m US:brand m', 'journey:j1 US:upgrade from pods',
    'focus:m GB:other m', 'journey:j1 GB:upgrade from pods',
    'journey:j1 US:grinder for brand m', 'journey:j1 GB:grinder for other m',
  ]);
});

test('today\'s collection is reused only when it covers every journey', () => {
  const withJourney = { ...niche, focus: { ...niche.focus, journeys: [{ id: 'j1', reader: 'r', decision: 'd', queries: ['upgrade from pods'] }] } };
  const root = mkdtempSync(join(tmpdir(), 'demand-journey-'));
  mkdirSync(join(root, 'data', 'demand'), { recursive: true });
  writeFileSync(join(root, 'data', 'demand', '2026-12-13T05-06-23-222Z.json'), JSON.stringify({ date: '2026-12-13', queries: demandQueries(niche, { cards }) }));
  assert.equal(reusableDemand(root, withJourney, { today: '2026-12-13' }), null, 'a collection from before the journey was added');
  writeFileSync(join(root, 'data', 'demand', '2026-12-13T06-06-23-222Z.json'), JSON.stringify({ date: '2026-12-13', queries: demandQueries(withJourney, { cards }) }));
  assert.ok(reusableDemand(root, withJourney, { today: '2026-12-13' }));
});

test('rotate moves through the list day by day and never repeats within a run', () => {
  const list = ['a', 'b', 'c', 'd', 'e'];
  const day1 = rotate(list, 2, '2026-11-25');
  const day2 = rotate(list, 2, '2026-11-26');
  assert.equal(new Set(day1).size, 2);
  assert.notDeepEqual(day1, day2);
  assert.deepEqual(rotate(list, 9, '2026-11-25').length, 5);
  assert.deepEqual(rotate([], 3, '2026-11-25'), []);
});

test('collects autocomplete, community threads through web search, and YouTube questions', async () => {
  const calls = [];
  const result = await collectDemand(niche, { cards, fetchImpl: fakeFetch(calls), env: keys, today: '2026-11-25' });
  assert.equal(result.sources.autocomplete.ok, 4);
  assert.equal(result.queries[0].suggestions[0], 'brand m grinder setting');

  assert.equal(result.sources.web.ok, 3);
  assert.equal(result.web.length, 3);
  const thread = result.web[0].results[0];
  assert.equal(thread.title, 'Shots too fast?', 'HTML stripped');
  assert.equal(thread.date, '2026-10-02');
  assert.equal(result.web[0].results.length, 1, 'results off the site are dropped');
  const brave = calls.find((c) => c.url.includes('api.search.brave.com'));
  assert.equal(brave.headers['X-Subscription-Token'], 'b');
  assert.ok(!calls.some((c) => /reddit\.com|forum\.example/.test(new URL(c.url).host)), 'community sites are never fetched');

  assert.equal(result.sources.youtube.ok, 1);
  assert.equal(result.sources.youtube.units, 102);
  const [v1, v2] = result.youtube[0].videos;
  assert.deepEqual(v1.questions.map((x) => x.text), ['How often should I descale', 'Why is my shot sour at grind 5?'], 'questions only, most liked first');
  const sour = v1.questions.find((x) => x.text.startsWith('Why'));
  assert.equal(sour.author, '@sourshots', 'the commenter is kept');
  assert.equal(sour.url, 'https://www.youtube.com/watch?v=v1&lc=c2', 'a link to the comment itself');
  assert.equal(sour.replies, 2);
  assert.equal(v1.questions.find((x) => x.text.startsWith('How')).author, null, 'no name given: null');
  assert.match(v2.error, /403/, 'comments disabled is recorded, not fatal');
});

test('keyed sources are skipped without keys, stop on auth errors, and respect the monthly budget', async () => {
  const none = await collectDemand(niche, { cards, fetchImpl: fakeFetch(), env: {}, today: '2026-11-25' });
  assert.match(none.sources.web.skipped, /BRAVE_SEARCH_API_KEY/);
  assert.match(none.sources.youtube.skipped, /YOUTUBE_API_KEY/);

  const denied = await collectDemand(niche, { cards, fetchImpl: async (url) => (url.includes('suggestqueries') ? { ok: true, json: async () => ['q', []] } : { ok: false, status: 401 }), env: keys, today: '2026-11-25' });
  assert.equal(denied.sources.web.failed, 1, 'stops after the first auth error');
  assert.equal(denied.sources.youtube.failed, 1);

  const spent = await collectDemand(niche, { cards, fetchImpl: fakeFetch(), env: keys, today: '2026-11-25', usage: { web: 9, youtube: 59_950 } });
  assert.equal(spent.sources.web.ok, 1, 'only what is left of the monthly budget');
  assert.match(spent.sources.youtube.skipped, /budget/);
});

test('demandUsage counts this month\'s keyed searches from earlier collections', () => {
  const root = mkdtempSync(join(tmpdir(), 'demand-'));
  mkdirSync(join(root, 'data', 'demand'), { recursive: true });
  writeFileSync(join(root, 'data', 'demand', 'a.json'), JSON.stringify({ date: '2026-11-02', sources: { web: { ok: 5, failed: 1 }, youtube: { units: 303 } } }));
  writeFileSync(join(root, 'data', 'demand', 'b.json'), JSON.stringify({ date: '2026-10-30', sources: { web: { ok: 7 } } }));
  writeFileSync(join(root, 'data', 'demand', 'c.json'), 'not json');
  writeFileSync(join(root, 'data', 'demand', 'd.json'), JSON.stringify({ date: '2026-11-03', sources: { web: { ok: 3, failed: 1, byProvider: { tavily: 3, serper: 1 } }, questions: { provider: 'serper', ok: 4, failed: 0 } } }));
  assert.deepEqual(demandUsage(root, '2026-11'), { month: '2026-11', web: 10, youtube: 303, providers: { brave: 6, tavily: 3, serper: 5 } });
  assert.deepEqual(demandUsage(join(root, 'missing'), '2026-11'), { month: '2026-11', web: 0, youtube: 0, providers: {} });
});

test('question prefixes ask autocomplete how people start a problem', () => {
  const q = demandQueries({ ...niche, demand: { ...niche.demand, querySuffixes: [''], queryPrefixes: ['why is my '], maxQueries: 10 } }, { cards });
  assert.deepEqual(q.map((x) => `${x.market}:${x.q}`), ['US:brand m', 'GB:other m', 'US:why is my brand m', 'GB:why is my other m']);
});

const providerNiche = {
  ...niche,
  demand: {
    ...niche.demand,
    webSearch: { sites: ['forum.example', 'reddit.com/r/x'], maxQueries: 4, providers: ['tavily', 'serper', 'brave'] },
    searchBudgets: { tavily: 2, serper: 10, brave: 10 },
    peopleAlsoAsk: { maxQueries: 2 },
  },
};

function providerFetch(calls, { tavilyStatus } = {}) {
  return async (url, options = {}) => {
    const body = options.body ? JSON.parse(options.body) : null;
    calls.push({ url, headers: options.headers ?? {}, body });
    const ok = (data) => ({ ok: true, json: async () => data });
    if (url.includes('suggestqueries')) return ok(['q', []]);
    if (url.includes('api.tavily.com')) {
      if (tavilyStatus) return { ok: false, status: tavilyStatus };
      const domain = body.include_domains[0];
      return ok({ results: [{ title: 'Grind <b>help</b>', url: `https://${domain}/r/x/comments/1`, content: 'sour shots', published_date: '2026-09-01T00:00:00Z' }, { title: 'Other sub', url: `https://${domain}/r/y/2`, content: 'x' }] });
    }
    if (url.includes('google.serper.dev')) {
      if (body.q.includes('site:')) {
        const site = body.q.split('site:')[1];
        return ok({ organic: [{ title: 'Thread', link: `https://www.${site}/t/9`, snippet: 'channeling', date: '3 weeks ago' }] });
      }
      return ok({ peopleAlsoAsk: [{ question: 'Why is my espresso sour?', snippet: 'Under-extracted', link: 'https://a.example/x' }], relatedSearches: [{ query: 'brand m sour shots' }] });
    }
    return { ok: false, status: 403 };
  };
}

test('web search uses the first provider with a key and budget, then falls back; Serper adds People also ask', async () => {
  const calls = [];
  const env = { TAVILY_API_KEY: 't', SERPER_API_KEY: 's' };
  const result = await collectDemand(providerNiche, { cards, fetchImpl: providerFetch(calls), env, today: '2026-11-25' });
  assert.equal(result.sources.web.ok, 4);
  assert.deepEqual(result.sources.web.byProvider, { tavily: 2, serper: 2 }, 'tavily until its budget is used, then serper');
  const tavily = calls.find((c) => c.url.includes('tavily'));
  assert.equal(tavily.headers.Authorization, 'Bearer t');
  const redditTavily = result.web.find((w) => w.provider === 'tavily' && w.site === 'reddit.com/r/x');
  if (redditTavily) assert.deepEqual(redditTavily.results.map((r) => r.url), ['https://reddit.com/r/x/comments/1'], 'only the subreddit asked for');
  const serperThread = result.web.find((w) => w.provider === 'serper').results[0];
  assert.deepEqual([serperThread.date, serperThread.age], [null, '3 weeks ago']);

  assert.equal(result.sources.questions.ok, 2);
  assert.equal(result.questions[0].questions[0].question, 'Why is my espresso sour?');
  assert.deepEqual(result.questions[0].related, ['brand m sour shots']);
  assert.ok(!calls.some((c) => /reddit\.com|forum\.example/.test(new URL(c.url).host)), 'community sites are never fetched');
});

test('a provider out of credit hands the same query to the next one', async () => {
  const calls = [];
  const env = { TAVILY_API_KEY: 't', SERPER_API_KEY: 's' };
  const result = await collectDemand({ ...providerNiche, demand: { ...providerNiche.demand, peopleAlsoAsk: undefined } }, { cards, fetchImpl: providerFetch(calls, { tavilyStatus: 432 }), env, today: '2026-11-25' });
  assert.equal(calls.filter((c) => c.url.includes('tavily')).length, 1, 'tavily is not asked again after refusing');
  assert.equal(result.sources.web.ok, 4);
  assert.equal(result.sources.web.failed, 1);
  assert.match(result.sources.web.error, /tavily: HTTP 432/);
  assert.match(result.sources.questions.skipped, /peopleAlsoAsk/);
});

test('budgets come from earlier collections this month', async () => {
  const env = { TAVILY_API_KEY: 't', SERPER_API_KEY: 's' };
  const spent = await collectDemand(providerNiche, { cards, fetchImpl: providerFetch([]), env, today: '2026-11-25', usage: { web: 0, youtube: 0, providers: { tavily: 2, serper: 10 } } });
  assert.match(spent.sources.web.skipped, /budget reached/);
  assert.match(spent.sources.questions.skipped, /serper budget/);
});

test('People also ask through SerpApi when only its key is set, counted against its own budget', async () => {
  const calls = [];
  const fetchImpl = async (url, options = {}) => {
    calls.push(url);
    if (url.includes('suggestqueries')) return { ok: true, json: async () => ['q', []] };
    if (url.startsWith('https://serpapi.com/search.json')) {
      return { ok: true, json: async () => ({ related_questions: [{ question: 'Why is my espresso sour?', snippet: 'Grind finer.', link: 'https://a.example/x' }], related_searches: [{ query: 'brand m sour shots' }] }) };
    }
    return { ok: false, status: 403 };
  };
  const paaOnly = { ...providerNiche, demand: { ...providerNiche.demand, webSearch: undefined, searchBudgets: { serpapi: 3 }, peopleAlsoAsk: { maxQueries: 2 } } };
  const result = await collectDemand(paaOnly, { cards, fetchImpl, env: { SERPAPI_API_KEY: 'k' }, today: '2026-11-25' });
  assert.equal(result.sources.questions.provider, 'serpapi');
  assert.equal(result.sources.questions.ok, 2);
  assert.equal(result.questions[0].questions[0].question, 'Why is my espresso sour?');
  assert.deepEqual(result.questions[0].related, ['brand m sour shots']);
  const url = new URL(calls.find((c) => c.includes('serpapi')));
  assert.deepEqual([url.searchParams.get('engine'), url.searchParams.get('api_key'), url.searchParams.get('gl')], ['google', 'k', 'us']);
  const spent = await collectDemand(paaOnly, { cards, fetchImpl, env: { SERPAPI_API_KEY: 'k' }, today: '2026-11-25', usage: { web: 0, youtube: 0, providers: { serpapi: 3 } } });
  assert.match(spent.sources.questions.skipped, /serpapi budget reached/);
  const none = await collectDemand(paaOnly, { cards, fetchImpl, env: {}, today: '2026-11-25' });
  assert.match(none.sources.questions.skipped, /SERPER_API_KEY, SERPAPI_API_KEY/);
});

test('Reddit posts come from Arctic Shift: newest per subreddit, then a title search per focus product', async () => {
  const calls = [];
  const withReddit = { ...niche, demand: { ...niche.demand, reddit: { subreddits: ['x', 'y'], latest: 5, perProduct: 3, maxAgeDays: 30 } } };
  const fetchImpl = async (url, options) => {
    if (url.includes('arctic-shift')) {
      calls.push(new URL(url));
      return { ok: true, json: async () => ({ data: [
        { id: 'a1', created_utc: 1765497600, author: 'owner1', title: 'Why is my <b>M</b> shot sour?', selftext: 'Grind 8, 18 g in.', num_comments: 4, subreddit: new URL(url).searchParams.get('subreddit') },
        { id: 'a2', created_utc: 1765497600, author: '[deleted]', title: 'Gone', selftext: '' },
        { id: 'a3', created_utc: 1765497600, author: 'owner2', title: 'Removed body', selftext: '[removed]' },
      ] }) };
    }
    return fakeFetch()(url, options);
  };
  const result = await collectDemand(withReddit, { cards, fetchImpl, env: {}, today: '2026-12-18', redditPauseMs: 0 });
  assert.equal(result.sources.reddit.ok, 4, 'newest posts and one product search, in each subreddit');
  assert.deepEqual(calls.map((u) => [u.searchParams.get('subreddit'), u.searchParams.get('title'), u.searchParams.get('limit')]), [['x', null, '5'], ['y', null, '5'], ['x', 'M', '3'], ['y', 'M', '3']], 'newest posts first');
  assert.equal(calls[0].searchParams.get('after'), '2026-11-18');
  const [post] = result.reddit[0].posts;
  assert.deepEqual(post, { title: 'Why is my M shot sour?', url: 'https://www.reddit.com/r/x/comments/a1/', date: '2025-12-12', author: 'owner1', comments: 4, excerpt: 'Grind 8, 18 g in.' });
  assert.equal(result.reddit[0].posts.length, 1, 'deleted and removed posts are dropped');
  assert.equal(result.reddit[2].posts.length, 0, 'a post already seen in this collection is not repeated');
  assert.equal(result.sources.reddit.posts, 2);
  assert.equal(result.sources.reddit.newest, '2025-12-12');
  assert.match(result.sources.reddit.note, /stopped collecting new posts/, 'an archive whose newest post is old says so');

  const down = await collectDemand(withReddit, { cards, fetchImpl: async (url) => (url.includes('suggestqueries') ? { ok: true, json: async () => ['q', []] } : { ok: true, json: async () => ({ data: null, error: 'Timeout. Maybe slow down a bit' }) }), env: {}, today: '2026-12-18', redditPauseMs: 0 });
  assert.equal(down.sources.reddit.failed, 3, 'stops after three failures in a row');
  assert.match(down.sources.reddit.error, /Timeout/);
  assert.equal(down.sources.reddit.failures.length, 3, 'each failed request is recorded');
  assert.match(down.sources.reddit.note, /did not answer.*Don't open arctic-shift URLs/, 'the agent is told not to spend its run on the archive');
  assert.match((await collectDemand(niche, { cards, fetchImpl: fakeFetch(), env: {}, today: '2026-12-18' })).sources.reddit.skipped, /demand\.reddit/);
});

test('Reddit: a refused title search (HTTP 422) skips that subreddit\'s title searches, without stopping the rest', async () => {
  const calls = [];
  const withReddit = { ...niche, focus: { ...niche.focus, products: [...(niche.focus?.products ?? []), ...(niche.focus?.products ?? [])] }, demand: { ...niche.demand, reddit: { subreddits: ['busy', 'quiet'], latest: 5, perProduct: 3, maxAgeDays: 30 } } };
  const fetchImpl = async (url, options) => {
    if (!url.includes('arctic-shift')) return fakeFetch()(url, options);
    const u = new URL(url);
    calls.push([u.searchParams.get('subreddit'), u.searchParams.get('title')]);
    if (u.searchParams.get('subreddit') === 'busy' && u.searchParams.get('title')) return { ok: false, status: 422, json: async () => ({}) };
    return { ok: true, json: async () => ({ data: [{ id: `p-${calls.length}`, created_utc: Date.parse('2026-12-17T10:00:00Z') / 1000, author: 'owner', title: 'Question', selftext: 'text' }] }) };
  };
  const result = await collectDemand(withReddit, { cards, fetchImpl, env: {}, today: '2026-12-18', redditPauseMs: 0 });
  const busyTitles = calls.filter(([sub, title]) => sub === 'busy' && title);
  assert.equal(busyTitles.length, 1, 'one refused title search, then none for that subreddit');
  assert.ok(calls.some(([sub, title]) => sub === 'quiet' && title), 'the other subreddit is still searched');
  assert.equal(result.sources.reddit.failed, 1);
  assert.deepEqual(result.sources.reddit.failures[0], { subreddit: 'busy', q: busyTitles[0][1], error: 'HTTP 422' });
  assert.equal(result.sources.reddit.newest, '2026-12-17');
  assert.equal(result.sources.reddit.note, null, 'a fresh archive needs no note');
});

test('Reddit switched off in niche.json makes no request and says why', async () => {
  const calls = [];
  const off = { ...niche, demand: { ...niche.demand, reddit: { enabled: false, subreddits: ['x'], latest: 5 } } };
  const result = await collectDemand(off, { cards, fetchImpl: fakeFetch(calls), env: {}, today: '2026-12-23', redditPauseMs: 0 });
  assert.match(result.sources.reddit.skipped, /disabled/);
  assert.equal(result.sources.reddit.ok + result.sources.reddit.failed, 0);
  assert.ok(!calls.some((c) => c.url.includes('arctic-shift')), 'no archive request');
});

const flarumPage = (ids, { date = '2026-12-01T10:00:00+00:00' } = {}) => ({
  data: ids.map((id) => ({
    type: 'discussions', id: String(id),
    attributes: { title: id === 3 ? 'For Sale: Grinder, collection only' : `Why is my M ${id} sour?`, createdAt: id === 4 ? '2025-01-01T00:00:00+00:00' : date, commentCount: 5 },
    relationships: { user: { data: { type: 'users', id: `u${id}` } }, firstPost: { data: { type: 'posts', id: `p${id}` } } },
  })),
  included: ids.flatMap((id) => [
    { type: 'users', id: `u${id}`, attributes: { username: `owner${id}`, displayName: `Owner ${id}` } },
    { type: 'posts', id: `p${id}`, attributes: { contentHtml: `<p>Grind <b>${id}</b>, 18 g in.</p>` } },
  ]),
});

test('forum source: newest discussions, then a search per focus product and term, with author, date and thread URL', async () => {
  const withForum = { ...niche, demand: { ...niche.demand, forums: [{ id: 'f', type: 'flarum', base: 'https://forum.example', market: 'GB', latest: 5, perQuery: 3, terms: ['Brand'], maxAgeDays: 90, maxRequests: 10, skipTitles: 'for sale' }] } };
  const calls = [];
  const fetchImpl = async (url, options) => {
    if (url.includes('suggestqueries')) return { ok: true, json: async () => ['q', []] };
    const u = new URL(url);
    calls.push({ q: u.searchParams.get('filter[q]'), limit: u.searchParams.get('page[limit]'), sort: u.searchParams.get('sort'), accept: options?.headers?.Accept });
    return { ok: true, json: async () => flarumPage(u.searchParams.get('filter[q]') ? [1, 2] : [1, 3, 4]) };
  };
  const result = await collectDemand(withForum, { cards, fetchImpl, env: {}, today: '2026-12-23', redditPauseMs: 0, forumPauseMs: 0 });
  assert.deepEqual(calls.map((c) => [c.q, c.limit]), [[null, '5'], ['M', '3'], ['Brand', '3']], 'newest first, then the product by its short name, then the terms');
  assert.ok(calls.every((c) => c.sort === '-createdAt'));
  const st = result.sources.forums.f;
  assert.equal(st.ok, 3);
  assert.equal(st.requests, 3);
  assert.equal(st.newest, '2026-12-01');
  assert.deepEqual(result.forums[0].discussions, [{ id: '1', title: 'Why is my M 1 sour?', url: 'https://forum.example/d/1', date: '2026-12-01', author: 'owner1', replies: 4, excerpt: 'Grind 1, 18 g in.' }], 'sale listings and old threads are dropped');
  assert.deepEqual(result.forums[1].discussions.map((d) => d.id), ['2'], 'a thread already seen in this collection is not repeated');
  assert.equal(st.discussions, 2);
});

test('forum source: the request cap holds, failures are recorded and three in a row stop it', async () => {
  const capped = { ...niche, demand: { ...niche.demand, forums: [{ id: 'f', type: 'flarum', base: 'https://forum.example', market: 'US', latest: 5, terms: ['a', 'b', 'c', 'd'], maxRequests: 2 }] } };
  let n = 0;
  const okFetch = async (url) => (url.includes('suggestqueries') ? { ok: true, json: async () => ['q', []] } : (n += 1, { ok: true, json: async () => flarumPage([1]) }));
  const capResult = await collectDemand(capped, { cards, fetchImpl: okFetch, env: {}, today: '2026-12-23', forumPauseMs: 0 });
  assert.equal(n, 2, 'never more than maxRequests');
  assert.equal(capResult.sources.forums.f.requests, 2);

  const down = { ...capped, demand: { ...capped.demand, forums: [{ ...capped.demand.forums[0], maxRequests: 10 }] } };
  const failFetch = async (url) => (url.includes('suggestqueries') ? { ok: true, json: async () => ['q', []] } : { ok: false, status: 503 });
  const result = await collectDemand(down, { cards, fetchImpl: failFetch, env: {}, today: '2026-12-23', forumPauseMs: 0 });
  const st = result.sources.forums.f;
  assert.equal(st.failed, 3, 'stops after three failures in a row');
  assert.equal(st.failures.length, 3);
  assert.match(st.error, /HTTP 503/);
  assert.match(st.note, /did not answer/);

  const off = await collectDemand({ ...niche, demand: { ...niche.demand, forums: [{ ...capped.demand.forums[0], enabled: false }] } }, { cards, fetchImpl: failFetch, env: {}, today: '2026-12-23', forumPauseMs: 0 });
  assert.match(off.sources.forums.f.skipped, /disabled/);
  assert.deepEqual((await collectDemand(niche, { cards, fetchImpl: failFetch, env: {}, today: '2026-12-23' })).sources.forums, {}, 'no forums configured: nothing to report');
});
