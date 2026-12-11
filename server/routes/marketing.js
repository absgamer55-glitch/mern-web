// Admin only: email everyone who ticked "send me offers" when they created their account.
const router = require('express').Router();
const User = require('../models/User');
const Campaign = require('../models/Campaign');
const { protect, adminOnly } = require('../middleware/auth');
const mailer = require('../mailer');
const v = require('../validate');
const limit = require('../rateLimit');

router.use(protect, adminOnly);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const DELAY_MS = Math.max(0, Number(process.env.MAIL_DELAY_MS ?? 400)); // gentle pace so the mail provider does not block us
let busy = false; // one campaign at a time

router.get('/summary', async (req, res, next) => {
  try {
    const [subscribers, campaigns] = await Promise.all([
      User.countDocuments({ marketingOptIn: true }),
      Campaign.find().sort({ createdAt: -1 }).limit(10).select('-message'),
    ]);
    res.json({ subscribers, campaigns, mailConfigured: mailer.configured(), sending: busy });
  } catch (e) { next(e); }
});

async function run(campaignId) {
  busy = true;
  const campaign = await Campaign.findById(campaignId);
  try {
    const cursor = User.find({ marketingOptIn: true }).select('name email unsubscribeToken').lean().cursor();
    let n = 0;
    for await (const u of cursor) {
      try {
        await mailer.sendMail({ to: u.email, ...mailer.buildMarketingEmail({ subject: campaign.subject, message: campaign.message, name: u.name, unsubscribeToken: u.unsubscribeToken }) });
        campaign.sent += 1;
      } catch (e) {
        campaign.failed += 1;
        if (campaign.errors.length < 20) campaign.errors.push(`${u.email}: ${String(e.message).slice(0, 160)}`);
        // The provider is refusing everything (wrong password, daily limit): stop instead of failing for every customer.
        if (campaign.failed >= 10 && campaign.sent === 0) break;
      }
      n += 1;
      if (n % 5 === 0) await campaign.save();
      if (DELAY_MS) await sleep(DELAY_MS);
    }
    campaign.status = campaign.sent === 0 && campaign.failed > 0 ? 'failed' : 'done';
  } catch (e) {
    console.error('Campaign error:', e);
    campaign.status = 'failed';
    campaign.errors.push(String(e.message).slice(0, 160));
  } finally {
    campaign.finishedAt = new Date();
    await campaign.save().catch(() => {});
    busy = false;
  }
}

router.post('/send', limit.mailSend, async (req, res, next) => {
  try {
    if (!mailer.configured()) return res.status(503).json({ message: 'Email is not set up yet. Add SMTP_HOST, SMTP_USER and SMTP_PASS to server/.env and restart the server.' });
    const subject = v.line(req.body.subject, 'Subject', { required: true, min: 3, max: 150 });
    const message = v.text(req.body.message, 'Message', { required: true, min: 10, max: 5000 });

    if (req.body.test === true) { // preview: only to the admin
      const me = await User.findById(req.user._id).select('name email unsubscribeToken');
      await mailer.sendMail({ to: me.email, ...mailer.buildMarketingEmail({ subject: `[Test] ${subject}`, message, name: me.name, unsubscribeToken: me.unsubscribeToken }) });
      return res.json({ ok: true, test: true, to: me.email });
    }

    if (busy) return res.status(409).json({ message: 'An email is still being sent. Wait for it to finish.' });
    const total = await User.countDocuments({ marketingOptIn: true });
    if (!total) return res.status(400).json({ message: 'Nobody has ticked the email box yet.' });
    const campaign = await Campaign.create({ subject, message, sentBy: req.user._id, total });
    run(campaign._id); // sends in the background; the admin page shows progress
    res.status(202).json(campaign);
  } catch (e) {
    if (e.code === 'EAUTH' || e.code === 'ESOCKET' || e.code === 'ECONNECTION' || e.responseCode)
      return res.status(502).json({ message: `The email server refused the message: ${String(e.message).slice(0, 160)}` });
    next(e);
  }
});

module.exports = router;
