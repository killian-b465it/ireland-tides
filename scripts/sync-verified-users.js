/**
 * Irish Fishing Hub - Sync Firebase Auth Email Verification Status -> RTDB /users
 *
 * When a user clicks their Firebase email verification link, Firebase Auth marks
 * `emailVerified: true` on Google's Auth servers, but RTDB `/users/<id>` is only
 * updated client-side once that user signs in with Firebase Auth.
 *
 * This script reconciles Firebase Auth -> RTDB `/users` so the website and Admin
 * Dashboard immediately reflect every verified account.
 *
 * Usage:
 *   Preview (dry run, makes NO changes):
 *     node scripts/sync-verified-users.js
 *   Apply changes to RTDB:
 *     node scripts/sync-verified-users.js --apply
 */

const fs = require('fs');
const path = require('path');

let initializeApp, cert, getAuth, getDatabase;
try {
  ({ initializeApp, cert } = require('firebase-admin/app'));
  ({ getAuth } = require('firebase-admin/auth'));
  ({ getDatabase } = require('firebase-admin/database'));
} catch (err) {
  console.error('❌ Missing package "firebase-admin". Run: npm install --save-dev firebase-admin');
  process.exit(1);
}

const DATABASE_URL = 'https://irish-fishing-hub-default-rtdb.firebaseio.com';
const APPLY = process.argv.includes('--apply');

function findServiceAccountKey() {
  const rootDir = path.resolve(__dirname, '..');
  const candidates = fs.readdirSync(rootDir).filter(f =>
    f.endsWith('.json') &&
    (f.includes('firebase-adminsdk') || f.toLowerCase().startsWith('serviceaccountkey'))
  );
  if (candidates.length === 0) {
    throw new Error('No Firebase service account JSON found in ireland-tides/.');
  }
  return path.join(rootDir, candidates[0]);
}

async function main() {
  const keyPath = findServiceAccountKey();
  const serviceAccount = require(keyPath);

  console.log('======================================================');
  console.log(' Irish Fishing Hub -> Sync Verified Accounts to RTDB');
  console.log('======================================================');
  console.log(`Mode:       ${APPLY ? 'APPLY (LIVE RTDB UPDATES)' : 'DRY RUN (pass --apply to write)'}`);
  console.log(`Project ID: ${serviceAccount.project_id}`);
  console.log('------------------------------------------------------\n');

  const app = initializeApp({
    credential: cert(serviceAccount),
    databaseURL: DATABASE_URL
  });

  const auth = getAuth(app);
  const db = getDatabase(app);

  // 1. Load all Firebase Auth users
  const authUsers = [];
  let pageToken;
  do {
    const res = await auth.listUsers(1000, pageToken);
    authUsers.push(...res.users);
    pageToken = res.pageToken;
  } while (pageToken);

  const authByUid = new Map();
  const authByEmail = new Map();
  for (const u of authUsers) {
    authByUid.set(u.uid, u);
    if (u.email) authByEmail.set(u.email.toLowerCase(), u);
  }

  // 2. Load all RTDB users & usersByAuthUid mappings
  const [usersSnap, mapSnap] = await Promise.all([
    db.ref('users').once('value'),
    db.ref('usersByAuthUid').once('value')
  ]);
  const rtdbUsers = usersSnap.val() || {};
  const existingMap = mapSnap.val() || {};

  const updates = {};
  const syncedNames = [];

  for (const [userId, u] of Object.entries(rtdbUsers)) {
    if (!u || typeof u !== 'object') continue;
    const emailLower = u.email ? String(u.email).trim().toLowerCase() : '';
    const authUser = (u.authUid && authByUid.get(u.authUid)) || (emailLower && authByEmail.get(emailLower));
    if (!authUser) continue;

    let needsUpdate = false;
    if (authUser.emailVerified && (u.emailVerified !== true || u.requiresEmailVerification === true)) {
      updates[`users/${userId}/emailVerified`] = true;
      updates[`users/${userId}/requiresEmailVerification`] = false;
      needsUpdate = true;
    }
    if (u.authUid !== authUser.uid) {
      updates[`users/${userId}/authUid`] = authUser.uid;
      needsUpdate = true;
    }
    if (existingMap[authUser.uid] !== userId) {
      updates[`usersByAuthUid/${authUser.uid}`] = userId;
    }

    if (needsUpdate) {
      syncedNames.push(`${u.name || userId} <${u.email || authUser.email}>`);
    }
  }

  console.log(`Firebase Auth users: ${authUsers.length}`);
  console.log(`RTDB /users records: ${Object.keys(rtdbUsers).length}`);
  console.log(`Accounts to mark verified/sync: ${syncedNames.length}`);
  console.log(`Total RTDB field writes: ${Object.keys(updates).length}\n`);

  if (syncedNames.length > 0) {
    syncedNames.forEach((line, idx) => console.log(`  ${idx + 1}. ${line}`));
    console.log('');
  }

  if (Object.keys(updates).length === 0) {
    console.log('✅ Everything is already in sync!');
    process.exit(0);
  }

  if (!APPLY) {
    console.log('ℹ️  Dry run complete. Re-run with --apply to write these updates to Firebase RTDB.');
    process.exit(0);
  }

  await db.ref().update(updates);
  console.log(`✅ Successfully synced ${syncedNames.length} verified account(s) to Firebase RTDB!`);
  process.exit(0);
}

main().catch((err) => {
  console.error('❌ Sync failed:', err);
  process.exit(1);
});
