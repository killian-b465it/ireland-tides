/**
 * Irish Fishing Hub - Reliable Self-Service Verification Email Sender
 * Vercel Serverless Function: POST /api/send-verification-email
 *
 * Authenticates the signed-in user via their Firebase Auth ID token,
 * generates an official Firebase email verification link via REST, and sends
 * a branded email directly through Gmail SMTP (irishfishinghub@gmail.com).
 *
 * This avoids silent drops and strict client-side quotas from Firebase's
 * default noreply@irish-fishing-hub.firebaseapp.com sender (especially on
 * Outlook/Hotmail, Yahoo, iCloud, Eir, and strict mobile providers).
 */

const nodemailer = require('nodemailer');
const {
  lookupUserByIdToken,
  generateEmailVerificationLink
} = require('./_firebase-admin');

const COOLDOWN_MS = 45 * 1000;
const recentSendsByEmail = new Map();

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildVerificationEmailHtml(name, email, verifyLink, senderEmail) {
  const safeName = escapeHtml(name || 'Angler');
  const safeEmail = escapeHtml(email);
  const safeHref = escapeHtml(verifyLink);
  const safeSender = escapeHtml(senderEmail);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width,initial-scale=1.0">
  <title>Verify your Irish Fishing Hub email</title>
</head>
<body style="margin:0; padding:18px 12px; background-color:#07111e; font-family:Arial, Helvetica, sans-serif; -webkit-text-size-adjust:100%;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:580px; margin:0 auto; background-color:#0d1b2a; color:#e2e8f0; border-radius:14px; border:1px solid #1e3a5f; overflow:hidden;">
    <tr>
      <td align="center" style="background-color:#0a192f; padding:24px 28px; border-bottom:1px solid #1e3a5f;">
        <h1 style="margin:0; color:#00d4ff; font-size:22px; font-weight:700; font-family:Arial, Helvetica, sans-serif;">Irish Fishing Hub</h1>
        <p style="margin:6px 0 0; color:#94a3b8; font-size:13px; font-family:Arial, Helvetica, sans-serif;">Verify Your Email Address</p>
      </td>
    </tr>
    <tr>
      <td style="padding:28px;">
        <p style="margin:0 0 14px; font-size:15px; line-height:1.6; color:#e2e8f0;">Hi <strong>${safeName}</strong>,</p>
        <p style="margin:0 0 22px; font-size:14.5px; line-height:1.65; color:#cbd5e1;">
          Please confirm that <strong>${safeEmail}</strong> is your email address for <strong>Irish Fishing Hub</strong> to unlock community posting and enable self-service password resets:
        </p>

        <!-- Bulletproof button for Gmail, Outlook, Apple Mail & Android Mail -->
        <table role="presentation" cellspacing="0" cellpadding="0" border="0" align="center" style="margin:24px auto;">
          <tr>
            <td align="center" bgcolor="#00d4ff" style="border-radius:10px; background-color:#00d4ff;">
              <a href="${safeHref}" target="_blank" rel="noopener noreferrer"
                 style="display:block; padding:15px 34px; font-family:Arial, Helvetica, sans-serif; font-size:16px; font-weight:bold; color:#071321; text-decoration:none; border-radius:10px; border:1px solid #00d4ff;">
                Verify My Email Address
              </a>
            </td>
          </tr>
        </table>

        <p style="margin:18px 0 12px; font-size:13px; line-height:1.6; color:#94a3b8;">
          Once you tap the button above, return to Irish Fishing Hub (app or browser) and tap <strong>Refresh Status</strong> if it doesn't update automatically.
        </p>
        <p style="margin:0; font-size:12px; line-height:1.5; color:#64748b; word-break:break-all;">
          Or copy and paste this direct link into your browser:<br>
          <a href="${safeHref}" target="_blank" rel="noopener noreferrer" style="color:#38bdf8;">${safeHref}</a>
        </p>
      </td>
    </tr>
    <tr>
      <td align="center" style="background-color:#091523; padding:16px 24px; font-size:12px; color:#64748b; border-top:1px solid #162a42;">
        Tight lines,<br>
        <strong style="color:#cbd5e1;">The Irish Fishing Hub Team</strong> &bull;
        <a href="mailto:${safeSender}" style="color:#00d4ff; text-decoration:none;">${safeSender}</a>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  try {
    // 1. Authenticate caller with their Firebase Auth ID token
    const authHeader = (req.headers && (req.headers.authorization || req.headers.Authorization)) || '';
    const match = String(authHeader).match(/^Bearer\s+(.+)$/i);
    if (!match) {
      return res.status(401).json({
        ok: false,
        code: 'missing_token',
        error: 'Please sign in again to request a verification email.'
      });
    }

    let account;
    try {
      account = await lookupUserByIdToken(match[1].trim());
    } catch (err) {
      return res.status(401).json({
        ok: false,
        code: 'invalid_token',
        error: 'Your login session expired. Please sign in again to resend your verification email.'
      });
    }

    const email = String(account.email || '').trim().toLowerCase();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({
        ok: false,
        code: 'invalid_email',
        error: 'No valid email address is attached to this account.'
      });
    }

    // 2. Short-circuit if Firebase Auth already shows the user as verified
    if (account.emailVerified === true) {
      return res.status(200).json({
        ok: true,
        alreadyVerified: true,
        email
      });
    }

    // 3. Per-email cooldown to prevent rapid double-sends
    const now = Date.now();
    const lastSentAt = recentSendsByEmail.get(email) || 0;
    const remainingMs = COOLDOWN_MS - (now - lastSentAt);
    if (remainingMs > 0) {
      const retryAfter = Math.ceil(remainingMs / 1000);
      return res.status(429).json({
        ok: false,
        code: 'rate_limited',
        retryAfter,
        error: `Please wait ${retryAfter} seconds before requesting another verification email.`
      });
    }

    const senderEmail = (process.env.EMAIL_USER || 'irishfishinghub@gmail.com').trim();
    const emailPass = (process.env.EMAIL_PASS || '').trim();
    if (!emailPass) {
      return res.status(503).json({
        ok: false,
        code: 'smtp_unconfigured',
        error: 'Direct email delivery is not configured on the server.'
      });
    }

    const bodyData = typeof req.body === 'string'
      ? JSON.parse(req.body || '{}')
      : (req.body || {});
    const requestedName = typeof bodyData.name === 'string' ? bodyData.name.trim().slice(0, 60) : '';
    const displayName = account.displayName || requestedName || email.split('@')[0];

    // 4. Generate official Firebase email verification link
    const verifyLink = await generateEmailVerificationLink(email, 'https://irishfishinghub.com/');

    // 5. Deliver directly via Gmail SMTP (irishfishinghub@gmail.com)
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: senderEmail,
        pass: emailPass
      }
    });

    await transporter.sendMail({
      from: `"Irish Fishing Hub" <${senderEmail}>`,
      replyTo: senderEmail,
      to: email,
      subject: 'Verify your Irish Fishing Hub email address',
      text:
        `Hi ${displayName},\n\n` +
        `Please verify your Irish Fishing Hub email address (${email}) by opening this link:\n` +
        `${verifyLink}\n\n` +
        `Once verified, return to Irish Fishing Hub and tap "Refresh Status" if it does not update automatically.\n\n` +
        `Tight lines,\nThe Irish Fishing Hub Team (${senderEmail})`,
      html: buildVerificationEmailHtml(displayName, email, verifyLink, senderEmail)
    });

    recentSendsByEmail.set(email, Date.now());
    // Opportunistic cleanup so map stays small in long-lived containers
    if (recentSendsByEmail.size > 500) {
      for (const [k, ts] of recentSendsByEmail.entries()) {
        if (now - ts > COOLDOWN_MS * 2) recentSendsByEmail.delete(k);
      }
    }

    return res.status(200).json({
      ok: true,
      sent: true,
      alreadyVerified: false,
      email,
      provider: 'smtp',
      sentAt: new Date().toISOString()
    });
  } catch (err) {
    console.error('[send-verification-email] Error:', err);
    return res.status(500).json({
      ok: false,
      code: 'send_failed',
      error: err.message || 'Could not send verification email right now.'
    });
  }
};
