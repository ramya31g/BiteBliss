const express = require('express');
const crypto = require('node:crypto');
const bcrypt = require('bcryptjs');
const { db } = require('../db');
const { signToken, requireAdmin, cookieOptions } = require('../middleware/auth');
const { uploadImage } = require('../middleware/upload');
const { formatProduct } = require('../services/pricing');

const router = express.Router();

// ============ ADMIN AUTH ============
router.post('/auth/login', (req, res) => {
  const identifier = String(req.body.identifier || req.body.email || req.body.username || '').trim().toLowerCase();
  const password = String(req.body.password || '');

  if (!identifier || !password) {
    return res.status(400).json({ error: 'Email/username and password are required.' });
  }

  const admin = db
    .prepare('SELECT * FROM admins WHERE LOWER(email) = ? OR LOWER(username) = ?')
    .get(identifier, identifier);

  if (!admin || !admin.is_active || !bcrypt.compareSync(password, admin.password_hash)) {
    return res.status(401).json({ error: 'Invalid credentials. Please try again.' });
  }

  db.prepare("UPDATE admins SET last_login_at = datetime('now') WHERE id = ?").run(admin.id);

  const token = signToken({ type: 'admin', id: admin.id, role: admin.role }, '12h');
  res.cookie('bb_admin_token', token, cookieOptions(12 * 60 * 60 * 1000));

  res.json({
    success: true,
    admin: {
      id: admin.id,
      name: admin.name,
      username: admin.username,
      email: admin.email,
      role: admin.role,
      last_login_at: admin.last_login_at,
    },
    token,
  });
});

router.post('/auth/logout', (_req, res) => {
  res.clearCookie('bb_admin_token', { path: '/' });
  res.json({ success: true });
});

router.get('/auth/me', requireAdmin, (req, res) => {
  res.json({ admin: req.admin });
});

// POST /api/admin/auth/forgot-password
router.post('/auth/forgot-password', (req, res) => {
  const identifier = String(req.body.identifier || req.body.email || '').trim().toLowerCase();
  if (!identifier) {
    return res.status(400).json({ error: 'Please enter your admin email or username.' });
  }
  const admin = db
    .prepare('SELECT id, email FROM admins WHERE LOWER(email) = ? OR LOWER(username) = ?')
    .get(identifier, identifier);
  let devNotice = null;
  if (admin) {
    const rawCode = String(crypto.randomInt(100000, 1000000));
    const tokenHash = crypto.createHash('sha256').update(rawCode).digest('hex');
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();
    db.prepare(
      "INSERT INTO password_resets (account_type, account_id, email, token_hash, expires_at) VALUES ('admin', ?, ?, ?, ?)"
    ).run(admin.id, admin.email, tokenHash, expiresAt);
    if (process.env.NODE_ENV !== 'production') {
      console.log(`\n[BiteBliss DEV Admin Password Reset] Admin: ${admin.email} | Code: ${rawCode} | Expires in 15 min\n`);
      devNotice = 'Admin reset code logged to server console (configure SMTP for live delivery).';
    }
  }
  res.json({
    success: true,
    message: 'If an authorized administrator account matches, a 6-digit reset code has been dispatched.',
    ...(devNotice ? { devNotice } : {}),
  });
});

