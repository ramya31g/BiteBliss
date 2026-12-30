const express = require('express');
const { db } = require('../db');
const { optionalCustomer, requireCustomer } = require('../middleware/auth');
const { formatProduct } = require('../services/pricing');

const router = express.Router();

// GET /api/categories
router.get('/categories', (req, res) => {
  const { type } = req.query;
  let sql = `
    SELECT c.*,
      (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id AND p.is_available = 1) AS product_count
    FROM categories c
    WHERE c.is_active = 1
  `;
  const params = [];
  if (type === 'cake' || type === 'dessert') {
    sql += ' AND c.type = ?';
    params.push(type);
  }
  sql += ' ORDER BY c.sort_order ASC, c.name ASC';
  const categories = db.prepare(sql).all(...params);
  res.json({ categories });
});

// GET /api/products
router.get('/products', (req, res) => {
  const {
    q = '',
    type = '',
    category = '',
    eggless = '',
    bestseller = '',
    featured = '',
    isNew = '',
    offer = '',
    available = '',
    minPrice,
    maxPrice,
    minRating,
    sort = 'popular',
    limit = 60,
    offset = 0,
  } = req.query;

  let sql = `
    SELECT p.*, c.name AS category_name, c.slug AS category_slug
    FROM products p
    JOIN categories c ON p.category_id = c.id
    WHERE 1=1
  `;
  const params = [];

  if (type === 'cake' || type === 'dessert') {
    sql += ' AND p.type = ?';
    params.push(type);
  }
  if (category) {
    if (/^\d+$/.test(category)) {
      sql += ' AND p.category_id = ?';
      params.push(Number(category));
    } else {
      sql += ' AND c.slug = ?';
      params.push(category);
    }
  }
  if (q && String(q).trim()) {
    const like = `%${String(q).trim().toLowerCase()}%`;
    sql += ' AND (LOWER(p.name) LIKE ? OR LOWER(p.short_description) LIKE ? OR LOWER(p.flavours) LIKE ? OR LOWER(c.name) LIKE ?)';
    params.push(like, like, like, like);
  }
  if (eggless === 'true' || eggless === '1') {
    sql += ' AND (p.is_eggless_available = 1 OR p.is_eggless_only = 1)';
  }
  if (bestseller === 'true' || bestseller === '1') {
    sql += ' AND p.is_bestseller = 1';
  }
  if (featured === 'true' || featured === '1') {
    sql += ' AND p.is_featured = 1';
  }
  if (isNew === 'true' || isNew === '1') {
    sql += ' AND p.is_new = 1';
  }
  if (offer === 'true' || offer === '1') {
    sql += ' AND (p.is_special_offer = 1 OR (p.discount_price IS NOT NULL AND p.discount_price < p.base_price))';
  }
  if (available === 'true' || available === '1') {
    sql += ' AND p.is_available = 1 AND p.stock > 0';
  }
  if (minPrice !== undefined && minPrice !== '') {
    sql += ' AND COALESCE(p.discount_price, p.base_price) >= ?';
    params.push(Number(minPrice));
  }
  if (maxPrice !== undefined && maxPrice !== '') {
    sql += ' AND COALESCE(p.discount_price, p.base_price) <= ?';
    params.push(Number(maxPrice));
  }
  if (minRating !== undefined && minRating !== '') {
    sql += ' AND p.rating_avg >= ?';
    params.push(Number(minRating));
  }

  const orderMap = {
    popular: 'p.is_bestseller DESC, p.rating_count DESC, p.id ASC',
    price_asc: 'COALESCE(p.discount_price, p.base_price) ASC',
    price_desc: 'COALESCE(p.discount_price, p.base_price) DESC',
    rating: 'p.rating_avg DESC, p.rating_count DESC',
    newest: 'p.is_new DESC, p.id DESC',
  };
  sql += ` ORDER BY ${orderMap[sort] || orderMap.popular}`;
  sql += ' LIMIT ? OFFSET ?';
  params.push(Math.min(Number(limit) || 60, 100), Math.max(Number(offset) || 0, 0));

  const rows = db.prepare(sql).all(...params);
  res.json({ products: rows.map(formatProduct), total: rows.length });
});

