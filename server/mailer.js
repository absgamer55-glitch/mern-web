// Sends email through any SMTP account (Gmail app password, Brevo, Zoho, your host...).
// Settings in server/.env:  SMTP_HOST, SMTP_PORT (587 or 465), SMTP_USER, SMTP_PASS, MAIL_FROM
const nodemailer = require('nodemailer');

const configured = () => !!(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);

let transport;
function getTransport() {
  if (!transport) {
    const port = Number(process.env.SMTP_PORT || 587);
    transport = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
      pool: true,
      maxConnections: 2,
      maxMessages: 100,
    });
  }
  return transport;
}

const fromAddress = () => process.env.MAIL_FROM || `FD Scents <${process.env.SMTP_USER}>`;
const clientUrl = () => (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/+$/, '');

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Plain text typed by the admin -> a clean branded email (and a text version). Nothing typed is ever treated as HTML.
function buildMarketingEmail({ subject, message, name, unsubscribeToken }) {
  const first = String(name || '').trim().split(/\s+/)[0] || 'there';
  const shop = `${clientUrl()}/shop`;
  const unsub = unsubscribeToken ? `${clientUrl()}/unsubscribe/${unsubscribeToken}` : `${clientUrl()}/profile`;
  const paragraphs = String(message).split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);

  const html = `<!doctype html><html><body style="margin:0;padding:0;background:#FAF7F2;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#FAF7F2;padding:24px 12px;">
<tr><td align="center">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:16px;overflow:hidden;font-family:Arial,Helvetica,sans-serif;color:#14100F;">
    <tr><td align="center" style="background:#14100F;padding:22px 16px;">
      <div style="font-family:Georgia,serif;font-size:30px;letter-spacing:6px;color:#C99A4B;font-weight:bold;line-height:1;">FD</div>
      <div style="font-size:10px;letter-spacing:6px;color:#ffffff;margin-top:6px;">SCENTS</div>
    </td></tr>
    <tr><td style="padding:28px 28px 8px 28px;font-size:16px;line-height:1.6;">
      <p style="margin:0 0 16px 0;">Hi ${esc(first)},</p>
      ${paragraphs.map((p) => `<p style="margin:0 0 16px 0;">${esc(p).replace(/\n/g, '<br>')}</p>`).join('\n      ')}
    </td></tr>
    <tr><td align="center" style="padding:8px 28px 30px 28px;">
      <a href="${esc(shop)}" style="display:inline-block;background:#14100F;color:#ffffff;text-decoration:none;padding:13px 28px;border-radius:999px;font-size:14px;font-weight:bold;">Shop fragrances</a>
    </td></tr>
    <tr><td style="background:#F3EBDD;padding:18px 28px;font-size:12px;line-height:1.5;color:#5b524c;">
      You are receiving this because you ticked the box to get emails from FD Scents when you created your account.
      <a href="${esc(unsub)}" style="color:#8F5E1C;">Unsubscribe</a>
    </td></tr>
  </table>
</td></tr></table></body></html>`;

  const textBody = `Hi ${first},\n\n${paragraphs.join('\n\n')}\n\nShop fragrances: ${shop}\n\n--\nYou are receiving this because you ticked the box to get emails from FD Scents.\nUnsubscribe: ${unsub}\n`;

  const headers = { 'List-Unsubscribe': `<${unsub}>` };
  if (process.env.PUBLIC_API_URL && unsubscribeToken) {
    headers['List-Unsubscribe'] = `<${process.env.PUBLIC_API_URL.replace(/\/+$/, '')}/auth/unsubscribe/${unsubscribeToken}>, <${unsub}>`;
    headers['List-Unsubscribe-Post'] = 'List-Unsubscribe=One-Click';
  }
  return { subject, html, text: textBody, headers };
}

async function sendMail({ to, subject, html, text, headers }) {
  return getTransport().sendMail({ from: fromAddress(), to, subject, html, text, headers });
}

// Password reset email: a plain, branded message with one button.
async function sendPasswordReset({ to, name, link }) {
  const first = String(name || '').trim().split(/\s+/)[0] || 'there';
  const html = `<div style="font-family:Arial,Helvetica,sans-serif;max-width:520px;margin:auto;padding:24px;color:#14100F">
<h2 style="font-family:Georgia,serif;margin:0 0 16px">Reset your password</h2>
<p>Hi ${esc(first)}, we got a request to reset your FD Scents password.</p>
<p><a href="${esc(link)}" style="display:inline-block;background:#14100F;color:#fff;text-decoration:none;padding:12px 26px;border-radius:999px;font-weight:bold">Choose a new password</a></p>
<p style="font-size:13px;color:#5b524c">This link works for 30 minutes. If you did not ask for it, ignore this email and your password stays the same.</p></div>`;
  const text = `Hi ${first},\n\nReset your FD Scents password: ${link}\n\nThis link works for 30 minutes. If you did not ask for it, ignore this email.`;
  return sendMail({ to, subject: 'Reset your FD Scents password', html, text });
}

module.exports = { configured, sendMail, buildMarketingEmail, sendPasswordReset, clientUrl };
