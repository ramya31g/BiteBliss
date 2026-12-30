const jwt = require('jsonwebtoken');
const { db } = require('../db');

const JWT_SECRET = () => process.env.JWT_SECRET || 'bitebliss-dev-secret-change-me';

function signToken(payload, expiresIn = '7d') {
  return jwt.sign(payload, JWT_SECRET(), { expiresIn });
}

function extractToken(req, cookieName) {
  if (req.cookies && req.cookies[cookieName]) {
    return req.cookies[cookieName];
  }
  const auth = req.headers.authorization || '';
  if (auth.startsWith('Bearer ')) {
    return auth.slice(7).trim();
  }
  return null;
}

function requireCustomer(req, res, next) {
  const token = extractToken(req, 'bb_customer_token');
  if (!token) {
    return res.status(401).json({ error: 'Please log in to continue.' });
  }
  try {
    const decoded = jwt.verify(token, JWT_SECRET());
    if (decoded.type !== 'customer') {
      return res.status(401).json({ error: 'Invalid customer session.' });
    }
    const customer = db
      .prepare('SELECT id, name, mobile, email, is_active, created_at FROM customers WHERE id = ?')
      .get(decoded.id);
    if (!customer || !customer.is_active) {
      return res.status(401).json({ error: 'Account not found or disabled.' });
    }
    req.customer = customer;
    next();
  } catch {
    return res.status(401).json({ error: 'Session expired. Please log in again.' });
  }
}

function optionalCustomer(req, res, next) {
  const token = extractToken(req, 'bb_customer_token');
  if (!token) {
    req.customer = null;
    return next();
  }
  try {
    const decoded = jwt.verify(token, JWT_SECRET());
    if (decoded.type === 'customer') {
      const customer = db
        .prepare('SELECT id, name, mobile, email, is_active FROM customers WHERE id = ?')
        .get(decoded.id);
      if (customer && customer.is_active) {
        req.customer = customer;
      }
    }
  } catch {
    req.customer = null;
  }
  next();
}

function requireAdmin(req, res, next) {
  const token = extractToken(req, 'bb_admin_token');
  if (!token) {
    return res.status(401).json({ error: 'Admin authentication required.' });
  }
  try {
    const decoded = jwt.verify(token, JWT_SECRET());
    if (decoded.type !== 'admin') {
      return res.status(403).json({ error: 'Admin access required.' });
    }
    const admin = db
      .prepare('SELECT id, name, username, email, role, is_active, last_login_at FROM admins WHERE id = ?')
      .get(decoded.id);
    if (!admin || !admin.is_active) {
      return res.status(401).json({ error: 'Admin account inactive.' });
    }
    req.admin = admin;
    next();
  } catch {
    return res.status(401).json({ error: 'Admin session expired. Please sign in again.' });
  }
}

function cookieOptions(maxAgeMs = 7 * 24 * 60 * 60 * 1000) {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: maxAgeMs,
    path: '/',
  };
}

module.exports = {
  signToken,
  requireCustomer,
  optionalCustomer,
  requireAdmin,
  cookieOptions,
};
