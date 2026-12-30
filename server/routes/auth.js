const express = require('express');
const crypto = require('node:crypto');
const bcrypt = require('bcryptjs');
const rateLimit = require('express-rate-limit');
const { db } = require('../db');
const { signToken, requireCustomer, cookieOptions } = require('../middleware/auth');
const { hashOtp, generateOtpCode, sendOtpSms } = require('../services/sms');

const router = express.Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: { error: 'Too many authentication attempts. Please try again shortly.' },
});

const otpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { error: 'Too many OTP requests. Please try again after a few minutes.' },
});

function normalizeMobile(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  return digits;
}

function validatePasswordStrength(password) {
  const p = String(password || '');
  if (p.length < 8) return 'Password must be at least 8 characters long.';
  if (!/[A-Z]/.test(p)) return 'Password must include at least one uppercase letter.';
  if (!/[a-z]/.test(p)) return 'Password must include at least one lowercase letter.';
  if (!/\d/.test(p)) return 'Password must include at least one number.';
  if (!/[^A-Za-z0-9]/.test(p)) return 'Password must include at least one special character.';
  return null;
}

function hashResetToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}

function sanitizeCustomer(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    mobile: row.mobile,
    email: row.email,
    is_active: Boolean(row.is_active),
    created_at: row.created_at,
  };
}

// ============ CUSTOMER EMAIL + PASSWORD REGISTRATION ============
// POST /api/auth/register
router.post('/register', authLimiter, (req, res) => {
  try {
    const name = String(req.body.name || req.body.full_name || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const mobile = normalizeMobile(req.body.mobile);
    const password = String(req.body.password || '');
    const confirmPassword = String(req.body.confirm_password ?? req.body.confirmPassword ?? '');

    if (!name || name.length < 2) {
      return res.status(400).json({ error: 'Please enter your full name (at least 2 characters).' });
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    if (!/^[6-9]\d{9}$/.test(mobile)) {
      return res.status(400).json({ error: 'Please enter a valid 10-digit mobile number.' });
    }
    const pwdErr = validatePasswordStrength(password);
    if (pwdErr) {
      return res.status(400).json({ error: pwdErr });
    }
    if (password !== confirmPassword) {
      return res.status(400).json({ error: 'Password and confirm password do not match.' });
    }

    const existingEmail = db.prepare('SELECT id FROM customers WHERE LOWER(email) = ?').get(email);
    if (existingEmail) {
      return res.status(409).json({ error: 'An account with this email address already exists. Please log in instead.' });
    }

    const existingMobile = db.prepare('SELECT id, password_hash FROM customers WHERE mobile = ?').get(mobile);
    if (existingMobile && existingMobile.password_hash) {
      return res.status(409).json({ error: 'An account with this mobile number already exists. Please log in instead.' });
    }

    const passwordHash = bcrypt.hashSync(password, 12);
    let customerId;

    if (existingMobile) {
      // Upgrade an earlier OTP-only customer record cleanly
      db.prepare("UPDATE customers SET name = ?, email = ?, password_hash = ?, updated_at = datetime('now') WHERE id = ?").run(
        name,
        email,
        passwordHash,
        existingMobile.id
      );
      customerId = existingMobile.id;
    } else {
      const info = db
        .prepare('INSERT INTO customers (name, email, mobile, password_hash) VALUES (?, ?, ?, ?)')
        .run(name, email, mobile, passwordHash);
      customerId = Number(info.lastInsertRowid);
    }

    const customer = sanitizeCustomer(
      db.prepare('SELECT id, name, mobile, email, is_active, created_at FROM customers WHERE id = ?').get(customerId)
    );

    const token = signToken({ type: 'customer', id: customer.id, mobile: customer.mobile, email: customer.email }, '7d');
    res.cookie('bb_customer_token', token, cookieOptions(7 * 24 * 60 * 60 * 1000));

    res.status(201).json({
      success: true,
      message: 'Account created! Welcome to BiteBliss!',
      customer,
      token,
    });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ error: 'Could not create account. Please try again.' });
  }
});