// POST /api/admin/auth/reset-password
router.post('/auth/reset-password', (req, res) => {
  const identifier = String(req.body.identifier || req.body.email || '').trim().toLowerCase();
  const code = String(req.body.code || '').trim();
  const newPassword = String(req.body.new_password || '');
  if (!identifier || !code || newPassword.length < 8) {
    return res.status(400).json({ error: 'Identifier, reset code, and a strong password (8+ chars) are required.' });
  }
  const admin = db
    .prepare('SELECT id, email FROM admins WHERE LOWER(email) = ? OR LOWER(username) = ?')
    .get(identifier, identifier);
  if (!admin) {
    return res.status(400).json({ error: 'Invalid or expired reset code.' });
  }
  const record = db
    .prepare("SELECT * FROM password_resets WHERE account_type = 'admin' AND account_id = ? AND used = 0 ORDER BY id DESC LIMIT 1")
    .get(admin.id);
  const hash = crypto.createHash('sha256').update(code).digest('hex');
  if (!record || new Date(record.expires_at) < new Date() || record.token_hash !== hash) {
    return res.status(400).json({ error: 'Invalid or expired reset code.' });
  }
  db.prepare('UPDATE admins SET password_hash = ? WHERE id = ?').run(bcrypt.hashSync(newPassword, 12), admin.id);
  db.prepare('UPDATE password_resets SET used = 1 WHERE id = ?').run(record.id);
  res.json({ success: true, message: 'Admin password reset successfully. You may now sign in.' });
});

// Protect all routes below
router.use(requireAdmin);

// ============ IMAGE UPLOAD ============
router.post('/uploads', uploadImage.single('image'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No image file provided.' });
  }
  res.status(201).json({ url: `/uploads/${req.file.filename}` });
});

// ============ DASHBOARD OVERVIEW ============
router.get('/dashboard', (_req, res) => {
  const kpi = {
    totalRevenue: db
      .prepare("SELECT COALESCE(SUM(total_amount), 0) AS v FROM orders WHERE order_status != 'Cancelled'")
      .get().v,
    totalOrders: db.prepare('SELECT COUNT(*) AS v FROM orders').get().v,
    totalCustomers: db.prepare('SELECT COUNT(*) AS v FROM customers').get().v,
    totalProducts: db.prepare('SELECT COUNT(*) AS v FROM products').get().v,
    pendingOrders: db.prepare("SELECT COUNT(*) AS v FROM orders WHERE order_status = 'Pending'").get().v,
    completedOrders: db.prepare("SELECT COUNT(*) AS v FROM orders WHERE order_status = 'Delivered'").get().v,
    cancelledOrders: db.prepare("SELECT COUNT(*) AS v FROM orders WHERE order_status = 'Cancelled'").get().v,
    customRequestsPending: db.prepare("SELECT COUNT(*) AS v FROM custom_cake_requests WHERE status = 'Pending'").get().v,
  };

  const recentOrders = db
    .prepare('SELECT id, order_number, customer_name, customer_mobile, total_amount, payment_method, payment_status, order_status, delivery_date, created_at FROM orders ORDER BY id DESC LIMIT 8')
    .all();

  const monthlyRevenue = db
    .prepare(
      `SELECT strftime('%Y-%m', created_at) AS month,
              ROUND(SUM(total_amount), 2) AS revenue,
              COUNT(*) AS orders
       FROM orders
       WHERE order_status != 'Cancelled'
       GROUP BY month
       ORDER BY month ASC
       LIMIT 12`
    )
    .all();

  const orderStatusBreakdown = db
    .prepare('SELECT order_status AS status, COUNT(*) AS count FROM orders GROUP BY order_status')
    .all();

  const bestsellingCakes = db
    .prepare(
      `SELECT oi.product_name, SUM(oi.quantity) AS units_sold, ROUND(SUM(oi.line_total), 2) AS revenue
       FROM order_items oi
       JOIN orders o ON oi.order_id = o.id
       WHERE o.order_status != 'Cancelled'
       GROUP BY oi.product_name
       ORDER BY units_sold DESC
       LIMIT 6`
    )
    .all();

  const categorySales = db
    .prepare(
      `SELECT c.name AS category, ROUND(SUM(oi.line_total), 2) AS revenue, SUM(oi.quantity) AS qty
       FROM order_items oi
       JOIN orders o ON oi.order_id = o.id
       LEFT JOIN products p ON oi.product_id = p.id
       LEFT JOIN categories c ON p.category_id = c.id
       WHERE o.order_status != 'Cancelled' AND c.name IS NOT NULL
       GROUP BY c.name
       ORDER BY revenue DESC
       LIMIT 8`
    )
    .all();

  res.json({ kpi, recentOrders, monthlyRevenue, orderStatusBreakdown, bestsellingCakes, categorySales });
});

