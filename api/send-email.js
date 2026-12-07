/**
 * Irish Fishing Hub - Direct Admin Email Sender
 * Vercel Serverless Function: POST /api/send-email
 *
 * Allows authenticated Admins to send single member emails, test emails, or
 * member broadcasts directly from the Admin Dashboard via Gmail SMTP (nodemailer)
 * without opening Gmail manually. Preserves all paragraph spacing, blank lines,
 * line breaks, and indentation across Gmail, Apple Mail, and Outlook.
 */

const nodemailer = require('nodemailer');
const { getFirebaseAdmin, verifyAdminRequest } = require('./_firebase-admin');

const OBVIOUS_BAD_TLDS = ['.con', '.xom', '.comc', '.cmo', '.ocm', '.vom', '.coom'];
const OBVIOUS_BAD_DOMAINS = ['ail.com', 'gmai.com', 'gmial.com', 'gamil.com', 'hotmial.com', 'outlok.com'];
const BCC_BATCH_SIZE = 45;

function isValidSendableEmail(raw) {
  if (typeof raw !== 'string') return false;
  const email = raw.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return false;
  const domain = email.split('@')[1];
  if (OBVIOUS_BAD_TLDS.some(tld => domain.endsWith(tld))) return false;
  if (OBVIOUS_BAD_DOMAINS.includes(domain)) return false;
  return true;
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function preserveSpacesAndAutoLink(escapedLine) {
  // Preserve leading spaces and consecutive spaces so indentation & gaps never collapse
  let out = escapedLine
    .replace(/^ +/g, (m) => '&nbsp;'.repeat(m.length))
    .replace(/  +/g, (m) => ' ' + '&nbsp;'.repeat(m.length - 1));

  // Turn bare https:// or http:// URLs into clickable links
  out = out.replace(
    /(https?:\/\/[^\s<>"']+)/gi,
    '<a href="$1" target="_blank" rel="noopener noreferrer" style="color:#00d4ff; text-decoration:underline;">$1</a>'
  );
  return out;
}

/**
 * Converts plain text into bulletproof spaced HTML email markup where every
 * line break, blank line, paragraph gap, and multiple-space run is preserved
 * across Gmail, Apple Mail, Yahoo Mail, and Outlook.
 */
function formatBodyToSpacedHtml(rawText) {
  const normalized = String(rawText || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const lines = normalized.split('\n');

  const htmlParts = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.trim() === '') {
      // Explicit non-collapsing vertical spacer for every blank line
      htmlParts.push(
        '<div style="height:18px; line-height:18px; font-size:18px; mso-line-height-rule:exactly;">&nbsp;</div>'
      );
    } else {
      const escaped = escapeHtml(line);
      const formatted = preserveSpacesAndAutoLink(escaped);
      const isBullet = /^\s*([-•*]|\d+\.)\s+/.test(line);
      const indentStyle = isBullet ? 'padding-left:14px;' : '';
      htmlParts.push(
        `<p style="margin:0 0 8px 0; padding:0; ${indentStyle} font-family:Arial, Helvetica, sans-serif; font-size:15px; line-height:1.7; color:#e2e8f0; white-space:pre-wrap; word-wrap:break-word;">${formatted}</p>`
      );
    }
  }
  return htmlParts.join('\n');
}

function buildBrandedEmailHtml(subject, rawBody) {
  const safeSubject = escapeHtml(subject);
  const bodyHtml = formatBodyToSpacedHtml(rawBody);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width,initial-scale=1.0">
  <title>${safeSubject}</title>
</head>
<body style="margin:0; padding:20px 12px; background-color:#07111e; font-family:Arial, Helvetica, sans-serif; -webkit-text-size-adjust:100%;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:620px; margin:0 auto; background-color:#0d1b2a; color:#e2e8f0; border-radius:14px; border:1px solid #1e3a5f; overflow:hidden;">
    <tr>
      <td align="center" style="background-color:#0a192f; padding:24px 28px; border-bottom:1px solid #1e3a5f;">
        <h1 style="margin:0; color:#00d4ff; font-size:22px; font-weight:700; font-family:Arial, Helvetica, sans-serif; letter-spacing:0.3px;">Irish Fishing Hub</h1>
        <p style="margin:6px 0 0; color:#94a3b8; font-size:13px; font-family:Arial, Helvetica, sans-serif;">${safeSubject}</p>
      </td>
    </tr>
    <tr>
      <td style="padding:30px 30px 26px 30px; background-color:#0d1b2a;">
        ${bodyHtml}
      </td>
    </tr>
    <tr>
      <td align="center" style="background-color:#091524; padding:18px 24px; border-top:1px solid #1e3a5f; font-size:12px; line-height:1.6; color:#94a3b8; font-family:Arial, Helvetica, sans-serif;">
        <p style="margin:0 0 4px 0;">Sent from <strong style="color:#cbd5e1;">Irish Fishing Hub</strong></p>
        <p style="margin:0;">
          <a href="https://irishfishinghub.com/" target="_blank" rel="noopener noreferrer" style="color:#00d4ff; text-decoration:none;">irishfishinghub.com</a>
          &nbsp;&bull;&nbsp;
          <a href="mailto:irishfishinghub@gmail.com" style="color:#94a3b8; text-decoration:none;">irishfishinghub@gmail.com</a>
        </p>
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
    // 1. Verify caller is an authenticated Admin
    const adminCheck = await verifyAdminRequest(req);
    if (!adminCheck.ok) {
      return res.status(adminCheck.status).json({ ok: false, error: adminCheck.error });
    }

    const senderEmail = (process.env.EMAIL_USER || 'irishfishinghub@gmail.com').trim();
    const emailPass = (process.env.EMAIL_PASS || '').trim();
    if (!emailPass) {
      return res.status(500).json({
        ok: false,
        error: 'Email server credentials (EMAIL_PASS) are not configured on Vercel yet.'
      });
    }

    const bodyData = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const subject = String(bodyData.subject || '').trim();
    // Do NOT trim internal newlines or leading spaces — only trim trailing EOF whitespace if needed
    const rawText = String(bodyData.body || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    const mode = String(bodyData.mode || 'single').toLowerCase(); // 'single' | 'test' | 'broadcast'
    const audience = String(bodyData.audience || 'all').toLowerCase(); // 'all' | 'verified' | 'unverified'

    if (!subject || !rawText.trim()) {
      return res.status(400).json({ ok: false, error: 'Please provide both a subject and a message body.' });
    }

    // 2. Build recipient list
    let recipients = [];
    let skipped = [];

    if (mode === 'test') {
      recipients = [adminCheck.email || senderEmail];
    } else if (mode === 'single') {
      const target = String(bodyData.to || '').trim().toLowerCase();
      if (!isValidSendableEmail(target)) {
        return res.status(400).json({ ok: false, error: `Invalid recipient email address: ${target || '(empty)'}` });
      }
      recipients = [target];
    } else if (mode === 'broadcast') {
      const { db } = getFirebaseAdmin();
      const usersSnap = await db.ref('users').once('value');
      const usersObj = usersSnap.val() || {};
      const seen = new Set();

      for (const u of Object.values(usersObj)) {
        if (!u || typeof u !== 'object' || u.active === false) continue;
        const email = String(u.email || '').trim().toLowerCase();
        if (!email || seen.has(email)) continue;

        if (audience === 'verified' && u.emailVerified !== true) continue;
        if (audience === 'unverified' && u.emailVerified === true) continue;

        if (!isValidSendableEmail(email)) {
          skipped.push(email);
          continue;
        }
        seen.add(email);
        recipients.push(email);
      }
    } else {
      return res.status(400).json({ ok: false, error: 'Invalid send mode.' });
    }

    if (recipients.length === 0) {
      return res.status(400).json({ ok: false, error: 'No valid recipients matched your selection.' });
    }

    // 3. Configure Gmail SMTP transporter
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: senderEmail,
        pass: emailPass
      }
    });

    const finalSubject = mode === 'test' && !subject.startsWith('[TEST]') ? `[TEST] ${subject}` : subject;
    const htmlContent = buildBrandedEmailHtml(subject, rawText);

    // 4. Send email(s)
    if (mode === 'single' || mode === 'test') {
      await transporter.sendMail({
        from: `"Irish Fishing Hub" <${senderEmail}>`,
        to: recipients[0],
        replyTo: senderEmail,
        subject: finalSubject,
        text: rawText,
        html: htmlContent
      });

      return res.status(200).json({
        ok: true,
        mode,
        sentCount: 1,
        skippedCount: 0,
        recipient: recipients[0],
        sentAt: new Date().toISOString()
      });
    }

    // Broadcast in BCC batches so recipients stay private & Gmail SMTP stays happy
    let sentCount = 0;
    let batchCount = 0;
    const failedBatches = [];

    for (let i = 0; i < recipients.length; i += BCC_BATCH_SIZE) {
      const batch = recipients.slice(i, i + BCC_BATCH_SIZE);
      batchCount++;
      try {
        await transporter.sendMail({
          from: `"Irish Fishing Hub" <${senderEmail}>`,
          to: senderEmail,
          bcc: batch.join(', '),
          replyTo: senderEmail,
          subject: finalSubject,
          text: rawText,
          html: htmlContent
        });
        sentCount += batch.length;
      } catch (batchErr) {
        console.error(`[send-email] Batch ${batchCount} failed:`, batchErr.message);
        failedBatches.push({ batch: batchCount, count: batch.length, error: batchErr.message });
      }
      // Small breather between batches
      if (i + BCC_BATCH_SIZE < recipients.length) {
        await new Promise(r => setTimeout(r, 400));
      }
    }

    return res.status(200).json({
      ok: failedBatches.length === 0,
      mode: 'broadcast',
      audience,
      sentCount,
      batchCount,
      skippedCount: skipped.length,
      failedBatches,
      sentAt: new Date().toISOString()
    });
  } catch (err) {
    console.error('[send-email] Fatal error:', err);
    return res.status(500).json({ ok: false, error: err.message || 'Failed to send email.' });
  }
};