// ============ CUSTOMER EMAIL + PASSWORD LOGIN ============
// POST /api/auth/login
router.post('/login', authLimiter, (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  const rememberMe = Boolean(req.body.remember_me ?? req.body.rememberMe);

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }
  if (!password) {
    return res.status(400).json({ error: 'Please enter your password.' });
  }

  const row = db.prepare('SELECT * FROM customers WHERE LOWER(email) = ?').get(email);
  if (!row || !row.password_hash || !bcrypt.compareSync(password, row.password_hash)) {
    return res.status(401).json({ error: 'Invalid email address or password.' });
  }
  if (!row.is_active) {
    return res.status(403).json({ error: 'Your account has been disabled. Please contact support.' });
  }

  const maxAgeMs = rememberMe ? 30 * 24 * 60 * 60 * 1000 : 24 * 60 * 60 * 1000;
  const expiresIn = rememberMe ? '30d' : '24h';
  const customer = sanitizeCustomer(row);
  const token = signToken({ type: 'customer', id: customer.id, mobile: customer.mobile, email: customer.email }, expiresIn);

  // Ensure any admin cookie is not conflated — customer cookie is strictly separate
  res.cookie('bb_customer_token', token, cookieOptions(maxAgeMs));

  res.json({
    success: true,
    customer,
    token,
  });
});

// ============ CUSTOMER FORGOT / RESET PASSWORD ============
// POST /api/auth/forgot-password
router.post('/forgot-password', authLimiter, (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }

  const user = db.prepare('SELECT id, email FROM customers WHERE LOWER(email) = ?').get(email);
  let devNotice = null;
  if (user) {
    const rawCode = String(crypto.randomInt(100000, 1000000));
    const tokenHash = hashResetToken(rawCode);
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();
    db.prepare(
      "INSERT INTO password_resets (account_type, account_id, email, token_hash, expires_at) VALUES ('customer', ?, ?, ?, ?)"
    ).run(user.id, user.email, tokenHash, expiresAt);

    if (process.env.NODE_ENV !== 'production') {
      console.log(`\n[BiteBliss DEV Password Reset] Customer: ${user.email} | Code: ${rawCode} | Expires in 15 min\n`);
      devNotice = 'Reset code logged to server console (configure SMTP/SMS for live delivery).';
    }
  }

  res.json({
    success: true,
    message: 'If an account matches that email, a 6-digit password reset code has been sent.',
    ...(devNotice ? { devNotice } : {}),
  });
});

// POST /api/auth/reset-password
router.post('/reset-password', authLimiter, (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const code = String(req.body.code || '').trim();
  const newPassword = String(req.body.new_password || req.body.password || '');
  const confirmPassword = String(req.body.confirm_password ?? req.body.confirmPassword ?? '');

  if (!email || !code) {
    return res.status(400).json({ error: 'Email and 6-digit reset code are required.' });
  }
  const pwdErr = validatePasswordStrength(newPassword);
  if (pwdErr) return res.status(400).json({ error: pwdErr });
  if (newPassword !== confirmPassword) {
    return res.status(400).json({ error: 'New password and confirmation do not match.' });
  }

  const record = db
    .prepare(
      "SELECT * FROM password_resets WHERE account_type = 'customer' AND LOWER(email) = ? AND used = 0 ORDER BY id DESC LIMIT 1"
    )
    .get(email);

  if (!record || new Date(record.expires_at) < new Date() || record.token_hash !== hashResetToken(code)) {
    return res.status(400).json({ error: 'Invalid or expired reset code. Please request a new one.' });
  }

  const hash = bcrypt.hashSync(newPassword, 12);
  db.prepare("UPDATE customers SET password_hash = ?, updated_at = datetime('now') WHERE id = ?").run(hash, record.account_id);
  db.prepare('UPDATE password_resets SET used = 1 WHERE id = ?').run(record.id);

  res.json({ success: true, message: 'Password updated! You can now sign in with your new password.' });
});

// ============ OPTIONAL MOBILE OTP ENDPOINTS (kept for backwards compatibility) ============
router.post('/otp/send', otpLimiter, async (req, res) => {
  try {
    const mobile = normalizeMobile(req.body.mobile);
    if (!/^[6-9]\d{9}$/.test(mobile)) {
      return res.status(400).json({ error: 'Please enter a valid 10-digit mobile number.' });
    }
    const latest = db
      .prepare('SELECT created_at FROM otp_verifications WHERE mobile = ? ORDER BY id DESC LIMIT 1')
      .get(mobile);
    if (latest) {
      const elapsedSec = (Date.now() - new Date(latest.created_at + 'Z').getTime()) / 1000;
      if (elapsedSec < 30) {
        const wait = Math.ceil(30 - elapsedSec);
        return res.status(429).json({
          error: `Please wait ${wait} seconds before requesting a new OTP.`,
          retryAfter: wait,
        });
      }
    }
    const otp = generateOtpCode();
    const otpHash = hashOtp(otp, mobile);
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();
    db.prepare('INSERT INTO otp_verifications (mobile, otp_hash, expires_at) VALUES (?, ?, ?)').run(
      mobile,
      otpHash,
      expiresAt
    );
    const delivery = await sendOtpSms(mobile, otp);
    res.json({
      success: true,
      message: 'OTP sent successfully.',
      expiresIn: 300,
      cooldown: 30,
      provider: delivery.provider,
      ...(delivery.devNotice ? { devNotice: delivery.devNotice } : {}),
    });
  } catch (err) {
    console.error('OTP send error:', err);
    res.status(500).json({ error: err.message || 'Failed to send OTP. Please try again.' });
  }
});