// ============ PRODUCTS CRUD ============
router.get('/products', (req, res) => {
  const { q = '', type = '' } = req.query;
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
  if (q) {
    const like = `%${String(q).toLowerCase()}%`;
    sql += ' AND (LOWER(p.name) LIKE ? OR LOWER(c.name) LIKE ?)';
    params.push(like, like);
  }
  sql += ' ORDER BY p.id DESC';
  const rows = db.prepare(sql).all(...params);
  res.json({ products: rows.map(formatProduct) });
});

function slugify(name) {
  return String(name || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

router.post('/products', (req, res) => {
  const b = req.body;
  if (!b.name || !b.category_id || b.base_price === undefined || !b.image_url) {
    return res.status(400).json({ error: 'Name, category, base price, and image are required.' });
  }
  const slugBase = slugify(b.name);
  const exists = db.prepare('SELECT id FROM products WHERE slug = ?').get(slugBase);
  const slug = exists ? `${slugBase}-${Date.now().toString().slice(-4)}` : slugBase;

  const weightOptions = Array.isArray(b.weight_options) && b.weight_options.length > 0
    ? b.weight_options
    : b.type === 'dessert'
      ? [{ label: 'Standard Box', multiplier: 1 }]
      : [
          { label: '0.5 kg', multiplier: 1 },
          { label: '1 kg', multiplier: 1.85 },
          { label: '1.5 kg', multiplier: 2.65 },
          { label: '2 kg', multiplier: 3.4 },
        ];

  const info = db
    .prepare(
      `INSERT INTO products (
        category_id, name, slug, type, short_description, description, ingredients,
        base_price, discount_price, weight_options, flavours,
        is_eggless_available, is_eggless_only, stock, is_available,
        is_bestseller, is_featured, is_new, is_special_offer,
        image_url, gallery_urls, servings_info
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      Number(b.category_id),
      b.name,
      slug,
      b.type === 'dessert' ? 'dessert' : 'cake',
      b.short_description || '',
      b.description || '',
      b.ingredients || '',
      Number(b.base_price),
      b.discount_price ? Number(b.discount_price) : null,
      JSON.stringify(weightOptions),
      JSON.stringify(Array.isArray(b.flavours) ? b.flavours : String(b.flavours || '').split(',').map((s) => s.trim()).filter(Boolean)),
      b.is_eggless_available === false ? 0 : 1,
      b.is_eggless_only ? 1 : 0,
      Number(b.stock ?? 20),
      b.is_available === false ? 0 : 1,
      b.is_bestseller ? 1 : 0,
      b.is_featured ? 1 : 0,
      b.is_new ? 1 : 0,
      b.is_special_offer ? 1 : 0,
      b.image_url,
      JSON.stringify(Array.isArray(b.gallery_urls) ? b.gallery_urls : [b.image_url]),
      b.servings_info || ''
    );

  const created = db
    .prepare('SELECT p.*, c.name AS category_name FROM products p JOIN categories c ON p.category_id = c.id WHERE p.id = ?')
    .get(info.lastInsertRowid);
  res.status(201).json({ success: true, product: formatProduct(created) });
});

router.put('/products/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Product not found.' });

  const b = req.body;
  const flavours =
    b.flavours !== undefined
      ? JSON.stringify(Array.isArray(b.flavours) ? b.flavours : String(b.flavours).split(',').map((s) => s.trim()).filter(Boolean))
      : existing.flavours;

  db.prepare(
    `UPDATE products SET
      category_id = ?, name = ?, type = ?, short_description = ?, description = ?, ingredients = ?,
      base_price = ?, discount_price = ?, flavours = ?,
      is_eggless_available = ?, is_eggless_only = ?, stock = ?, is_available = ?,
      is_bestseller = ?, is_featured = ?, is_new = ?, is_special_offer = ?,
      image_url = ?, servings_info = ?, updated_at = datetime('now')
     WHERE id = ?`
  ).run(
    b.category_id !== undefined ? Number(b.category_id) : existing.category_id,
    b.name ?? existing.name,
    b.type ?? existing.type,
    b.short_description ?? existing.short_description,
    b.description ?? existing.description,
    b.ingredients ?? existing.ingredients,
    b.base_price !== undefined ? Number(b.base_price) : existing.base_price,
    b.discount_price === '' || b.discount_price === null ? null : b.discount_price !== undefined ? Number(b.discount_price) : existing.discount_price,
    flavours,
    b.is_eggless_available !== undefined ? (b.is_eggless_available ? 1 : 0) : existing.is_eggless_available,
    b.is_eggless_only !== undefined ? (b.is_eggless_only ? 1 : 0) : existing.is_eggless_only,
    b.stock !== undefined ? Number(b.stock) : existing.stock,
    b.is_available !== undefined ? (b.is_available ? 1 : 0) : existing.is_available,
    b.is_bestseller !== undefined ? (b.is_bestseller ? 1 : 0) : existing.is_bestseller,
    b.is_featured !== undefined ? (b.is_featured ? 1 : 0) : existing.is_featured,
    b.is_new !== undefined ? (b.is_new ? 1 : 0) : existing.is_new,
    b.is_special_offer !== undefined ? (b.is_special_offer ? 1 : 0) : existing.is_special_offer,
    b.image_url ?? existing.image_url,
    b.servings_info ?? existing.servings_info,
    id
  );

  const updated = db
    .prepare('SELECT p.*, c.name AS category_name FROM products p JOIN categories c ON p.category_id = c.id WHERE p.id = ?')
    .get(id);
  res.json({ success: true, product: formatProduct(updated) });
});

router.delete('/products/:id', (req, res) => {
  db.prepare('DELETE FROM products WHERE id = ?').run(Number(req.params.id));
  res.json({ success: true });
});

// ============ CATEGORIES CRUD ============
router.get('/categories', (_req, res) => {
  const categories = db
    .prepare(
      `SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id) AS product_count
       FROM categories c ORDER BY c.type ASC, c.sort_order ASC, c.name ASC`
    )
    .all();
  res.json({ categories });
});

router.post('/categories', (req, res) => {
  const { name, type = 'cake', description = '', image_url = '', sort_order = 0 } = req.body;
  if (!name) return res.status(400).json({ error: 'Category name is required.' });
  const slug = slugify(name);
  try {
    const info = db
      .prepare('INSERT INTO categories (name, slug, type, description, image_url, sort_order) VALUES (?, ?, ?, ?, ?, ?)')
      .run(name, slug, type === 'dessert' ? 'dessert' : 'cake', description, image_url, Number(sort_order) || 0);
    const category = db.prepare('SELECT * FROM categories WHERE id = ?').get(info.lastInsertRowid);
    res.status(201).json({ success: true, category });
  } catch {
    res.status(400).json({ error: 'Category already exists.' });
  }
});

router.put('/categories/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM categories WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Category not found.' });
  const { name, type, description, image_url, is_active, sort_order } = req.body;
  db.prepare('UPDATE categories SET name = ?, type = ?, description = ?, image_url = ?, is_active = ?, sort_order = ? WHERE id = ?').run(
    name ?? existing.name,
    type ?? existing.type,
    description ?? existing.description,
    image_url ?? existing.image_url,
    is_active !== undefined ? (is_active ? 1 : 0) : existing.is_active,
    sort_order !== undefined ? Number(sort_order) : existing.sort_order,
    id
  );
  res.json({ success: true, category: db.prepare('SELECT * FROM categories WHERE id = ?').get(id) });
});

router.delete('/categories/:id', (req, res) => {
  const id = Number(req.params.id);
  const count = db.prepare('SELECT COUNT(*) AS v FROM products WHERE category_id = ?').get(id).v;
  if (count > 0) {
    return res.status(400).json({ error: `Cannot delete category with ${count} linked product(s). Move or delete them first.` });
  }
  db.prepare('DELETE FROM categories WHERE id = ?').run(id);
  res.json({ success: true });
});

// ============ ORDERS MANAGEMENT ============
router.get('/orders', (req, res) => {
  const { q = '', status = '' } = req.query;
  let sql = 'SELECT * FROM orders WHERE 1=1';
  const params = [];
  if (status && status !== 'All') {
    sql += ' AND order_status = ?';
    params.push(status);
  }
  if (q) {
    const like = `%${String(q).toLowerCase()}%`;
    sql += ' AND (LOWER(order_number) LIKE ? OR LOWER(customer_name) LIKE ? OR customer_mobile LIKE ?)';
    params.push(like, like, like);
  }
  sql += ' ORDER BY id DESC';
  const orders = db.prepare(sql).all(...params).map((o) => {
    const { razorpay_signature, ...safe } = o;
    return {
      ...safe,
      items: db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(o.id),
    };
  });
  res.json({ orders });
});

router.put('/orders/:id/status', (req, res) => {
  const id = Number(req.params.id);
  const allowed = ['Pending', 'Confirmed', 'Preparing', 'Ready', 'Out for Delivery', 'Delivered', 'Cancelled'];
  const status = String(req.body.status || '');
  const note = String(req.body.note || `Order status updated to ${status}.`);

  if (!allowed.includes(status)) {
    return res.status(400).json({ error: 'Invalid order status.' });
  }
  const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
  if (!order) return res.status(404).json({ error: 'Order not found.' });

  const newPaymentStatus = status === 'Delivered' && order.payment_method === 'COD' ? 'paid' : order.payment_status;
  db.prepare("UPDATE orders SET order_status = ?, payment_status = ?, updated_at = datetime('now') WHERE id = ?").run(
    status,
    newPaymentStatus,
    id
  );
  db.prepare('INSERT INTO order_status_history (order_id, status, note) VALUES (?, ?, ?)').run(id, status, note);

  res.json({ success: true, order: db.prepare('SELECT * FROM orders WHERE id = ?').get(id) });
});

// ============ CUSTOMERS MANAGEMENT (NEVER EXPOSE OTPs/PASSWORDS) ============
router.get('/customers', (req, res) => {
  const { q = '' } = req.query;
  let sql = `
    SELECT c.id, c.name, c.mobile, c.email, c.is_active, c.created_at,
           (SELECT COUNT(*) FROM orders o WHERE o.customer_id = c.id OR o.customer_mobile = c.mobile) AS order_count,
           (SELECT COALESCE(SUM(o.total_amount), 0) FROM orders o WHERE (o.customer_id = c.id OR o.customer_mobile = c.mobile) AND o.order_status != 'Cancelled') AS total_spent
    FROM customers c
    WHERE 1=1
  `;
  const params = [];
  if (q) {
    const like = `%${String(q).toLowerCase()}%`;
    sql += ' AND (LOWER(c.name) LIKE ? OR c.mobile LIKE ? OR LOWER(c.email) LIKE ?)';
    params.push(like, like, like);
  }
  sql += ' ORDER BY c.id DESC';
  const customers = db.prepare(sql).all(...params).map((c) => ({
    ...c,
    addresses: db.prepare('SELECT * FROM addresses WHERE customer_id = ?').all(c.id),
    orders: db
      .prepare('SELECT id, order_number, total_amount, order_status, payment_status, created_at FROM orders WHERE customer_id = ? OR customer_mobile = ? ORDER BY id DESC LIMIT 10')
      .all(c.id, c.mobile),
  }));
  res.json({ customers });
});

router.put('/customers/:id/toggle', (req, res) => {
  const id = Number(req.params.id);
  const c = db.prepare('SELECT id, is_active FROM customers WHERE id = ?').get(id);
  if (!c) return res.status(404).json({ error: 'Customer not found.' });
  db.prepare('UPDATE customers SET is_active = ? WHERE id = ?').run(c.is_active ? 0 : 1, id);
  res.json({ success: true, is_active: !c.is_active });
});

// ============ COUPONS CRUD ============
router.get('/coupons', (_req, res) => {
  const coupons = db.prepare('SELECT * FROM coupons ORDER BY id DESC').all();
  res.json({ coupons });
});

router.post('/coupons', (req, res) => {
  const b = req.body;
  if (!b.code || !b.title || !b.discount_value) {
    return res.status(400).json({ error: 'Coupon code, title, and discount value are required.' });
  }
  try {
    const info = db
      .prepare(
        `INSERT INTO coupons (code, title, description, discount_type, discount_value, min_purchase, max_discount, usage_limit, expires_at, is_active)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        String(b.code).trim().toUpperCase(),
        b.title,
        b.description || '',
        b.discount_type === 'flat' ? 'flat' : 'percent',
        Number(b.discount_value),
        Number(b.min_purchase || 0),
        b.max_discount ? Number(b.max_discount) : null,
        b.usage_limit ? Number(b.usage_limit) : null,
        b.expires_at || null,
        b.is_active === false ? 0 : 1
      );
    res.status(201).json({ success: true, coupon: db.prepare('SELECT * FROM coupons WHERE id = ?').get(info.lastInsertRowid) });
  } catch {
    res.status(400).json({ error: 'Coupon code already exists.' });
  }
});

