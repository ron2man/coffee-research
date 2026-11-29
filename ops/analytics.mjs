#!/usr/bin/env node
// GA4 settings from code: registers the event-scoped custom dimensions listed in site/analytics.json
// through the Google Analytics Admin API, so a new event parameter never needs a visit to GA4.
//
//   npm run analytics -- check                 what GA4 has and what is missing (changes nothing)
//   npm run analytics -- sync                  create the missing dimensions
//   npm run analytics -- sync --if-changed     only when site/analytics.json changed since the last sync
//                                              (ops/tick.sh runs this after every tick)
//
// Needs GOOGLE_SERVICE_ACCOUNT_JSON: the JSON key of a Google service account that is an Editor on
// the GA4 property (docs/deploy.md). Without it, --if-changed does nothing and says why.
// Existing dimensions are never changed or archived here: GA4 keeps their data, and renaming one is
// a decision for a person.
import { createHash, createSign } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const CONFIG = join(root, 'site', 'analytics.json');
const SYNCED = join(root, '.backoffice', 'analytics-synced.json');
const ADMIN = 'https://analyticsadmin.googleapis.com/v1beta';
const SCOPE = 'https://www.googleapis.com/auth/analytics.edit';

const b64url = (value) => Buffer.from(value).toString('base64url');

/** An OAuth access token for a service account key (JWT bearer grant). */
export async function accessToken(key, { fetchImpl = fetch, now = Date.now() } = {}) {
  const iat = Math.floor(now / 1000);
  const unsigned = `${b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))}.${b64url(JSON.stringify({ iss: key.client_email, scope: SCOPE, aud: key.token_uri ?? 'https://oauth2.googleapis.com/token', iat, exp: iat + 3600 }))}`;
  const signature = createSign('RSA-SHA256').update(unsigned).sign(key.private_key).toString('base64url');
  const response = await fetchImpl(key.token_uri ?? 'https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${unsigned}.${signature}` }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.access_token) throw new Error(`Google sign-in for ${key.client_email} failed: ${data.error_description ?? data.error ?? response.status}`);
  return data.access_token;
}

async function api(fetchImpl, token, path, options = {}) {
  const response = await fetchImpl(`${ADMIN}/${path}`, { ...options, headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', ...(options.headers ?? {}) } });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = data.error?.message ?? response.status;
    if (response.status === 403) throw new Error(`GA4 refused (${message}). Add the service account as an Editor on the property (GA4 Admin > Property access management) and enable the Google Analytics Admin API in its Google Cloud project.`);
    throw new Error(`GA4 Admin API ${path}: ${message}`);
  }
  return data;
}

/** The property id: config.propertyId, GA4_PROPERTY_ID, or the one property named config.propertyName. */
async function propertyOf(fetchImpl, token, config, env) {
  const configured = config.propertyId ?? env.GA4_PROPERTY_ID;
  if (configured) return String(configured).replace(/^properties\//, '');
  const { accountSummaries = [] } = await api(fetchImpl, token, 'accountSummaries?pageSize=200');
  const properties = accountSummaries.flatMap((a) => a.propertySummaries ?? []);
  const named = properties.filter((p) => p.displayName === config.propertyName);
  const pick = named.length === 1 ? named[0] : properties.length === 1 ? properties[0] : null;
  if (!pick) throw new Error(`Can't tell which GA4 property to use: the service account sees ${properties.map((p) => `"${p.displayName}" (${p.property})`).join(', ') || 'none'}. Set "propertyId" in site/analytics.json.`);
  return pick.property.replace(/^properties\//, '');
}

/** Compare site/analytics.json with GA4; with apply, create what's missing. */
export async function syncDimensions({ config, key, env = process.env, fetchImpl = fetch, apply = false }) {
  const token = await accessToken(key, { fetchImpl });
  const property = await propertyOf(fetchImpl, token, config, env);
  const existing = [];
  let pageToken = '';
  do {
    const page = await api(fetchImpl, token, `properties/${property}/customDimensions?pageSize=200${pageToken ? `&pageToken=${pageToken}` : ''}`);
    existing.push(...(page.customDimensions ?? []));
    pageToken = page.nextPageToken ?? '';
  } while (pageToken);
  const have = new Set(existing.filter((d) => (d.scope ?? 'EVENT') === 'EVENT').map((d) => d.parameterName));
  const missing = config.dimensions.filter((d) => !have.has(d.parameterName));
  const created = [];
  if (apply) {
    for (const d of missing) {
      await api(fetchImpl, token, `properties/${property}/customDimensions`, { method: 'POST', body: JSON.stringify({ parameterName: d.parameterName, displayName: d.displayName, description: d.description ?? '', scope: 'EVENT' }) });
      created.push(d.parameterName);
    }
  }
  const unlisted = existing.filter((d) => !config.dimensions.some((c) => c.parameterName === d.parameterName)).map((d) => d.parameterName);
  return { property, existing: [...have], missing: missing.map((d) => d.parameterName), created, unlisted };
}

const configHash = (text) => createHash('sha256').update(text).digest('hex').slice(0, 16);

async function main() {
  const { values, positionals } = parseArgs({ allowPositionals: true, options: { 'if-changed': { type: 'boolean' } } });
  const command = positionals[0] ?? 'check';
  if (!['check', 'sync'].includes(command)) throw new Error('Usage: npm run analytics -- check | sync [--if-changed]');
  const text = readFileSync(CONFIG, 'utf8');
  const config = JSON.parse(text);
  const hash = configHash(text);
  if (values['if-changed'] && existsSync(SYNCED) && JSON.parse(readFileSync(SYNCED, 'utf8')).hash === hash) return;
  const raw = process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
  if (!raw) {
    if (values['if-changed']) return console.log('analytics: GOOGLE_SERVICE_ACCOUNT_JSON not set; GA4 dimensions not checked (docs/deploy.md)');
    throw new Error('GOOGLE_SERVICE_ACCOUNT_JSON is not set (the service account key, from Bitwarden or the env file). See docs/deploy.md.');
  }
  const result = await syncDimensions({ config, key: JSON.parse(raw), apply: command === 'sync' });
  const label = values['if-changed'] ? 'analytics: ' : '';
  console.log(`${label}GA4 property ${result.property}: ${result.existing.length} event dimensions`);
  if (command === 'check') console.log(result.missing.length ? `Missing: ${result.missing.join(', ')} (npm run analytics -- sync)` : 'Nothing missing.');
  if (result.created.length) console.log(`${label}Created: ${result.created.join(', ')}`);
  if (result.unlisted.length && !values['if-changed']) console.log(`In GA4 but not in site/analytics.json: ${result.unlisted.join(', ')}`);
  if (command === 'sync') {
    mkdirSync(dirname(SYNCED), { recursive: true });
    writeFileSync(SYNCED, JSON.stringify({ hash, at: new Date().toISOString(), property: result.property, created: result.created }, null, 2));
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