router.post('/otp/verify', (req, res) => {
  const mobile = normalizeMobile(req.body.mobile);
  const otp = String(req.body.otp || '').trim();
  const name = String(req.body.name || '').trim();

  if (!/^[6-9]\d{9}$/.test(mobile) || !/^\d{6}$/.test(otp)) {
    return res.status(400).json({ error: 'Invalid mobile number or OTP.' });
  }
  const record = db
    .prepare('SELECT * FROM otp_verifications WHERE mobile = ? AND verified = 0 ORDER BY id DESC LIMIT 1')
    .get(mobile);
  if (!record || new Date(record.expires_at) < new Date()) {
    return res.status(400).json({ error: 'OTP expired or missing. Please request a new OTP.' });
  }
  if (record.attempts >= record.max_attempts) {
    return res.status(429).json({ error: 'Too many invalid attempts. Please request a new OTP.' });
  }
  if (hashOtp(otp, mobile) !== record.otp_hash) {
    db.prepare('UPDATE otp_verifications SET attempts = attempts + 1 WHERE id = ?').run(record.id);
    return res.status(400).json({ error: 'Incorrect OTP.' });
  }
  db.prepare('UPDATE otp_verifications SET verified = 1 WHERE id = ?').run(record.id);

  let customer = db
    .prepare('SELECT id, name, mobile, email, is_active, created_at FROM customers WHERE mobile = ?')
    .get(mobile);
  if (!customer) {
    const info = db.prepare('INSERT INTO customers (mobile, name) VALUES (?, ?)').run(mobile, name || '');
    customer = db.prepare('SELECT id, name, mobile, email, is_active, created_at FROM customers WHERE id = ?').get(info.lastInsertRowid);
  }
  const token = signToken({ type: 'customer', id: customer.id, mobile: customer.mobile }, '7d');
  res.cookie('bb_customer_token', token, cookieOptions());
  res.json({ success: true, customer: sanitizeCustomer(customer), token });
});

// ============ PROFILE & ADDRESSES ============
router.get('/me', requireCustomer, (req, res) => {
  const addresses = db
    .prepare('SELECT * FROM addresses WHERE customer_id = ? ORDER BY is_default DESC, id DESC')
    .all(req.customer.id);
  res.json({ customer: req.customer, addresses });
});

router.put('/profile', requireCustomer, (req, res) => {
  const name = String(req.body.name || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }
  db.prepare("UPDATE customers SET name = ?, email = ?, updated_at = datetime('now') WHERE id = ?").run(
    name,
    email,
    req.customer.id
  );
  const updated = db
    .prepare('SELECT id, name, mobile, email, is_active, created_at FROM customers WHERE id = ?')
    .get(req.customer.id);
  res.json({ success: true, customer: sanitizeCustomer(updated) });
});

router.post('/addresses', requireCustomer, (req, res) => {
  const { label = 'Home', full_name, mobile, address_line, landmark = '', city, pincode, is_default = false } = req.body;
  if (!full_name || !mobile || !address_line || !city || !pincode) {
    return res.status(400).json({ error: 'Please fill in all required address fields.' });
  }
  if (is_default) {
    db.prepare('UPDATE addresses SET is_default = 0 WHERE customer_id = ?').run(req.customer.id);
  }
  const info = db
    .prepare(
      'INSERT INTO addresses (customer_id, label, full_name, mobile, address_line, landmark, city, pincode, is_default) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
    )
    .run(req.customer.id, label, full_name, mobile, address_line, landmark, city, pincode, is_default ? 1 : 0);
  const addresses = db
    .prepare('SELECT * FROM addresses WHERE customer_id = ? ORDER BY is_default DESC, id DESC')
    .all(req.customer.id);
  res.status(201).json({ success: true, id: Number(info.lastInsertRowid), addresses });
});

router.delete('/addresses/:id', requireCustomer, (req, res) => {
  db.prepare('DELETE FROM addresses WHERE id = ? AND customer_id = ?').run(req.params.id, req.customer.id);
  const addresses = db
    .prepare('SELECT * FROM addresses WHERE customer_id = ? ORDER BY is_default DESC, id DESC')
    .all(req.customer.id);
  res.json({ success: true, addresses });
});

router.post('/logout', (_req, res) => {
  res.clearCookie('bb_customer_token', { path: '/' });
  res.json({ success: true });
});

module.exports = router;