router.put('/coupons/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM coupons WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Coupon not found.' });
  const b = req.body;
  db.prepare(
    `UPDATE coupons SET title = ?, description = ?, discount_type = ?, discount_value = ?, min_purchase = ?, max_discount = ?, expires_at = ?, is_active = ? WHERE id = ?`
  ).run(
    b.title ?? existing.title,
    b.description ?? existing.description,
    b.discount_type ?? existing.discount_type,
    b.discount_value !== undefined ? Number(b.discount_value) : existing.discount_value,
    b.min_purchase !== undefined ? Number(b.min_purchase) : existing.min_purchase,
    b.max_discount === '' || b.max_discount === null ? null : b.max_discount !== undefined ? Number(b.max_discount) : existing.max_discount,
    b.expires_at ?? existing.expires_at,
    b.is_active !== undefined ? (b.is_active ? 1 : 0) : existing.is_active,
    id
  );
  res.json({ success: true, coupon: db.prepare('SELECT * FROM coupons WHERE id = ?').get(id) });
});

router.delete('/coupons/:id', (req, res) => {
  db.prepare('DELETE FROM coupons WHERE id = ?').run(Number(req.params.id));
  res.json({ success: true });
});

// ============ CUSTOM CAKE REQUESTS ============
router.get('/custom-cakes', (_req, res) => {
  const requests = db.prepare('SELECT * FROM custom_cake_requests ORDER BY id DESC').all();
  res.json({ requests });
});

