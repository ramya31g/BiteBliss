const express = require('express');
const { db } = require('../db');
const { requireCustomer } = require('../middleware/auth');
const { formatProduct, calculateUnitPrice, evaluateCoupon, getDeliveryFee } = require('../services/pricing');

const router = express.Router();

// ============ WISHLIST ============
router.get('/wishlist', requireCustomer, (req, res) => {
  const rows = db
    .prepare(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug, w.created_at AS wishlisted_at
       FROM wishlist w
       JOIN products p ON w.product_id = p.id
       JOIN categories c ON p.category_id = c.id
       WHERE w.customer_id = ?
       ORDER BY w.id DESC`
    )
    .all(req.customer.id);
  res.json({ items: rows.map(formatProduct) });
});

router.post('/wishlist/:productId', requireCustomer, (req, res) => {
  const productId = Number(req.params.productId);
  const exists = db.prepare('SELECT id FROM products WHERE id = ?').get(productId);
  if (!exists) return res.status(404).json({ error: 'Product not found.' });

  const already = db
    .prepare('SELECT id FROM wishlist WHERE customer_id = ? AND product_id = ?')
    .get(req.customer.id, productId);

  if (already) {
    db.prepare('DELETE FROM wishlist WHERE id = ?').run(already.id);
    return res.json({ saved: false });
  }
  db.prepare('INSERT INTO wishlist (customer_id, product_id) VALUES (?, ?)').run(req.customer.id, productId);
  res.json({ saved: true });
});

router.delete('/wishlist/:productId', requireCustomer, (req, res) => {
  db.prepare('DELETE FROM wishlist WHERE customer_id = ? AND product_id = ?').run(
    req.customer.id,
    Number(req.params.productId)
  );
  res.json({ saved: false });
});

// ============ CART ============
function getHydratedCart(customerId) {
  const rows = db
    .prepare(
      `SELECT ci.*, p.name, p.slug, p.image_url, p.base_price, p.discount_price, p.weight_options, p.flavours, p.type, p.is_eggless_only, p.is_available, p.stock
       FROM cart_items ci
       JOIN products p ON ci.product_id = p.id
       WHERE ci.customer_id = ?
       ORDER BY ci.id DESC`
    )
    .all(customerId);

  const items = rows.map((row) => {
    const unitPrice = calculateUnitPrice(row, row.weight, row.egg_type);
    return {
      id: row.id,
      product_id: row.product_id,
      name: row.name,
      slug: row.slug,
      image_url: row.image_url,
      type: row.type,
      weight: row.weight,
      flavour: row.flavour,
      egg_type: row.egg_type,
      cake_message: row.cake_message,
      delivery_date: row.delivery_date,
      delivery_time: row.delivery_time,
      quantity: row.quantity,
      unit_price: unitPrice,
      line_total: unitPrice * row.quantity,
      weight_options: JSON.parse(row.weight_options || '[]'),
      is_available: Boolean(row.is_available),
      stock: row.stock,
    };
  });

  const subtotal = items.reduce((sum, i) => sum + i.line_total, 0);
  const delivery_fee = getDeliveryFee(subtotal);
  return { items, subtotal, delivery_fee, total: subtotal + delivery_fee };
}

router.get('/cart', requireCustomer, (req, res) => {
  res.json(getHydratedCart(req.customer.id));
});

router.post('/cart', requireCustomer, (req, res) => {
  const {
    product_id,
    weight = '0.5 kg',
    flavour = '',
    egg_type = 'Eggless',
    cake_message = '',
    delivery_date = '',
    delivery_time = '',
    quantity = 1,
  } = req.body;

  const product = db.prepare('SELECT * FROM products WHERE id = ? AND is_available = 1').get(Number(product_id));
  if (!product) {
    return res.status(404).json({ error: 'Product is currently unavailable.' });
  }

  const qty = Math.max(1, Math.min(20, Number(quantity) || 1));
  const unitPrice = calculateUnitPrice(product, weight, egg_type);

  const existing = db
    .prepare(
      `SELECT id, quantity FROM cart_items
       WHERE customer_id = ? AND product_id = ? AND weight = ? AND flavour = ? AND egg_type = ? AND cake_message = ?`
    )
    .get(req.customer.id, product.id, weight, flavour, egg_type, cake_message);

  if (existing) {
    db.prepare("UPDATE cart_items SET quantity = ?, unit_price = ?, updated_at = datetime('now') WHERE id = ?").run(
      Math.min(20, existing.quantity + qty),
      unitPrice,
      existing.id
    );
  } else {
    db.prepare(
      `INSERT INTO cart_items (customer_id, product_id, weight, flavour, egg_type, cake_message, delivery_date, delivery_time, quantity, unit_price)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(req.customer.id, product.id, weight, flavour, egg_type, cake_message, delivery_date, delivery_time, qty, unitPrice);
  }

  res.status(201).json(getHydratedCart(req.customer.id));
});

