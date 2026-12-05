/**
 * Irish Fishing Hub - Bulk Migrate Legacy RTDB Users to Firebase Authentication
 *
 * Usage:
 *   1. Download Service Account JSON from Firebase Console:
 *      Project Settings -> Service Accounts -> Node.js -> Generate new private key
 *   2. Save the JSON file inside ireland-tides/ (gitignored automatically)
 *   3. Preview first (safe, makes NO changes):
 *        node scripts/migrate-users-to-firebase-auth.js
 *   4. Run migration:
 *        node scripts/migrate-users-to-firebase-auth.js --apply
 *   5. Optional: also remove plaintext `password` from RTDB for migrated accounts:
 *        node scripts/migrate-users-to-firebase-auth.js --apply --strip-passwords
 *   6. Optional custom key path:
 *        node scripts/migrate-users-to-firebase-auth.js --key ./my-key.json --apply
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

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
const args = process.argv.slice(2);
const APPLY = args.includes('--apply');
const STRIP_PASSWORDS = args.includes('--strip-passwords');
const keyArgIdx = args.indexOf('--key');
const explicitKeyPath = keyArgIdx >= 0 ? args[keyArgIdx + 1] : null;

function findServiceAccountKey() {
  if (explicitKeyPath) {
    const resolved = path.resolve(process.cwd(), explicitKeyPath);
    if (!fs.existsSync(resolved)) {
      throw new Error(`Key file not found at: ${resolved}`);
    }
    return resolved;
  }

  const rootDir = path.resolve(__dirname, '..');
  const candidates = fs.readdirSync(rootDir).filter(f =>
    f.endsWith('.json') &&
    (f.includes('firebase-adminsdk') || f.toLowerCase().startsWith('serviceaccountkey'))
  );

  if (candidates.length === 0) {
    throw new Error(
      'No Firebase service account JSON found in ireland-tides/.\n' +
      'Download it from Firebase Console -> Project Settings -> Service Accounts -> Generate new private key,\n' +
      'drop it into ireland-tides/ (it is gitignored), and re-run this script.'
    );
  }
  if (candidates.length > 1) {
    console.log(`Found multiple key files (${candidates.join(', ')}), using: ${candidates[0]}`);
  }
  return path.join(rootDir, candidates[0]);
}

function isValidEmail(email) {
  return typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

async function main() {
  const keyPath = findServiceAccountKey();
  const serviceAccount = require(keyPath);

  console.log('======================================================');
  console.log(' Irish Fishing Hub -> Firebase Auth Bulk Migration');
  console.log('======================================================');
  console.log(`Mode:            ${APPLY ? 'APPLY (LIVE CHANGES)' : 'DRY RUN (preview only, pass --apply to run)'}`);
  console.log(`Strip Passwords: ${STRIP_PASSWORDS ? 'YES' : 'NO (pass --strip-passwords to remove RTDB plaintext passwords)'}`);
  console.log(`Project ID:      ${serviceAccount.project_id}`);
  console.log(`Key File:        ${path.basename(keyPath)}`);
  console.log('------------------------------------------------------\n');

  const app = initializeApp({
    credential: cert(serviceAccount),
    databaseURL: DATABASE_URL
  });

  const db = getDatabase(app);
  const auth = getAuth(app);

  const usersSnap = await db.ref('users').once('value');
  const usersObj = usersSnap.val();
  if (!usersObj) {
    console.log('No users found in RTDB /users.');
    process.exit(0);
  }

  const entries = Object.entries(usersObj);
  console.log(`Found ${entries.length} user record(s) in RTDB /users.\n`);

  const stats = {
    total: entries.length,
    alreadyInAuth: 0,
    created: 0,
    createdWithTempPassword: 0,
    skippedInvalidEmail: 0,
    skippedDuplicateEmail: 0,
    errors: 0
  };

  const tempPasswordUsers = [];
  const invalidEmailUsers = [];
  const errorUsers = [];
  const seenEmails = new Set();

  for (const [userId, u] of entries) {
    if (!u || typeof u !== 'object') {
      stats.skippedInvalidEmail++;
      continue;
    }

    const rawEmail = String(u.email || '').trim();
    const email = rawEmail.toLowerCase();
    const name = String(u.name || email.split('@')[0] || 'Angler').trim();
    const isActive = u.active !== false;

    if (!isValidEmail(email)) {
      stats.skippedInvalidEmail++;
      invalidEmailUsers.push({ userId, name, email: rawEmail || '(empty)' });
      continue;
    }

    if (seenEmails.has(email)) {
      stats.skippedDuplicateEmail++;
      console.log(`⚠️  [DUPLICATE EMAIL] ${userId} (${email}) — skipping duplicate RTDB record`);
      continue;
    }
    seenEmails.add(email);

    try {
      let existingAuthUser = null;
      try {
        existingAuthUser = await auth.getUserByEmail(email);
      } catch (lookupErr) {
        if (lookupErr.code !== 'auth/user-not-found') {
          throw lookupErr;
        }
      }

      if (existingAuthUser) {
        stats.alreadyInAuth++;
        const needsLink = u.authUid !== existingAuthUser.uid || u.emailVerified !== existingAuthUser.emailVerified;
        if (APPLY) {
          const updates = {};
          updates[`users/${userId}/authUid`] = existingAuthUser.uid;
          updates[`users/${userId}/email`] = email;
          updates[`users/${userId}/emailVerified`] = Boolean(existingAuthUser.emailVerified);
          updates[`usersByAuthUid/${existingAuthUser.uid}`] = userId;
          if (STRIP_PASSWORDS && u.password !== undefined) {
            updates[`users/${userId}/password`] = null;
          }
          await db.ref().update(updates);
        }
        console.log(`✓  [EXISTS]   ${email} (uid: ${existingAuthUser.uid})${needsLink ? ' -> linked in RTDB' : ''}`);
        continue;
      }

      const rawPwd = u.password != null ? String(u.password) : '';
      const hasValidPassword = rawPwd.length >= 6;
      const passwordToUse = hasValidPassword
        ? rawPwd
        : crypto.randomBytes(12).toString('base64url') + 'A1!';

      if (!hasValidPassword) {
        stats.createdWithTempPassword++;
        tempPasswordUsers.push({
          userId,
          name,
          email,
          reason: rawPwd ? `legacy password too short (${rawPwd.length} chars)` : 'no password in RTDB'
        });
      }

      if (APPLY) {
        const created = await auth.createUser({
          email,
          password: passwordToUse,
          displayName: name.slice(0, 64),
          disabled: !isActive,
          emailVerified: false
        });

        const updates = {};
        updates[`users/${userId}/authUid`] = created.uid;
        updates[`users/${userId}/email`] = email;
        updates[`users/${userId}/emailVerified`] = false;
        updates[`usersByAuthUid/${created.uid}`] = userId;
        if (STRIP_PASSWORDS && u.password !== undefined) {
          updates[`users/${userId}/password`] = null;
        }
        await db.ref().update(updates);

        stats.created++;
        console.log(`➕ [CREATED]  ${email} (uid: ${created.uid})${hasValidPassword ? '' : ' [TEMP PWD - needs reset]'}`);
      } else {
        stats.created++;
        console.log(`🔍 [WOULD CREATE] ${email} (${name}, ${isActive ? 'active' : 'disabled'})${hasValidPassword ? '' : ' [short/missing pwd -> temp pwd]'}`);
      }
    } catch (err) {
      stats.errors++;
      errorUsers.push({ userId, email, error: err.message });
      console.error(`❌ [ERROR]    ${userId} (${email}): ${err.message}`);
    }
  }

  console.log('\n======================================================');
  console.log(' Migration Summary');
  console.log('======================================================');
  console.log(`Total RTDB records:            ${stats.total}`);
  console.log(`Already in Firebase Auth:      ${stats.alreadyInAuth}`);
  console.log(`${APPLY ? 'Created in Firebase Auth:' : 'Would create in Firebase Auth:'} ${stats.created}`);
  console.log(`  - With temp password (<6ch): ${stats.createdWithTempPassword}`);
  console.log(`Skipped (invalid email):       ${stats.skippedInvalidEmail}`);
  console.log(`Skipped (duplicate email):     ${stats.skippedDuplicateEmail}`);
  console.log(`Errors:                        ${stats.errors}`);

  if (tempPasswordUsers.length > 0) {
    console.log('\n⚠️  Users needing Password Reset (legacy password < 6 chars or missing):');
    tempPasswordUsers.forEach(t => console.log(`   - ${t.email} (${t.name}) — ${t.reason}`));
  }

  if (invalidEmailUsers.length > 0) {
    console.log('\n⚠️  Skipped records with invalid/missing emails:');
    invalidEmailUsers.forEach(i => console.log(`   - ${i.userId} (${i.name}): "${i.email}"`));
  }

  if (errorUsers.length > 0) {
    console.log('\n❌ Errors encountered:');
    errorUsers.forEach(e => console.log(`   - ${e.userId} (${e.email}): ${e.error}`));
  }

  if (!APPLY) {
    console.log('\n👉 Dry run complete! Re-run with --apply to migrate these accounts.');
  } else {
    console.log('\n✅ Migration complete! Check Firebase Console -> Authentication -> Users.');
  }

  process.exit(stats.errors > 0 ? 1 : 0);
}

main().catch(err => {
  console.error('\n❌ Fatal error:', err.message);
  process.exit(1);
});