router.put('/custom-cakes/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM custom_cake_requests WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Custom request not found.' });

  const { status, quoted_price, admin_notes } = req.body;
  db.prepare(
    "UPDATE custom_cake_requests SET status = ?, quoted_price = ?, admin_notes = ?, updated_at = datetime('now') WHERE id = ?"
  ).run(
    status ?? existing.status,
    quoted_price !== undefined && quoted_price !== '' ? Number(quoted_price) : existing.quoted_price,
    admin_notes ?? existing.admin_notes,
    id
  );
  res.json({ success: true, request: db.prepare('SELECT * FROM custom_cake_requests WHERE id = ?').get(id) });
});

// ============ REPORTS & CSV EXPORT ============
router.get('/reports', (req, res) => {
  const period = String(req.query.period || 'monthly');
  const formatMap = {
    daily: '%Y-%m-%d',
    weekly: '%Y-W%W',
    monthly: '%Y-%m',
    annual: '%Y',
  };
  const fmt = formatMap[period] || '%Y-%m';

  const salesSeries = db
    .prepare(
      `SELECT strftime('${fmt}', created_at) AS label,
              COUNT(*) AS orders,
              ROUND(SUM(total_amount), 2) AS revenue,
              ROUND(AVG(total_amount), 2) AS avg_order_value
       FROM orders
       WHERE order_status != 'Cancelled'
       GROUP BY label
       ORDER BY label ASC`
    )
    .all();

  const productPerformance = db
    .prepare(
      `SELECT oi.product_name, SUM(oi.quantity) AS units_sold, ROUND(SUM(oi.line_total), 2) AS revenue
       FROM order_items oi
       JOIN orders o ON oi.order_id = o.id
       WHERE o.order_status != 'Cancelled'
       GROUP BY oi.product_name
       ORDER BY revenue DESC
       LIMIT 20`
    )
    .all();

  const orderStats = db
    .prepare('SELECT order_status, COUNT(*) AS count, ROUND(SUM(total_amount), 2) AS amount FROM orders GROUP BY order_status')
    .all();

  const customerStats = {
    total: db.prepare('SELECT COUNT(*) AS v FROM customers').get().v,
    repeatBuyers: db
      .prepare('SELECT COUNT(*) AS v FROM (SELECT customer_mobile FROM orders GROUP BY customer_mobile HAVING COUNT(*) > 1)')
      .get().v,
    newsletterSubscribers: db.prepare('SELECT COUNT(*) AS v FROM newsletter_subscribers').get().v,
  };

  res.json({ period, salesSeries, productPerformance, orderStats, customerStats });
});

