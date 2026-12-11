const router = require('express').Router();
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { protect } = require('../middleware/auth');
const v = require('../validate');
const limit = require('../rateLimit');

const sign = (user) => jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' });
const publicUser = (u) => ({ id: u._id, name: u.name, email: u.email, role: u.role, marketingOptIn: !!u.marketingOptIn });
const newToken = () => crypto.randomBytes(24).toString('hex');

// Turns email offers on (remembering when and giving the user a personal unsubscribe key) or off.
function setMarketing(user, on) {
  if (on) {
    if (!user.marketingOptIn) user.marketingOptInAt = new Date();
    user.marketingOptIn = true;
    if (!user.unsubscribeToken) user.unsubscribeToken = newToken();
  } else {
    user.marketingOptIn = false;
  }
}

router.post('/register', limit.register, async (req, res, next) => {
  try {
    const name = v.line(req.body.name, 'Name', { required: true, min: 2, max: 80 });
    const email = v.email(req.body.email);
    const password = v.password(req.body.password);
    if (await User.findOne({ email })) return res.status(409).json({ message: 'That email already has an account' });
    const user = new User({ name, email, password: await bcrypt.hash(password, 10) });
    setMarketing(user, v.flag(req.body.marketingOptIn)); // only an explicit tick counts
    await user.save();
    res.status(201).json({ token: sign(user), user: publicUser(user) });
  } catch (e) { next(e); }
});

router.post('/login', limit.loginIp, limit.loginAccount, async (req, res, next) => {
  try {
    const email = v.email(req.body.email);
    const password = typeof req.body.password === 'string' ? req.body.password : '';
    const user = await User.findOne({ email });
    if (!user || !password || !(await bcrypt.compare(password, user.password)))
      return res.status(401).json({ message: 'Email or password is wrong' });
    res.json({ token: sign(user), user: publicUser(user) });
  } catch (e) {
    if (e.name === 'InputError') return res.status(401).json({ message: 'Email or password is wrong' });
    next(e);
  }
});

router.get('/me', protect, (req, res) => res.json({ user: publicUser(req.user) }));

router.put('/me', protect, limit.accountChange, async (req, res, next) => {
  try {
    const { name, email, currentPassword, newPassword, marketingOptIn } = req.body;
    const user = await User.findById(req.user._id);
    if (name !== undefined) user.name = v.line(name, 'Name', { required: true, min: 2, max: 80 });
    if (email !== undefined) {
      const nextEmail = v.email(email);
      if (nextEmail !== user.email) {
        if (await User.findOne({ email: nextEmail })) return res.status(409).json({ message: 'That email already has an account' });
        user.email = nextEmail;
      }
    }
    if (marketingOptIn !== undefined) {
      if (typeof marketingOptIn !== 'boolean') return res.status(400).json({ message: 'Email preference is not valid' });
      setMarketing(user, marketingOptIn);
    }
    if (newPassword) {
      if (typeof currentPassword !== 'string' || !(await bcrypt.compare(currentPassword, user.password)))
        return res.status(400).json({ message: 'Current password is wrong' });
      user.password = await bcrypt.hash(v.password(newPassword, 'New password'), 10);
    }
    await user.save();
    res.json({ user: publicUser(user) });
  } catch (e) { next(e); }
});

// The "Unsubscribe" link in every email. No sign-in needed; the long random key in the link is the proof.
// POST (not GET) so email scanners that open links cannot unsubscribe people by accident.
router.post('/unsubscribe/:token', limit.unsubscribe, async (req, res, next) => {
  try {
    const token = String(req.params.token || '');
    if (!/^[a-f0-9]{48}$/.test(token)) return res.status(404).json({ message: 'This unsubscribe link is not valid' });
    const user = await User.findOneAndUpdate({ unsubscribeToken: token }, { marketingOptIn: false });
    if (!user) return res.status(404).json({ message: 'This unsubscribe link is not valid' });
    res.json({ ok: true });
  } catch (e) { next(e); }
});

module.exports = router;
