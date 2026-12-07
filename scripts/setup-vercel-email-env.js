/**
 * Irish Fishing Hub - Push Email & Firebase Admin Env Vars to Vercel
 *
 * Reads EMAIL_USER and EMAIL_PASS from ireland-tides/.env, base64-encodes the
 * local Firebase Admin service account JSON, generates a CRON_SECRET, and pushes
 * all 4 variables to Vercel (Production + Preview) via the Vercel CLI.
 *
 * Usage:
 *   1. npx vercel login   (one-time browser approval)
 *   2. node scripts/setup-vercel-email-env.js
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawnSync } = require('child_process');

const rootDir = path.resolve(__dirname, '..');
require('dotenv').config({ path: path.join(rootDir, '.env') });

function findServiceAccountKey() {
  const candidates = fs.readdirSync(rootDir).filter(f =>
    f.endsWith('.json') &&
    (f.includes('firebase-adminsdk') || f.toLowerCase().startsWith('serviceaccountkey'))
  );
  if (candidates.length === 0) {
    throw new Error('No Firebase service account JSON found in ireland-tides/.');
  }
  return path.join(rootDir, candidates[0]);
}

function setVercelEnv(name, value, target) {
  // Remove existing value if present (ignore errors if not set yet)
  spawnSync('npx', ['--yes', 'vercel', 'env', 'rm', name, target, '--yes'], {
    cwd: path.resolve(rootDir, '..'),
    stdio: 'ignore',
    shell: true
  });

  const res = spawnSync('npx', ['--yes', 'vercel', 'env', 'add', name, target], {
    cwd: path.resolve(rootDir, '..'),
    input: value,
    encoding: 'utf8',
    shell: true
  });
  if (res.status !== 0) {
    throw new Error(`Failed setting ${name} (${target}): ${res.stderr || res.stdout}`);
  }
  console.log(`  ✅ Set ${name} (${target})`);
}

function main() {
  const emailUser = (process.env.EMAIL_USER || 'irishfishinghub@gmail.com').trim();
  const emailPass = (process.env.EMAIL_PASS || '').trim();
  if (!emailPass) {
    throw new Error('EMAIL_PASS is missing from ireland-tides/.env');
  }

  const keyPath = findServiceAccountKey();
  const keyB64 = Buffer.from(fs.readFileSync(keyPath, 'utf8'), 'utf8').toString('base64');
  const cronSecret = crypto.randomBytes(24).toString('hex');

  console.log('======================================================');
  console.log(' Irish Fishing Hub -> Configure Vercel Env Variables');
  console.log('======================================================');
  console.log(`EMAIL_USER: ${emailUser}`);
  console.log(`EMAIL_PASS: [loaded from .env]`);
  console.log(`FIREBASE_SERVICE_ACCOUNT_B64: [encoded from ${path.basename(keyPath)}]`);
  console.log(`CRON_SECRET: [generated 48-char token]`);
  console.log('------------------------------------------------------');

  const vars = [
    ['EMAIL_USER', emailUser],
    ['EMAIL_PASS', emailPass],
    ['FIREBASE_SERVICE_ACCOUNT_B64', keyB64],
    ['CRON_SECRET', cronSecret]
  ];

  for (const [name, val] of vars) {
    setVercelEnv(name, val, 'production');
    setVercelEnv(name, val, 'preview');
  }

  console.log('\n✅ All Vercel environment variables configured!');
  console.log('ℹ️  Trigger a fresh Vercel redeploy (or git push) so Production picks them up.');
}

try {
  main();
} catch (err) {
  console.error('❌', err.message);
  process.exit(1);
}