router.get('/reports/export/csv', (req, res) => {
  const type = String(req.query.type || 'orders');
  let headers = [];
  let rows = [];

  if (type === 'products') {
    headers = ['Product', 'Units Sold', 'Revenue'];
    rows = db
      .prepare(
        `SELECT oi.product_name, SUM(oi.quantity) AS units, ROUND(SUM(oi.line_total), 2) AS rev
         FROM order_items oi JOIN orders o ON oi.order_id = o.id
         WHERE o.order_status != 'Cancelled'
         GROUP BY oi.product_name ORDER BY rev DESC`
      )
      .all()
      .map((r) => [r.product_name, r.units, r.rev]);
  } else if (type === 'customers') {
    headers = ['Name', 'Mobile', 'Email', 'Joined Date'];
    rows = db
      .prepare('SELECT name, mobile, email, created_at FROM customers ORDER BY id DESC')
      .all()
      .map((c) => [c.name, c.mobile, c.email, c.created_at]);
  } else {
    headers = ['Order ID', 'Customer', 'Mobile', 'City', 'Delivery Date', 'Payment', 'Payment Status', 'Order Status', 'Total (INR)', 'Created At'];
    rows = db
      .prepare('SELECT order_number, customer_name, customer_mobile, city, delivery_date, payment_method, payment_status, order_status, total_amount, created_at FROM orders ORDER BY id DESC')
      .all()
      .map((o) => [o.order_number, o.customer_name, o.customer_mobile, o.city, o.delivery_date, o.payment_method, o.payment_status, o.order_status, o.total_amount, o.created_at]);
  }

  const csvCell = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
  const csv = [headers.map(csvCell).join(','), ...rows.map((r) => r.map(csvCell).join(','))].join('\n');

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="bitebliss-${type}-report.csv"`);
  res.send(csv);
});

// ============ CONTACT MESSAGES & SUBSCRIBERS ============
router.get('/messages', (_req, res) => {
  res.json({
    messages: db.prepare('SELECT * FROM contact_messages ORDER BY id DESC LIMIT 50').all(),
    subscribers: db.prepare('SELECT * FROM newsletter_subscribers ORDER BY id DESC LIMIT 100').all(),
  });
});

module.exports = router;
