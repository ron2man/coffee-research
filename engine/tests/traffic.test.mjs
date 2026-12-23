import test from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { TRAFFIC_DIR, readerQueries, readersSummary, trafficSnapshot, writeTrafficSnapshots } from '../report/traffic.mjs';

const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const key = { client_email: 'bot@p.iam.gserviceaccount.com', private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }) };
const env = { GOOGLE_SERVICE_ACCOUNT_JSON: JSON.stringify(key) };
const reporting = { ga4Property: '123', searchConsoleSite: 'sc-domain:example.com', lagDays: 3 };

function fakeGoogle({ gscStatus = 200, gaStatus = 200 } = {}) {
  const calls = [];
  const fetchImpl = async (url, options = {}) => {
    calls.push({ url, body: options.body ? (typeof options.body === 'string' ? options.body : String(options.body)) : null });
    if (url.includes('oauth2')) return { ok: true, json: async () => ({ access_token: 't' }) };
    if (url.includes('analyticsdata')) {
      if (gaStatus !== 200) return { ok: false, status: gaStatus, json: async () => ({ error: { message: 'no access' } }) };
      const dims = JSON.parse(options.body).dimensions[0].name;
      const rows = {
        pagePath: [['/en-us/guides/a-guide/', ['10', '7', '5', '300']], ['/en-gb/guides/a-guide/', ['4', '3', '2', '100']], ['/en-us/', ['6', '5', '1', '20']]],
        sessionDefaultChannelGroup: [['Organic Search', ['5', '4']], ['Direct', ['9', '8']]],
        eventName: [['page_view', ['20']], ['tool_complete', ['3']]],
      }[dims];
      return { ok: true, json: async () => ({ rows: rows.map(([d, m]) => ({ dimensionValues: [{ value: d }], metricValues: m.map((value) => ({ value })) })) }) };
    }
    if (url.includes('searchAnalytics')) {
      if (gscStatus !== 200) return { ok: false, status: gscStatus, json: async () => ({ error: { message: 'User does not have sufficient permission' } }) };
      // By page the totals include rare queries that Google leaves out of the page × query table.
      if (JSON.parse(options.body).dimensions.length === 1) return { ok: true, json: async () => ({ rows: [{ keys: ['https://example.com/en-us/guides/a-guide/'], clicks: 5, impressions: 60, position: 9 }] }) };
      return { ok: true, json: async () => ({ rows: [{ keys: ['https://example.com/en-us/guides/a-guide/', 'why is my shot sour'], clicks: 2, impressions: 40, position: 8.2 }] }) };
    }
    return { ok: false, status: 404, json: async () => ({}) };
  };
  return { calls, fetchImpl };
}

test('a snapshot has GA4 pages, channels and events, and Search Console page × query rows', async () => {
  const { fetchImpl, calls } = fakeGoogle();
  const s = await trafficSnapshot({ key, reporting, date: '2026-11-26', fetchImpl });
  assert.equal(s.ga4.pages[0].views, 10);
  assert.deepEqual(s.ga4.channels.map((c) => c.channel), ['Organic Search', 'Direct']);
  assert.equal(s.ga4.events.tool_complete, 3);
  assert.equal(s.searchConsole.rows[0].query, 'why is my shot sour');
  assert.equal(s.errors, undefined);
  assert.ok(calls.some((c) => c.url.endsWith('/properties/123:runReport')));
  assert.ok(calls.some((c) => c.url.includes('/sites/sc-domain%3Aexample.com/searchAnalytics/query')));
});

test('one source refusing keeps the other, with a message that says what to grant', async () => {
  const { fetchImpl } = fakeGoogle({ gscStatus: 403 });
  const s = await trafficSnapshot({ key, reporting, date: '2026-11-26', fetchImpl });
  assert.ok(s.ga4);
  assert.equal(s.searchConsole, null);
  assert.match(s.errors.searchConsole, /add the service account as a user/);
});

