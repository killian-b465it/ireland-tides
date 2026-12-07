/**
 * Irish Fishing Hub - Auto-Sync Firebase Auth Email Verification -> RTDB /users
 * Vercel Serverless Function: GET/POST /api/sync-verified-users
 *
 * Authorized by either:
 *   1. Admin Firebase Auth ID token: Authorization: Bearer <idToken>
 *   2. Vercel Cron Job secret:       Authorization: Bearer <CRON_SECRET>
 */

const { getFirebaseAdmin, verifyAdminRequest } = require('./_firebase-admin');

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }
  if (req.method !== 'GET' && req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  try {
    // Allow Vercel Cron secret OR verified Admin ID token
    const authHeader = String((req.headers && (req.headers.authorization || req.headers.Authorization)) || '');
    const cronSecret = process.env.CRON_SECRET;
    const isCron = Boolean(cronSecret && authHeader === `Bearer ${cronSecret}`);

    if (!isCron) {
      const check = await verifyAdminRequest(req);
      if (!check.ok) {
        return res.status(check.status).json({ ok: false, error: check.error });
      }
    }

    const { auth, db } = getFirebaseAdmin();

    // 1. List all Firebase Auth users
    const authUsers = [];
    let pageToken;
    do {
      const resPage = await auth.listUsers(1000, pageToken);
      authUsers.push(...resPage.users);
      pageToken = resPage.pageToken;
    } while (pageToken);

    const authByUid = new Map();
    const authByEmail = new Map();
    let verifiedInAuth = 0;
    for (const u of authUsers) {
      if (u.emailVerified) verifiedInAuth++;
      authByUid.set(u.uid, u);
      if (u.email) authByEmail.set(u.email.toLowerCase(), u);
    }

    // 2. Load RTDB /users and /usersByAuthUid
    const [usersSnap, mapSnap] = await Promise.all([
      db.ref('users').once('value'),
      db.ref('usersByAuthUid').once('value')
    ]);
    const rtdbUsers = usersSnap.val() || {};
    const existingMap = mapSnap.val() || {};

    const updates = {};
    const syncedUsers = [];

    for (const [userId, u] of Object.entries(rtdbUsers)) {
      if (!u || typeof u !== 'object') continue;
      const emailLower = u.email ? String(u.email).trim().toLowerCase() : '';
      const authUser = (u.authUid && authByUid.get(u.authUid)) || (emailLower && authByEmail.get(emailLower));
      if (!authUser) continue;

      let changed = false;
      if (authUser.emailVerified && (u.emailVerified !== true || u.requiresEmailVerification === true)) {
        updates[`users/${userId}/emailVerified`] = true;
        updates[`users/${userId}/requiresEmailVerification`] = false;
        changed = true;
      }
      if (u.authUid !== authUser.uid) {
        updates[`users/${userId}/authUid`] = authUser.uid;
        changed = true;
      }
      if (existingMap[authUser.uid] !== userId) {
        updates[`usersByAuthUid/${authUser.uid}`] = userId;
      }

      if (changed) {
        syncedUsers.push({
          id: userId,
          name: u.name || userId,
          email: u.email || authUser.email || ''
        });
      }
    }

    if (Object.keys(updates).length > 0) {
      await db.ref().update(updates);
    }

    return res.status(200).json({
      ok: true,
      syncedCount: syncedUsers.length,
      verifiedInAuth,
      totalAuthUsers: authUsers.length,
      syncedUsers,
      syncedAt: new Date().toISOString()
    });
  } catch (err) {
    console.error('[sync-verified-users] Error:', err);
    return res.status(500).json({ ok: false, error: err.message || 'Verification sync failed' });
  }
};