router.put('/cart/:id', requireCustomer, (req, res) => {
  const item = db
    .prepare('SELECT * FROM cart_items WHERE id = ? AND customer_id = ?')
    .get(Number(req.params.id), req.customer.id);
  if (!item) return res.status(404).json({ error: 'Cart item not found.' });

  const product = db.prepare('SELECT * FROM products WHERE id = ?').get(item.product_id);
  const quantity = req.body.quantity !== undefined ? Math.max(1, Math.min(20, Number(req.body.quantity))) : item.quantity;
  const weight = req.body.weight !== undefined ? String(req.body.weight) : item.weight;
  const egg_type = req.body.egg_type !== undefined ? String(req.body.egg_type) : item.egg_type;
  const unitPrice = calculateUnitPrice(product, weight, egg_type);

  db.prepare("UPDATE cart_items SET quantity = ?, weight = ?, egg_type = ?, unit_price = ?, updated_at = datetime('now') WHERE id = ?").run(
    quantity,
    weight,
    egg_type,
    unitPrice,
    item.id
  );
  res.json(getHydratedCart(req.customer.id));
});

router.delete('/cart/:id', requireCustomer, (req, res) => {
  db.prepare('DELETE FROM cart_items WHERE id = ? AND customer_id = ?').run(Number(req.params.id), req.customer.id);
  res.json(getHydratedCart(req.customer.id));
});

router.delete('/cart', requireCustomer, (req, res) => {
  db.prepare('DELETE FROM cart_items WHERE customer_id = ?').run(req.customer.id);
  res.json({ items: [], subtotal: 0, delivery_fee: 0, total: 0 });
});

// POST /api/coupons/validate
router.post('/coupons/validate', (req, res) => {
  const { code, subtotal = 0 } = req.body;
  const result = evaluateCoupon(code, Number(subtotal) || 0);
  res.status(result.valid ? 200 : 400).json(result);
});

// POST /api/newsletter
router.post('/newsletter', (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }
  try {
    db.prepare('INSERT INTO newsletter_subscribers (email) VALUES (?)').run(email);
    res.status(201).json({ success: true, message: 'Welcome to the BiteBliss sweet club! Check your inbox for treats.' });
  } catch {
    res.json({ success: true, message: 'You are already subscribed to BiteBliss updates!' });
  }
});

// POST /api/contact
router.post('/contact', (req, res) => {
  const { name, email = '', mobile = '', subject = '', message } = req.body;
  if (!name || !message) {
    return res.status(400).json({ error: 'Please provide your name and message.' });
  }
  db.prepare('INSERT INTO contact_messages (name, email, mobile, subject, message) VALUES (?, ?, ?, ?, ?)').run(
    String(name).trim(),
    String(email).trim(),
    String(mobile).trim(),
    String(subject).trim(),
    String(message).trim()
  );
  res.status(201).json({ success: true, message: 'Thank you for reaching out! Our bakery team will reply shortly.' });
});

module.exports = router;
