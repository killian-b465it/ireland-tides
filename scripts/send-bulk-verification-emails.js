/**
 * Irish Fishing Hub - Bulk Email Verification Sender
 *
 * Generates official Firebase Authentication verification links using the
 * Firebase Admin SDK and sends branded verification emails via Gmail SMTP
 * (irishfishinghub@gmail.com) using EMAIL_PASS in ireland-tides/.env.
 *
 * Usage:
 *   1. Add Gmail App Password to ireland-tides/.env:
 *        EMAIL_PASS=xxxx xxxx xxxx xxxx
 *   2. Preview who will be emailed (makes NO changes, sends NO emails):
 *        node scripts/send-bulk-verification-emails.js
 *   3. Send ONE test email to yourself first:
 *        node scripts/send-bulk-verification-emails.js --test irishfishinghub@gmail.com
 *   4. Send verification emails to all unverified accounts:
 *        node scripts/send-bulk-verification-emails.js --apply
 */

const fs = require('fs');
const path = require('path');
const rootDir = path.resolve(__dirname, '..');

require('dotenv').config({ path: path.join(rootDir, '.env') });

const nodemailer = require('nodemailer');
const { initializeApp, cert } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getDatabase } = require('firebase-admin/database');

const DATABASE_URL = 'https://irish-fishing-hub-default-rtdb.firebaseio.com';
const SENDER_EMAIL = process.env.EMAIL_USER || 'irishfishinghub@gmail.com';
const SENT_LOG_PATH = path.join(__dirname, '.verify-email-sent.json');
const DELAY_MS = 1500; // Gentle pacing (~40 emails/min) to stay friendly with Gmail SMTP

const args = process.argv.slice(2);
const APPLY = args.includes('--apply');
const FORCE_RESEND = args.includes('--force');
const testIdx = args.indexOf('--test');
const TEST_EMAIL = testIdx >= 0 ? (args[testIdx + 1] || '').trim().toLowerCase() : null;

// Common obvious domain typos that would immediately bounce
const OBVIOUS_BAD_TLDS = ['.con', '.xom', '.comc', '.cmo', '.ocm', '.vom', '.coom'];
const OBVIOUS_BAD_DOMAINS = ['ail.com', 'gmai.com', 'gmial.com', 'gamil.com', 'hotmial.com', 'outlok.com'];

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

function isLikelyTypoEmail(email) {
  if (!email || !email.includes('@')) return 'missing @';
  const domain = email.split('@')[1].toLowerCase();
  if (OBVIOUS_BAD_TLDS.some(tld => domain.endsWith(tld))) return `typo TLD (${domain})`;
  if (OBVIOUS_BAD_DOMAINS.includes(domain)) return `typo domain (${domain})`;
  return null;
}

function loadSentLog() {
  try {
    if (fs.existsSync(SENT_LOG_PATH)) {
      return JSON.parse(fs.readFileSync(SENT_LOG_PATH, 'utf8'));
    }
  } catch (e) { /* ignore */ }
  return {};
}

function saveSentLog(log) {
  fs.writeFileSync(SENT_LOG_PATH, JSON.stringify(log, null, 2), 'utf8');
}

