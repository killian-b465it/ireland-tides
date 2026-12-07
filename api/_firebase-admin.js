/**
 * Shared Firebase Admin SDK initializer & Admin Auth verification helper
 * for Vercel Serverless Functions under /api/*.
 */

const fs = require('fs');
const path = require('path');
const { initializeApp, getApps, cert } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getDatabase } = require('firebase-admin/database');

const DATABASE_URL = 'https://irish-fishing-hub-default-rtdb.firebaseio.com';
const ROOT_ADMIN_EMAILS = ['irishfishinghub@gmail.com'];

let cachedApp = null;

function loadServiceAccount() {
  if (process.env.FIREBASE_SERVICE_ACCOUNT_B64) {
    const decoded = Buffer.from(process.env.FIREBASE_SERVICE_ACCOUNT_B64, 'base64').toString('utf8');
    return JSON.parse(decoded);
  }
  if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
    return JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
  }

  // Local dev fallback: look for service account JSON in ireland-tides/
  const rootDir = path.resolve(__dirname, '..');
  if (fs.existsSync(rootDir)) {
    const candidates = fs.readdirSync(rootDir).filter(f =>
      f.endsWith('.json') &&
      (f.includes('firebase-adminsdk') || f.toLowerCase().startsWith('serviceaccountkey'))
    );
    if (candidates.length > 0) {
      return require(path.join(rootDir, candidates[0]));
    }
  }

  throw new Error('Firebase Admin credentials not configured. Set FIREBASE_SERVICE_ACCOUNT_B64 in Vercel Environment Variables.');
}

function getFirebaseAdmin() {
  if (!cachedApp) {
    const existing = getApps();
    if (existing.length > 0) {
      cachedApp = existing[0];
    } else {
      const serviceAccount = loadServiceAccount();
      cachedApp = initializeApp({
        credential: cert(serviceAccount),
        databaseURL: DATABASE_URL
      });
    }
  }
  return {
    app: cachedApp,
    auth: getAuth(cachedApp),
    db: getDatabase(cachedApp)
  };
}

/**
 * Verifies the caller has a valid Firebase Auth ID token belonging to an Admin account.
 * Returns { ok: true, decoded, uid, email } or { ok: false, status, error }.
 */
async function verifyAdminRequest(req) {
  const authHeader = (req.headers && (req.headers.authorization || req.headers.Authorization)) || '';
  const match = String(authHeader).match(/^Bearer\s+(.+)$/i);
  if (!match) {
    return { ok: false, status: 401, error: 'Missing Authorization Bearer token. Please sign in as an admin.' };
  }

  const idToken = match[1].trim();
  const { auth, db } = getFirebaseAdmin();

  let decoded;
  try {
    decoded = await auth.verifyIdToken(idToken);
  } catch (err) {
    return { ok: false, status: 401, error: 'Invalid or expired admin session token. Please refresh and sign in again.' };
  }

  const email = (decoded.email || '').toLowerCase();
  if (ROOT_ADMIN_EMAILS.includes(email)) {
    return { ok: true, decoded, uid: decoded.uid, email };
  }

  // Check RTDB role directly or via usersByAuthUid
  let userRecord = null;
  const directSnap = await db.ref(`users/${decoded.uid}`).once('value');
  if (directSnap.exists()) {
    userRecord = directSnap.val();
  } else {
    const mapSnap = await db.ref(`usersByAuthUid/${decoded.uid}`).once('value');
    if (mapSnap.exists()) {
      const mappedId = mapSnap.val();
      const mappedSnap = await db.ref(`users/${mappedId}`).once('value');
      if (mappedSnap.exists()) {
        userRecord = mappedSnap.val();
      }
    }
  }

  const isAdminUser = Boolean(
    userRecord && (userRecord.role === 'admin' || userRecord.isAdmin === true)
  );
  if (!isAdminUser) {
    return { ok: false, status: 403, error: 'Admin privileges are required for this action.' };
  }

  return { ok: true, decoded, uid: decoded.uid, email };
}

module.exports = {
  DATABASE_URL,
  ROOT_ADMIN_EMAILS,
  getFirebaseAdmin,
  verifyAdminRequest
};