// GET /api/products/:idOrSlug
router.get('/products/:idOrSlug', optionalCustomer, (req, res) => {
  const key = req.params.idOrSlug;
  const row = /^\d+$/.test(key)
    ? db
        .prepare(
          'SELECT p.*, c.name AS category_name, c.slug AS category_slug FROM products p JOIN categories c ON p.category_id = c.id WHERE p.id = ?'
        )
        .get(Number(key))
    : db
        .prepare(
          'SELECT p.*, c.name AS category_name, c.slug AS category_slug FROM products p JOIN categories c ON p.category_id = c.id WHERE p.slug = ?'
        )
        .get(key);

  if (!row) {
    return res.status(404).json({ error: 'Product not found.' });
  }

  const reviews = db
    .prepare('SELECT id, customer_name, rating, comment, is_verified, created_at FROM reviews WHERE product_id = ? ORDER BY id DESC LIMIT 30')
    .all(row.id);

  const related = db
    .prepare(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug
       FROM products p
       JOIN categories c ON p.category_id = c.id
       WHERE p.id != ? AND p.is_available = 1 AND (p.category_id = ? OR p.type = ?)
       ORDER BY (p.category_id = ?) DESC, p.is_bestseller DESC, p.rating_avg DESC
       LIMIT 4`
    )
    .all(row.id, row.category_id, row.type, row.category_id)
    .map(formatProduct);

  res.json({ product: formatProduct(row), reviews, related });
});

// POST /api/products/:id/reviews
router.post('/products/:id/reviews', requireCustomer, (req, res) => {
  const productId = Number(req.params.id);
  const rating = Number(req.body.rating);
  const comment = String(req.body.comment || '').trim();
  const displayName = String(req.body.customer_name || req.customer.name || 'Happy Customer').trim();

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return res.status(400).json({ error: 'Rating must be between 1 and 5.' });
  }
  if (comment.length < 4) {
    return res.status(400).json({ error: 'Please write a brief review.' });
  }

  const product = db.prepare('SELECT id FROM products WHERE id = ?').get(productId);
  if (!product) {
    return res.status(404).json({ error: 'Product not found.' });
  }

  db.prepare(
    'INSERT INTO reviews (product_id, customer_id, customer_name, rating, comment, is_verified) VALUES (?, ?, ?, ?, ?, 1)'
  ).run(productId, req.customer.id, displayName, rating, comment);

  // Recalculate product rating
  const stats = db
    .prepare('SELECT ROUND(AVG(rating), 1) AS avg_rating, COUNT(*) AS cnt FROM reviews WHERE product_id = ?')
    .get(productId);
  db.prepare('UPDATE products SET rating_avg = ?, rating_count = ? WHERE id = ?').run(
    stats.avg_rating || 4.8,
    stats.cnt || 0,
    productId
  );

  const reviews = db
    .prepare('SELECT id, customer_name, rating, comment, is_verified, created_at FROM reviews WHERE product_id = ? ORDER BY id DESC LIMIT 30')
    .all(productId);
  res.status(201).json({ success: true, reviews, rating_avg: stats.avg_rating, rating_count: stats.cnt });
});

// GET /api/offers (public active coupons)
router.get('/offers', (_req, res) => {
  const coupons = db
    .prepare(
      `SELECT id, code, title, description, discount_type, discount_value, min_purchase, max_discount, expires_at
       FROM coupons
       WHERE is_active = 1 AND (expires_at IS NULL OR datetime(expires_at) >= datetime('now'))
       ORDER BY discount_value DESC`
    )
    .all();
  res.json({ coupons });
});

module.exports = router;