function buildEmailHtml(name, email, verifyLink) {
  const safeName = String(name || 'Angler').replace(/[<>&"]/g, '');
  return `
  <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 580px; margin: 0 auto; background: #0d1b2a; color: #e2e8f0; border-radius: 14px; overflow: hidden; border: 1px solid #1e3a5f;">
    <div style="background: linear-gradient(135deg, #0a192f, #152b48); padding: 26px 28px; text-align: center; border-bottom: 1px solid rgba(0,212,255,0.25);">
      <h1 style="margin: 0; color: #00d4ff; font-size: 22px; letter-spacing: 0.3px;">🎣 Irish Fishing Hub</h1>
      <p style="margin: 6px 0 0; color: #94a3b8; font-size: 13px;">Verify Your Account Email Address</p>
    </div>
    <div style="padding: 28px;">
      <p style="margin: 0 0 14px; font-size: 15px; line-height: 1.6;">Hi <strong>${safeName}</strong>,</p>
      <p style="margin: 0 0 18px; font-size: 14.5px; line-height: 1.65; color: #cbd5e1;">
        We've upgraded <strong>Irish Fishing Hub</strong> with stronger account security and self-service password resets. Please confirm that <strong>${email}</strong> is your email address by clicking the button below:
      </p>
      <div style="text-align: center; margin: 28px 0;">
        <a href="${verifyLink}" style="display: inline-block; background: #00d4ff; color: #071321; text-decoration: none; font-weight: 700; font-size: 15px; padding: 13px 28px; border-radius: 10px;">
          ✅ Verify My Email Address
        </a>
      </div>
      <p style="margin: 0 0 14px; font-size: 13px; line-height: 1.6; color: #94a3b8;">
        Want to use a different email address instead? Simply log in at <a href="https://irishfishinghub.com/" style="color: #00d4ff;">irishfishinghub.com</a>, open your <strong>Profile → Account Security</strong>, and tap <strong>Change Email</strong>.
      </p>
      <p style="margin: 0 0 10px; font-size: 12px; color: #64748b; word-break: break-all;">
        If the button doesn't work, copy and paste this link into your browser:<br>
        <a href="${verifyLink}" style="color: #38bdf8;">${verifyLink}</a>
      </p>
    </div>
    <div style="background: rgba(0,0,0,0.25); padding: 16px 28px; text-align: center; font-size: 12px; color: #64748b; border-top: 1px solid rgba(255,255,255,0.06);">
      Tight lines,<br>
      <strong style="color: #cbd5e1;">The Irish Fishing Hub Team</strong> • <a href="mailto:${SENDER_EMAIL}" style="color: #00d4ff; text-decoration: none;">${SENDER_EMAIL}</a>
    </div>
  </div>`;
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function listAllAuthUsers(auth) {
  const users = [];
  let nextPageToken;
  do {
    const res = await auth.listUsers(1000, nextPageToken);
    users.push(...res.users);
    nextPageToken = res.pageToken;
  } while (nextPageToken);
  return users;
}

async function main() {
  const keyPath = findServiceAccountKey();
  const serviceAccount = require(keyPath);

  const emailPass = (process.env.EMAIL_PASS || '').trim();
  const hasSmtpPass = emailPass.length > 0 && !emailPass.includes('your_gmail_app_password');

  console.log('======================================================');
  console.log(' Irish Fishing Hub -> Bulk Verification Email Sender');
  console.log('======================================================');
  console.log(`Mode:    ${TEST_EMAIL ? `TEST (1 email -> ${TEST_EMAIL})` : (APPLY ? 'APPLY (SENDING LIVE EMAILS)' : 'DRY RUN (preview only)')}`);
  console.log(`Sender:  ${SENDER_EMAIL}`);
  console.log(`SMTP:    ${hasSmtpPass ? 'Configured (EMAIL_PASS set)' : 'NOT CONFIGURED (set EMAIL_PASS in ireland-tides/.env)'}`);
  console.log('------------------------------------------------------\n');

  if ((APPLY || TEST_EMAIL) && !hasSmtpPass) {
    console.error('❌ EMAIL_PASS is missing in ireland-tides/.env.');
    console.error('   Generate a Gmail App Password for irishfishinghub@gmail.com, add EMAIL_PASS=... to ireland-tides/.env, and re-run.');
    process.exit(1);
  }

  const app = initializeApp({
    credential: cert(serviceAccount),
    databaseURL: DATABASE_URL
  });
  const auth = getAuth(app);
  const db = getDatabase(app);

  let transporter = null;
  if (APPLY || TEST_EMAIL) {
    transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: SENDER_EMAIL,
        pass: emailPass
      }
    });
    await transporter.verify();
    console.log('✅ Gmail SMTP connection verified!\n');
  }

  // Single test email mode
  if (TEST_EMAIL) {
    const verifyLink = await auth.generateEmailVerificationLink(TEST_EMAIL, {
      url: 'https://irishfishinghub.com/',
      handleCodeInApp: false
    });
    const info = await transporter.sendMail({
      from: `"Irish Fishing Hub" <${SENDER_EMAIL}>`,
      replyTo: SENDER_EMAIL,
      to: TEST_EMAIL,
      subject: 'Verify your Irish Fishing Hub email address 🎣',
      text: `Hi there,\n\nPlease verify your Irish Fishing Hub email address by clicking this link:\n${verifyLink}\n\nTight lines,\nIrish Fishing Hub (${SENDER_EMAIL})`,
      html: buildEmailHtml('Killian (Test)', TEST_EMAIL, verifyLink)
    });
    console.log(`✅ Test verification email sent to ${TEST_EMAIL}! (Message ID: ${info.messageId})`);
    process.exit(0);
  }

  // Fetch all Firebase Auth users + RTDB display names
  const [authUsers, rtdbSnap] = await Promise.all([
    listAllAuthUsers(auth),
    db.ref('users').once('value')
  ]);
  const rtdbUsers = Object.values(rtdbSnap.val() || {});
  const nameByEmail = {};
  rtdbUsers.forEach(u => {
    if (u && u.email && u.name) {
      nameByEmail[String(u.email).trim().toLowerCase()] = u.name;
    }
  });

  const sentLog = loadSentLog();
  const stats = {
    totalAuth: authUsers.length,
    alreadyVerified: 0,
    disabled: 0,
    skippedTypo: 0,
    alreadyEmailed: 0,
    sent: 0,
    errors: 0
  };
  const typoList = [];

  for (const u of authUsers) {
    const email = (u.email || '').trim().toLowerCase();
    if (!email) continue;
    if (u.disabled) {
      stats.disabled++;
      continue;
    }
    if (u.emailVerified) {
      stats.alreadyVerified++;
      continue;
    }
    const typoReason = isLikelyTypoEmail(email);
    if (typoReason) {
      stats.skippedTypo++;
      typoList.push(`${email} (${typoReason})`);
      continue;
    }
    if (!FORCE_RESEND && sentLog[email]) {
      stats.alreadyEmailed++;
      continue;
    }

    const displayName = u.displayName || nameByEmail[email] || email.split('@')[0];

    if (!APPLY) {
      stats.sent++;
      console.log(`🔍 [WOULD EMAIL] ${email} (${displayName})`);
      continue;
    }

    try {
      const verifyLink = await auth.generateEmailVerificationLink(email, {
        url: 'https://irishfishinghub.com/',
        handleCodeInApp: false
      });

      await transporter.sendMail({
        from: `"Irish Fishing Hub" <${SENDER_EMAIL}>`,
        replyTo: SENDER_EMAIL,
        to: email,
        subject: 'Verify your Irish Fishing Hub email address 🎣',
        text: `Hi ${displayName},\n\nPlease verify your Irish Fishing Hub email address by clicking this link:\n${verifyLink}\n\nIf you need to change your email, log into https://irishfishinghub.com/ and open Profile -> Account Security.\n\nTight lines,\nThe Irish Fishing Hub Team (${SENDER_EMAIL})`,
        html: buildEmailHtml(displayName, email, verifyLink)
      });

      sentLog[email] = new Date().toISOString();
      saveSentLog(sentLog);
      stats.sent++;
      console.log(`📧 [SENT ${stats.sent}] ${email} (${displayName})`);

      await sleep(DELAY_MS);
    } catch (err) {
      stats.errors++;
      console.error(`❌ [ERROR] ${email}: ${err.message}`);
    }
  }

  console.log('\n======================================================');
  console.log(' Bulk Verification Email Summary');
  console.log('======================================================');
  console.log(`Total Firebase Auth users: ${stats.totalAuth}`);
  console.log(`Already verified:          ${stats.alreadyVerified}`);
  console.log(`Disabled (skipped):        ${stats.disabled}`);
  console.log(`Skipped (obvious typos):   ${stats.skippedTypo}`);
  console.log(`Already emailed before:    ${stats.alreadyEmailed}`);
  console.log(`${APPLY ? 'Emails sent now:' : 'Would email:'}           ${stats.sent}`);
  console.log(`Errors:                    ${stats.errors}`);

  if (typoList.length > 0) {
    console.log('\n⚠️  Skipped obvious email typos (use in-app Remind Unverified so they can fix these!):');
    typoList.forEach(t => console.log(`   - ${t}`));
  }

  if (!APPLY) {
    console.log('\n👉 Dry run complete! Send a test email first with:');
    console.log('   node scripts/send-bulk-verification-emails.js --test irishfishinghub@gmail.com');
    console.log('   Then run live with:');
    console.log('   node scripts/send-bulk-verification-emails.js --apply');
  } else {
    console.log('\n✅ Bulk verification email blast finished!');
  }

  process.exit(stats.errors > 0 ? 1 : 0);
}

main().catch(err => {
  console.error('\n❌ Fatal error:', err.message);
  process.exit(1);
});
