/**
 * Irish Fishing Hub - Reliable Self-Service Password Reset Email Sender
 * Vercel Serverless Function: POST /api/send-password-reset
 *
 * Generates an official Firebase Authentication password reset link via REST
 * and delivers a branded email directly through Gmail SMTP (irishfishinghub@gmail.com).
 * Avoids silent drops from Firebase's default noreply@irish-fishing-hub.firebaseapp.com
 * sender on Outlook/Hotmail, Yahoo, iCloud, Eir, and mobile mail providers.
 */

const nodemailer = require('nodemailer');
const { generatePasswordResetLink } = require('./_firebase-admin');

const COOLDOWN_MS = 60 * 1000;
const recentResetsByEmail = new Map();

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildResetEmailHtml(email, resetLink, senderEmail) {
  const safeEmail = escapeHtml(email);
  const safeHref = escapeHtml(resetLink);
  const safeSender = escapeHtml(senderEmail);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width,initial-scale=1.0">
  <title>Reset your Irish Fishing Hub password</title>
</head>
<body style="margin:0; padding:18px 12px; background-color:#07111e; font-family:Arial, Helvetica, sans-serif; -webkit-text-size-adjust:100%;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:580px; margin:0 auto; background-color:#0d1b2a; color:#e2e8f0; border-radius:14px; border:1px solid #1e3a5f; overflow:hidden;">
    <tr>
      <td align="center" style="background-color:#0a192f; padding:24px 28px; border-bottom:1px solid #1e3a5f;">
        <h1 style="margin:0; color:#00d4ff; font-size:22px; font-weight:700; font-family:Arial, Helvetica, sans-serif;">Irish Fishing Hub</h1>
        <p style="margin:6px 0 0; color:#94a3b8; font-size:13px; font-family:Arial, Helvetica, sans-serif;">Password Reset Request</p>
      </td>
    </tr>
    <tr>
      <td style="padding:28px;">
        <p style="margin:0 0 14px; font-size:15px; line-height:1.6; color:#e2e8f0;">Hi there,</p>
        <p style="margin:0 0 22px; font-size:14.5px; line-height:1.65; color:#cbd5e1;">
          We received a request to reset the password for your <strong>Irish Fishing Hub</strong> account (<strong>${safeEmail}</strong>). Tap the button below to choose a new password:
        </p>

        <table role="presentation" cellspacing="0" cellpadding="0" border="0" align="center" style="margin:24px auto;">
          <tr>
            <td align="center" bgcolor="#00d4ff" style="border-radius:10px; background-color:#00d4ff;">
              <a href="${safeHref}" target="_blank" rel="noopener noreferrer"
                 style="display:block; padding:15px 34px; font-family:Arial, Helvetica, sans-serif; font-size:16px; font-weight:bold; color:#071321; text-decoration:none; border-radius:10px; border:1px solid #00d4ff;">
                Reset My Password
              </a>
            </td>
          </tr>
        </table>

        <p style="margin:18px 0 12px; font-size:13px; line-height:1.6; color:#94a3b8;">
          If you didn't request a password reset, you can safely ignore this email — your password will remain unchanged.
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
    const bodyData = typeof req.body === 'string'
      ? JSON.parse(req.body || '{}')
      : (req.body || {});
    const email = String(bodyData.email || '').trim().toLowerCase();

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({
        ok: false,
        code: 'invalid_email',
        error: 'Please enter a valid email address.'
      });
    }

    const now = Date.now();
    const lastSentAt = recentResetsByEmail.get(email) || 0;
    const remainingMs = COOLDOWN_MS - (now - lastSentAt);
    if (remainingMs > 0) {
      const retryAfter = Math.ceil(remainingMs / 1000);
      return res.status(429).json({
        ok: false,
        code: 'rate_limited',
        retryAfter,
        error: `Please wait ${retryAfter} seconds before requesting another password reset email.`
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

    let resetLink;
    try {
      resetLink = await generatePasswordResetLink(email, 'https://irishfishinghub.com/');
    } catch (linkErr) {
      if (linkErr && linkErr.code === 'EMAIL_NOT_FOUND') {
        // Avoid user enumeration while still rate-limiting repeated probes
        recentResetsByEmail.set(email, Date.now());
        return res.status(200).json({
          ok: true,
          sent: true,
          email,
          provider: 'smtp',
          sentAt: new Date().toISOString()
        });
      }
      throw linkErr;
    }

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
      subject: 'Reset your Irish Fishing Hub password',
      text:
        `Hi there,\n\n` +
        `We received a request to reset the password for your Irish Fishing Hub account (${email}).\n` +
        `Open this link to choose a new password:\n${resetLink}\n\n` +
        `If you did not request this, you can safely ignore this email.\n\n` +
        `Tight lines,\nThe Irish Fishing Hub Team (${senderEmail})`,
      html: buildResetEmailHtml(email, resetLink, senderEmail)
    });

    recentResetsByEmail.set(email, Date.now());
    if (recentResetsByEmail.size > 500) {
      for (const [k, ts] of recentResetsByEmail.entries()) {
        if (now - ts > COOLDOWN_MS * 2) recentResetsByEmail.delete(k);
      }
    }

    return res.status(200).json({
      ok: true,
      sent: true,
      email,
      provider: 'smtp',
      sentAt: new Date().toISOString()
    });
  } catch (err) {
    console.error('[send-password-reset] Error:', err);
    return res.status(500).json({
      ok: false,
      code: 'send_failed',
      error: err.message || 'Could not send password reset email right now.'
    });
  }
};
