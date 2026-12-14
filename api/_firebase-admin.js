/**
 * Lightweight, zero-dependency Firebase Admin REST helper for Vercel Serverless Functions.
 * Uses Node's built-in `crypto` + `fetch` to mint Google OAuth2 service-account tokens,
 * verify Firebase Auth ID tokens, list Auth users, and read/patch Firebase RTDB.
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DATABASE_URL = 'https://irish-fishing-hub-default-rtdb.firebaseio.com';
const ROOT_ADMIN_EMAILS = ['irishfishinghub@gmail.com'];
const OAUTH_SCOPES = [
  'https://www.googleapis.com/auth/identitytoolkit',
  'https://www.googleapis.com/auth/firebase.database',
  'https://www.googleapis.com/auth/userinfo.email'
].join(' ');

let cachedServiceAccount = null;
let cachedToken = null;
let cachedTokenExpiry = 0;

function base64UrlEncode(input) {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function loadServiceAccount() {
  if (cachedServiceAccount) return cachedServiceAccount;

  if (process.env.FIREBASE_SERVICE_ACCOUNT_B64) {
    const decoded = Buffer.from(process.env.FIREBASE_SERVICE_ACCOUNT_B64.trim(), 'base64').toString('utf8');
    cachedServiceAccount = JSON.parse(decoded);
    return cachedServiceAccount;
  }
  if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
    cachedServiceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
    return cachedServiceAccount;
  }

  // Local dev fallback: read service account JSON from ireland-tides/
  const rootDir = path.resolve(__dirname, '..');
  if (fs.existsSync(rootDir)) {
    const candidates = fs.readdirSync(rootDir).filter(f =>
      f.endsWith('.json') &&
      (f.includes('firebase-adminsdk') || f.toLowerCase().startsWith('serviceaccountkey'))
    );
    if (candidates.length > 0) {
      cachedServiceAccount = JSON.parse(fs.readFileSync(path.join(rootDir, candidates[0]), 'utf8'));
      return cachedServiceAccount;
    }
  }

  throw new Error('Firebase Admin credentials not configured. Set FIREBASE_SERVICE_ACCOUNT_B64 in Vercel Environment Variables.');
}

async function getAccessToken() {
  const now = Math.floor(Date.now() / 1000);
  if (cachedToken && cachedTokenExpiry - 120 > now) {
    return cachedToken;
  }

  const sa = loadServiceAccount();
  const header = base64UrlEncode(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const payload = base64UrlEncode(JSON.stringify({
    iss: sa.client_email,
    scope: OAUTH_SCOPES,
    aud: 'https://oauth2.googleapis.com/token',
    iat: now,
    exp: now + 3600
  }));

  const signingInput = `${header}.${payload}`;
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(signingInput);
  signer.end();
  const signature = signer.sign(sa.private_key, 'base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');

  const jwt = `${signingInput}.${signature}`;
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=${encodeURIComponent(jwt)}`
  });

  const data = await res.json();
  if (!res.ok || !data.access_token) {
    throw new Error(`OAuth token exchange failed: ${data.error_description || data.error || res.status}`);
  }

  cachedToken = data.access_token;
  cachedTokenExpiry = now + (Number(data.expires_in) || 3600);
  return cachedToken;
}

async function rtdbGet(nodePath) {
  const token = await getAccessToken();
  const cleanPath = String(nodePath || '').replace(/^\/+|\/+$/g, '');
  const url = `${DATABASE_URL}/${cleanPath}.json?access_token=${encodeURIComponent(token)}`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`RTDB GET /${cleanPath} failed: HTTP ${res.status}`);
  }
  return res.json();
}

async function rtdbPatchRoot(updates) {
  const token = await getAccessToken();
  const url = `${DATABASE_URL}/.json?access_token=${encodeURIComponent(token)}`;
  const res = await fetch(url, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(updates)
  });
  if (!res.ok) {
    const txt = await res.text().catch(() => '');
    throw new Error(`RTDB PATCH failed: HTTP ${res.status} ${txt.slice(0, 200)}`);
  }
  return res.json();
}

async function listAllAuthUsers() {
  const sa = loadServiceAccount();
  const token = await getAccessToken();
  const users = [];
  let nextPageToken = '';

  do {
    const qs = nextPageToken
      ? `?maxResults=500&nextPageToken=${encodeURIComponent(nextPageToken)}`
      : '?maxResults=500';
    const url = `https://identitytoolkit.googleapis.com/v1/projects/${encodeURIComponent(sa.project_id)}/accounts:batchGet${qs}`;
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(`Identity Toolkit batchGet failed: ${data.error?.message || res.status}`);
    }
    if (Array.isArray(data.users)) {
      users.push(...data.users);
    }
    nextPageToken = data.nextPageToken || '';
  } while (nextPageToken);

  return users;
}

async function lookupUserByIdToken(idToken) {
  const sa = loadServiceAccount();
  const token = await getAccessToken();
  const url = `https://identitytoolkit.googleapis.com/v1/projects/${encodeURIComponent(sa.project_id)}/accounts:lookup`;
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ idToken })
  });
  const data = await res.json();
  if (!res.ok || !Array.isArray(data.users) || data.users.length === 0) {
    throw new Error(data.error?.message || 'INVALID_ID_TOKEN');
  }
  return data.users[0];
}

/**
 * Generates an official Firebase Authentication email verification link using
 * the Identity Toolkit REST API (`accounts:sendOobCode` with `returnOobLink: true`).
 * Automatically retries without `continueUrl` if Firebase rejects the continue domain.
 */
