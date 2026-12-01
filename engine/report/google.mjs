// Google APIs as a service account (no client library): a signed JWT exchanged for an access
// token, then plain HTTPS calls. The key is the service account's JSON key, from the environment
// (GOOGLE_SERVICE_ACCOUNT_JSON), never from the repository.
import { createSign } from 'node:crypto';

export const SCOPES = {
  analyticsEdit: 'https://www.googleapis.com/auth/analytics.edit',
  analyticsRead: 'https://www.googleapis.com/auth/analytics.readonly',
  searchConsoleRead: 'https://www.googleapis.com/auth/webmasters.readonly',
  searchConsoleWrite: 'https://www.googleapis.com/auth/webmasters',
};

const b64url = (value) => Buffer.from(value).toString('base64url');

/** An OAuth access token for a service account key (JWT bearer grant). */
export async function accessToken(key, { scopes = [SCOPES.analyticsEdit], fetchImpl = fetch, now = Date.now() } = {}) {
  const tokenUri = key.token_uri ?? 'https://oauth2.googleapis.com/token';
  const iat = Math.floor(now / 1000);
  const unsigned = `${b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))}.${b64url(JSON.stringify({ iss: key.client_email, scope: scopes.join(' '), aud: tokenUri, iat, exp: iat + 3600 }))}`;
  const signature = createSign('RSA-SHA256').update(unsigned).sign(key.private_key).toString('base64url');
  const response = await fetchImpl(tokenUri, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${unsigned}.${signature}` }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.access_token) throw new Error(`Google sign-in for ${key.client_email} failed: ${data.error_description ?? data.error ?? response.status}`);
  return data.access_token;
}

/** JSON call with a bearer token; errors carry Google's message. */
export async function googleJson(fetchImpl, token, url, { method = 'GET', body } = {}) {
  const response = await fetchImpl(url, { method, headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, ...(body ? { body: JSON.stringify(body) } : {}) });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.error?.message ?? `HTTP ${response.status}`);
    error.status = response.status;
    throw error;
  }
  return data;
}

/** The service account key from the environment, or null. */
export function serviceAccountKey(env = process.env) {
  const raw = env.GOOGLE_SERVICE_ACCOUNT_JSON;
  if (!raw) return null;
  try {
    const key = JSON.parse(raw);
    return key.client_email && key.private_key ? key : null;
  } catch {
    return null;
  }
}
