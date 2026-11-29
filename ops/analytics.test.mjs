import test from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync, createVerify } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { accessToken, syncDimensions } from './analytics.mjs';

const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const key = { client_email: 'bot@project.iam.gserviceaccount.com', private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }), token_uri: 'https://oauth2.googleapis.com/token' };
const config = { propertyName: 'Your Site', dimensions: [{ parameterName: 'market', displayName: 'Market' }, { parameterName: 'question', displayName: 'Setup question' }] };

function fakeGoogle({ properties = [{ property: 'properties/123', displayName: 'Your Site' }, { property: 'properties/9', displayName: 'Other' }], existing = [{ parameterName: 'market', scope: 'EVENT' }, { parameterName: 'old_param', scope: 'EVENT' }] } = {}) {
  const calls = [];
  const fetchImpl = async (url, options = {}) => {
    calls.push({ url, method: options.method ?? 'GET', body: options.body });
    if (url === key.token_uri) {
      const assertion = new URLSearchParams(String(options.body)).get('assertion');
      const [h, c, sig] = assertion.split('.');
      const ok = createVerify('RSA-SHA256').update(`${h}.${c}`).verify(publicKey, Buffer.from(sig, 'base64url'));
      const claims = JSON.parse(Buffer.from(c, 'base64url'));
      return { ok, json: async () => (ok && claims.scope.endsWith('analytics.edit') ? { access_token: 't' } : { error: 'invalid_grant' }) };
    }
    if (url.includes('/accountSummaries')) return { ok: true, json: async () => ({ accountSummaries: [{ propertySummaries: properties }] }) };
    if (url.includes('/customDimensions') && (options.method ?? 'GET') === 'GET') return { ok: true, json: async () => ({ customDimensions: existing }) };
    if (url.includes('/customDimensions')) return { ok: true, json: async () => JSON.parse(options.body) };
    return { ok: false, status: 404, json: async () => ({}) };
  };
  return { calls, fetchImpl };
}

test('the service account signs in with a signed JWT for the analytics.edit scope', async () => {
  const { fetchImpl } = fakeGoogle();
  assert.equal(await accessToken(key, { fetchImpl }), 't');
});

test('check finds the property by name and lists what is missing without changing anything', async () => {
  const { fetchImpl, calls } = fakeGoogle();
  const r = await syncDimensions({ config, key, env: {}, fetchImpl });
  assert.equal(r.property, '123');
  assert.deepEqual(r.missing, ['question']);
  assert.deepEqual(r.unlisted, ['old_param']);
  assert.ok(!calls.some((c) => c.method === 'POST' && c.url.includes('customDimensions')));
});

test('sync creates only the missing event dimensions, on the configured property', async () => {
  const { fetchImpl, calls } = fakeGoogle();
  const r = await syncDimensions({ config, key, env: { GA4_PROPERTY_ID: '456' }, fetchImpl, apply: true });
  assert.deepEqual(r.created, ['question']);
  const post = calls.find((c) => c.method === 'POST' && c.url.includes('customDimensions'));
  assert.match(post.url, /properties\/456\/customDimensions$/);
  assert.deepEqual(JSON.parse(post.body), { parameterName: 'question', displayName: 'Setup question', description: '', scope: 'EVENT' });
});

test('an ambiguous property is an error that says what to set', async () => {
  const { fetchImpl } = fakeGoogle({ properties: [{ property: 'properties/1', displayName: 'A' }, { property: 'properties/2', displayName: 'B' }] });
  await assert.rejects(syncDimensions({ config, key, env: {}, fetchImpl }), /Set "propertyId" in site\/analytics\.json/);
});

test('every event parameter the site sends has a dimension in site/analytics.json', () => {
  const listed = new Set(JSON.parse(readFileSync(new URL('../site/analytics.json', import.meta.url), 'utf8')).dimensions.map((d) => d.parameterName));
  const scripts = ['site.js', 'finder.js'].map((f) => readFileSync(new URL(`../site/public/assets/${f}`, import.meta.url), 'utf8')).join('\n');
  const sent = new Set();
  for (const m of scripts.matchAll(/track\('[a-z_]+',\s*\{([^}]*)\}/g)) for (const k of m[1].matchAll(/([a-z_]+)\s*:/g)) sent.add(k[1]);
  sent.add('page_id');
  sent.add('market');
  const missing = [...sent].filter((p) => !listed.has(p));
  assert.deepEqual(missing, [], 'add these to site/analytics.json');
  assert.ok(sent.size >= 8, `found the parameters (${[...sent].join(', ')})`);
});