async function generateEmailVerificationLink(email, continueUrl = 'https://irishfishinghub.com/') {
  const sa = loadServiceAccount();
  const token = await getAccessToken();
  const url = `https://identitytoolkit.googleapis.com/v1/projects/${encodeURIComponent(sa.project_id)}/accounts:sendOobCode`;

  const requestOobLink = async (includeContinueUrl) => {
    const payload = {
      requestType: 'VERIFY_EMAIL',
      email: String(email || '').trim().toLowerCase(),
      returnOobLink: true
    };
    if (includeContinueUrl && continueUrl) {
      payload.continueUrl = continueUrl;
      payload.canHandleCodeInApp = false;
    }
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, status: res.status, data };
  };

  let attempt = await requestOobLink(Boolean(continueUrl));
  if (!attempt.ok && continueUrl) {
    const errMsg = String(attempt.data?.error?.message || '');
    if (
      errMsg.includes('UNAUTHORIZED_DOMAIN') ||
      errMsg.includes('INVALID_CONTINUE_URI') ||
      errMsg.includes('MISSING_CONTINUE_URI')
    ) {
      attempt = await requestOobLink(false);
    }
  }

  if (!attempt.ok || !attempt.data || !attempt.data.oobLink) {
    const msg = attempt.data?.error?.message || `HTTP ${attempt.status}`;
    throw new Error(`Could not generate verification link: ${msg}`);
  }

  return attempt.data.oobLink;
}

/**
 * Generates an official Firebase Authentication password reset link using
 * the Identity Toolkit REST API (`accounts:sendOobCode` with `returnOobLink: true`).
 */
async function generatePasswordResetLink(email, continueUrl = 'https://irishfishinghub.com/') {
  const sa = loadServiceAccount();
  const token = await getAccessToken();
  const url = `https://identitytoolkit.googleapis.com/v1/projects/${encodeURIComponent(sa.project_id)}/accounts:sendOobCode`;

  const requestOobLink = async (includeContinueUrl) => {
    const payload = {
      requestType: 'PASSWORD_RESET',
      email: String(email || '').trim().toLowerCase(),
      returnOobLink: true
    };
    if (includeContinueUrl && continueUrl) {
      payload.continueUrl = continueUrl;
      payload.canHandleCodeInApp = false;
    }
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, status: res.status, data };
  };

  let attempt = await requestOobLink(Boolean(continueUrl));
  if (!attempt.ok && continueUrl) {
    const errMsg = String(attempt.data?.error?.message || '');
    if (
      errMsg.includes('UNAUTHORIZED_DOMAIN') ||
      errMsg.includes('INVALID_CONTINUE_URI') ||
      errMsg.includes('MISSING_CONTINUE_URI')
    ) {
      attempt = await requestOobLink(false);
    }
  }

  if (!attempt.ok || !attempt.data || !attempt.data.oobLink) {
    const rawMsg = String(attempt.data?.error?.message || `HTTP ${attempt.status}`);
    const err = new Error(`Could not generate password reset link: ${rawMsg}`);
    if (rawMsg.includes('EMAIL_NOT_FOUND')) {
      err.code = 'EMAIL_NOT_FOUND';
    }
    throw err;
  }

  return attempt.data.oobLink;
}

/**
 * Verifies the caller has a valid Firebase Auth ID token belonging to an Admin account.
 * Returns { ok: true, uid, email } or { ok: false, status, error }.
 */
async function verifyAdminRequest(req) {
  const authHeader = (req.headers && (req.headers.authorization || req.headers.Authorization)) || '';
  const match = String(authHeader).match(/^Bearer\s+(.+)$/i);
  if (!match) {
    return { ok: false, status: 401, error: 'Missing Authorization Bearer token. Please sign in as an admin.' };
  }

  const idToken = match[1].trim();
  let account;
  try {
    account = await lookupUserByIdToken(idToken);
  } catch (err) {
    if (String(err.message || '').includes('credentials not configured')) {
      return { ok: false, status: 500, error: err.message };
    }
    return { ok: false, status: 401, error: 'Invalid or expired admin session token. Please refresh and sign in again.' };
  }

  const uid = account.localId;
  const email = String(account.email || '').toLowerCase();
  if (ROOT_ADMIN_EMAILS.includes(email)) {
    return { ok: true, uid, email };
  }

  // Check RTDB role directly or via usersByAuthUid
  let userRecord = await rtdbGet(`users/${uid}`);
  if (!userRecord) {
    const mappedId = await rtdbGet(`usersByAuthUid/${uid}`);
    if (mappedId) {
      userRecord = await rtdbGet(`users/${mappedId}`);
    }
  }

  const isAdminUser = Boolean(
    userRecord && (userRecord.role === 'admin' || userRecord.isAdmin === true)
  );
  if (!isAdminUser) {
    return { ok: false, status: 403, error: 'Admin privileges are required for this action.' };
  }

  return { ok: true, uid, email };
}

module.exports = {
  DATABASE_URL,
  ROOT_ADMIN_EMAILS,
  rtdbGet,
  rtdbPatchRoot,
  listAllAuthUsers,
  lookupUserByIdToken,
  generateEmailVerificationLink,
  generatePasswordResetLink,
  verifyAdminRequest
};