test('the tick writes missing days three days back, once, and waits six hours after a total failure', async (t) => {
  const root = mkdtempSync(join(tmpdir(), 'traffic-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const now = new Date('2026-11-29T10:00:00Z');
  const niche = { reporting };
  assert.deepEqual(await writeTrafficSnapshots(root, niche, { now, env: {}, fetchImpl: fakeGoogle().fetchImpl }), [], 'no key: nothing');
  const written = await writeTrafficSnapshots(root, niche, { now, env, fetchImpl: fakeGoogle().fetchImpl, backfillDays: 2 });
  assert.deepEqual(written, [`${TRAFFIC_DIR}/2026-11-25.json`, `${TRAFFIC_DIR}/2026-11-26.json`]);
  assert.deepEqual(await writeTrafficSnapshots(root, niche, { now, env, fetchImpl: fakeGoogle().fetchImpl, backfillDays: 2 }), [], 'already there');
  const later = new Date('2026-11-30T10:00:00Z');
  const down = fakeGoogle({ gscStatus: 500, gaStatus: 500 });
  assert.deepEqual(await writeTrafficSnapshots(root, niche, { now: later, env, fetchImpl: down.fetchImpl }), []);
  assert.ok(!existsSync(join(root, TRAFFIC_DIR, '2026-11-27.json')), 'a total failure writes no day');
  const calls = down.calls.length;
  await writeTrafficSnapshots(root, niche, { now: new Date('2026-11-30T12:00:00Z'), env, fetchImpl: down.fetchImpl });
  assert.equal(down.calls.length, calls, 'no retry within six hours');
  assert.match(readFileSync(join(root, '.backoffice', 'traffic-attempt.json'), 'utf8'), /"failed": true/);
});

test('readers: guides across markets, channels, search queries and the site\'s own events', async () => {
  const { fetchImpl } = fakeGoogle();
  const days = await Promise.all(['2026-11-25', '2026-11-26'].map((date) => trafficSnapshot({ key, reporting, date, fetchImpl })));
  const r = readersSummary(days);
  assert.equal(r.views, 40);
  assert.deepEqual(r.guides.map((g) => [g.slug, g.views, g.impressions, g.clicks]), [['a-guide', 28, 120, 10]], 'per guide: totals by page');
  assert.deepEqual(r.search, { clicks: 10, impressions: 120 }, 'clicks on rare queries count');
  assert.equal(r.guides[0].engagementSecondsPerView, 29);
  assert.equal(r.channels.Direct, 18);
  assert.deepEqual(r.queries[0], { query: 'why is my shot sour', clicks: 4, impressions: 80, position: 8.2 });
  assert.equal(r.events.tool_complete, 6);
  assert.equal(readersSummary([]), null);
});

test('a snapshot saved with only page × query rows is fetched again for its page totals', async (t) => {
  const root = mkdtempSync(join(tmpdir(), 'traffic-refetch-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const now = new Date('2026-11-29T10:00:00Z');
  mkdirSync(join(root, TRAFFIC_DIR), { recursive: true });
  const old = { schemaVersion: 1, date: '2026-11-26', ga4: null, searchConsole: { rows: [] } };
  writeFileSync(join(root, TRAFFIC_DIR, '2026-11-26.json'), JSON.stringify(old));
  const readersOld = readersSummary([old]);
  assert.equal(readersOld.search.clicks, 0);
  const written = await writeTrafficSnapshots(root, { reporting }, { now, env, fetchImpl: fakeGoogle().fetchImpl, backfillDays: 1 });
  assert.deepEqual(written, [`${TRAFFIC_DIR}/2026-11-26.json`]);
  const s = JSON.parse(readFileSync(join(root, TRAFFIC_DIR, '2026-11-26.json'), 'utf8'));
  assert.deepEqual(s.searchConsole.pages, [{ page: 'https://example.com/en-us/guides/a-guide/', clicks: 5, impressions: 60, position: 9 }]);
  assert.deepEqual(await writeTrafficSnapshots(root, { reporting }, { now, env, fetchImpl: fakeGoogle().fetchImpl, backfillDays: 1 }), [], 'now complete');
});

test('readerQueries: our readers\' searches over the window, marked noGuide where no guide answers', () => {
  const root = mkdtempSync(join(tmpdir(), 'rq-'));
  try {
    const niche = { markets: [{ id: 'US', locale: 'en-us' }, { id: 'GB', locale: 'en-gb' }] };
    // No snapshot folder: an empty list, not an error.
    assert.deepEqual(readerQueries(root, niche), []);
    mkdirSync(join(root, TRAFFIC_DIR), { recursive: true });
    const snap = (date, rows) => writeFileSync(join(root, TRAFFIC_DIR, `${date}.json`), JSON.stringify({ schemaVersion: 1, date, ga4: null, searchConsole: { pages: [], rows } }));
    const site = 'https://example.com';
    snap('2026-11-20', [{ page: `${site}/en-us/guides/old-guide/`, query: 'too old', clicks: 0, impressions: 50, position: 3 }]);
    snap('2026-12-19', [
      { page: `${site}/en-gb/guides/a-guide/`, query: 'fix my thing', clicks: 1, impressions: 4, position: 6 },
      { page: `${site}/en-gb/guides/a-guide/`, query: 'clean my thing', clicks: 0, impressions: 2, position: 40 },
      { page: `${site}/`, query: 'brand name', clicks: 0, impressions: 1, position: 4 },
      { page: `${site}/en-gb/guides/a-guide/`, query: '"example.com" -site:x.com -site:reddit.com', clicks: 0, impressions: 90, position: 50 },
    ]);
    snap('2026-12-20', [
      { page: `${site}/en-gb/guides/a-guide/`, query: 'fix my thing', clicks: 0, impressions: 6, position: 9 },
      { page: `${site}/en-us/guides/a-guide/`, query: 'fix my thing', clicks: 0, impressions: 3, position: 12 },
      { page: `${site}/en-us/guides/gone-guide/`, query: 'renamed page', clicks: 0, impressions: 2, position: 5 },
    ]);
    writeFileSync(join(root, TRAFFIC_DIR, '2026-12-21.json'), '{ not json');
    const list = readerQueries(root, niche, { now: new Date('2026-12-23T10:00:00Z'), published: new Set(['a-guide']) });
    assert.equal(list.some((q) => q.query === 'too old'), false, 'outside the 28-day window');
    const fixGb = list.find((q) => q.query === 'fix my thing' && q.market === 'GB');
    assert.deepEqual(fixGb, { query: 'fix my thing', market: 'GB', impressions: 10, clicks: 1, position: 7.8, bestPosition: 6, guide: 'a-guide', page: '/en-gb/guides/a-guide/', noGuide: false });
    assert.equal(list.find((q) => q.query === 'fix my thing' && q.market === 'US').impressions, 3, 'markets are kept apart');
    assert.equal(list.find((q) => q.query === 'clean my thing').noGuide, true, 'best position past 20');
    assert.equal(list.find((q) => q.query === 'brand name').noGuide, true, 'not a guide page');
    assert.equal(list.find((q) => q.query === 'brand name').market, null);
    assert.equal(list.find((q) => q.query === 'renamed page').noGuide, true, 'guide not published');
    assert.equal(list.some((q) => q.query.includes('site:')), false, 'search-operator queries are tools, not readers');
    assert.equal(list[0].query, 'fix my thing', 'most impressions first');
    assert.equal(readerQueries(root, niche, { now: new Date('2026-12-23T10:00:00Z'), limit: 2 }).length, 2);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
