const express = require('express');
const { db } = require('../db');
const { requireCustomer, optionalCustomer } = require('../middleware/auth');
const { uploadImage } = require('../middleware/upload');
const {
  calculateUnitPrice,
  getDeliveryFee,
  evaluateCoupon,
  generateOrderNumber,
  generateCustomRequestNumber,
} = require('../services/pricing');
const { isRazorpayConfigured, getRazorpayInstance, verifyRazorpaySignature } = require('../services/razorpay');
const { sendOrderConfirmationNotice } = require('../services/sms');

const router = express.Router();

function computeOrderTotals(rawItems, couponCode) {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    throw new Error('Your cart is empty.');
  }

  const verifiedItems = [];
  let subtotal = 0;

  for (const item of rawItems) {
    const product = db.prepare('SELECT * FROM products WHERE id = ?').get(Number(item.product_id));
    if (!product || !product.is_available) {
      throw new Error(`Product "${item.name || item.product_id}" is currently unavailable.`);
    }
    const qty = Math.max(1, Math.min(20, Number(item.quantity) || 1));
    const weight = String(item.weight || '0.5 kg');
    const eggType = String(item.egg_type || 'Eggless');
    const unitPrice = calculateUnitPrice(product, weight, eggType);
    const lineTotal = unitPrice * qty;
    subtotal += lineTotal;

    verifiedItems.push({
      product_id: product.id,
      product_name: product.name,
      product_image: product.image_url,
      weight,
      flavour: String(item.flavour || ''),
      egg_type: eggType,
      cake_message: String(item.cake_message || ''),
      quantity: qty,
      unit_price: unitPrice,
      line_total: lineTotal,
    });
  }

  let discount = 0;
  let appliedCoupon = null;
  if (couponCode) {
    const evalRes = evaluateCoupon(couponCode, subtotal);
    if (!evalRes.valid) {
      throw new Error(evalRes.message);
    }
    discount = evalRes.discount;
    appliedCoupon = evalRes.coupon.code;
  }

  const deliveryFee = getDeliveryFee(Math.max(0, subtotal - discount));
  const totalAmount = Math.max(0, subtotal - discount + deliveryFee);

  return { verifiedItems, subtotal, discount, appliedCoupon, deliveryFee, totalAmount };
}

function persistOrder({
  customerId,
  customerInfo,
  totals,
  paymentMethod,
  paymentStatus,
  razorpayOrderId = null,
  razorpayPaymentId = null,
  razorpaySignature = null,
}) {
  const orderNumber = generateOrderNumber();
  const info = db
    .prepare(
      `INSERT INTO orders (
        order_number, customer_id, customer_name, customer_mobile, customer_email,
        address_line, landmark, city, pincode, delivery_date, delivery_time,
        subtotal, coupon_code, discount_amount, delivery_fee, total_amount,
        payment_method, payment_status, razorpay_order_id, razorpay_payment_id, razorpay_signature,
        order_status, special_instructions
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending', ?)`
    )
    .run(
      orderNumber,
      customerId || null,
      customerInfo.customer_name,
      customerInfo.customer_mobile,
      customerInfo.customer_email || '',
      customerInfo.address_line,
      customerInfo.landmark || '',
      customerInfo.city,
      customerInfo.pincode,
      customerInfo.delivery_date,
      customerInfo.delivery_time,
      totals.subtotal,
      totals.appliedCoupon,
      totals.discount,
      totals.deliveryFee,
      totals.totalAmount,
      paymentMethod,
      paymentStatus,
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
      customerInfo.special_instructions || ''
    );

  const orderId = Number(info.lastInsertRowid);
  const insertItem = db.prepare(
    `INSERT INTO order_items (
      order_id, product_id, product_name, product_image, weight, flavour, egg_type, cake_message, quantity, unit_price, line_total
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  for (const item of totals.verifiedItems) {
    insertItem.run(
      orderId,
      item.product_id,
      item.product_name,
      item.product_image,
      item.weight,
      item.flavour,
      item.egg_type,
      item.cake_message,
      item.quantity,
      item.unit_price,
      item.line_total
    );
  }

  db.prepare('INSERT INTO order_status_history (order_id, status, note) VALUES (?, ?, ?)').run(
    orderId,
    'Pending',
    paymentMethod === 'RAZORPAY' ? 'Online payment verified. Order received!' : 'Order placed with Cash on Delivery.'
  );

  if (totals.appliedCoupon) {
    db.prepare('UPDATE coupons SET used_count = used_count + 1 WHERE UPPER(code) = ?').run(totals.appliedCoupon);
  }

  if (customerId) {
    db.prepare('DELETE FROM cart_items WHERE customer_id = ?').run(customerId);
  }

  const created = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
  sendOrderConfirmationNotice(created);
  return created;
}

function validateCustomerFields(body) {
  const required = ['customer_name', 'customer_mobile', 'address_line', 'city', 'pincode', 'delivery_date', 'delivery_time'];
  for (const field of required) {
    if (!body[field] || !String(body[field]).trim()) {
      return `Please provide ${field.replace('_', ' ')}.`;
    }
  }
  if (!/^\d{6}$/.test(String(body.pincode).trim())) {
    return 'Please enter a valid 6-digit pincode.';
  }
  return null;
}

// POST /api/orders (COD checkout)
router.post('/orders', optionalCustomer, (req, res) => {
  try {
    const errMsg = validateCustomerFields(req.body);
    if (errMsg) return res.status(400).json({ error: errMsg });

    const totals = computeOrderTotals(req.body.items, req.body.coupon_code);
    const order = persistOrder({
      customerId: req.customer?.id || null,
      customerInfo: req.body,
      totals,
      paymentMethod: 'COD',
      paymentStatus: 'pending',
    });

    const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(order.id);
    res.status(201).json({ success: true, order, items });
  } catch (err) {
    res.status(400).json({ error: err.message || 'Could not place order.' });
  }
});

// GET /api/orders/payment-config
router.get('/orders/payment-config', (_req, res) => {
  res.json({
    razorpayEnabled: isRazorpayConfigured(),
    razorpayKeyId: isRazorpayConfigured() ? process.env.RAZORPAY_KEY_ID : null,
  });
});

// POST /api/orders/razorpay/create
router.post('/orders/razorpay/create', optionalCustomer, async (req, res) => {
  try {
    if (!isRazorpayConfigured()) {
      return res.status(503).json({
        error: 'Online payment (Razorpay) is not configured yet. Please add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in .env or choose Cash on Delivery.',
      });
    }
    const errMsg = validateCustomerFields(req.body);
    if (errMsg) return res.status(400).json({ error: errMsg });

    const totals = computeOrderTotals(req.body.items, req.body.coupon_code);
    const razorpay = getRazorpayInstance();
    const rzpOrder = await razorpay.orders.create({
      amount: Math.round(totals.totalAmount * 100), // paise
      currency: 'INR',
      receipt: `bb_${Date.now()}`,
      notes: {
        customer_name: String(req.body.customer_name).slice(0, 40),
        customer_mobile: String(req.body.customer_mobile).slice(0, 15),
      },
    });

    res.json({
      success: true,
      razorpay_order_id: rzpOrder.id,
      amount: rzpOrder.amount,
      currency: rzpOrder.currency,
      key_id: process.env.RAZORPAY_KEY_ID,
      summary: {
        subtotal: totals.subtotal,
        discount: totals.discount,
        delivery_fee: totals.deliveryFee,
        total: totals.totalAmount,
      },
    });
  } catch (err) {
    console.error('Razorpay order create error:', err);
    res.status(500).json({ error: err.message || 'Failed to initiate payment.' });
  }
});

// POST /api/orders/razorpay/verify
router.post('/orders/razorpay/verify', optionalCustomer, (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
    const isValid = verifyRazorpaySignature({ razorpay_order_id, razorpay_payment_id, razorpay_signature });

    if (!isValid) {
      return res.status(400).json({
        error: 'Payment verification failed. Signature mismatch. Order was not confirmed.',
      });
    }

    const errMsg = validateCustomerFields(req.body);
    if (errMsg) return res.status(400).json({ error: errMsg });

    const totals = computeOrderTotals(req.body.items, req.body.coupon_code);
    const order = persistOrder({
      customerId: req.customer?.id || null,
      customerInfo: req.body,
      totals,
      paymentMethod: 'RAZORPAY',
      paymentStatus: 'paid',
      razorpayOrderId: razorpay_order_id,
      razorpayPaymentId: razorpay_payment_id,
      razorpaySignature: razorpay_signature,
    });

    const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(order.id);
    res.status(201).json({ success: true, order, items });
  } catch (err) {
    console.error('Razorpay verify error:', err);
    res.status(400).json({ error: err.message || 'Payment verification error.' });
  }
});

// GET /api/orders/my (authenticated customer history)
router.get('/orders/my', requireCustomer, (req, res) => {
  const orders = db
    .prepare('SELECT * FROM orders WHERE customer_id = ? OR customer_mobile = ? ORDER BY id DESC')
    .all(req.customer.id, req.customer.mobile);

  const enriched = orders.map((o) => ({
    ...o,
    items: db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(o.id),
  }));
  res.json({ orders: enriched });
});

// GET /api/orders/track/:orderNumber
router.get('/orders/track/:orderNumber', (req, res) => {
  const orderNum = String(req.params.orderNumber || '').trim().toUpperCase();
  const order = db.prepare('SELECT * FROM orders WHERE UPPER(order_number) = ?').get(orderNum);
  if (!order) {
    return res.status(404).json({ error: 'Order not found. Please check your Order ID.' });
  }
  const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(order.id);
  const history = db.prepare('SELECT status, note, created_at FROM order_status_history WHERE order_id = ? ORDER BY id ASC').all(order.id);

  // Return safe customer-facing summary (mask full sensitive signature)
  const { razorpay_signature, ...safeOrder } = order;
  res.json({ order: safeOrder, items, history });
});

// ============ CUSTOM CAKE REQUESTS ============
router.post('/custom-cakes', optionalCustomer, uploadImage.single('reference_image'), (req, res) => {
  try {
    const {
      customer_name,
      customer_mobile,
      customer_email = '',
      cake_size,
      flavour,
      egg_type = 'Eggless',
      theme = '',
      personalized_message = '',
      delivery_date,
      special_instructions = '',
    } = req.body;

    if (!customer_name || !customer_mobile || !cake_size || !flavour || !delivery_date) {
      return res.status(400).json({ error: 'Please complete all required custom cake details.' });
    }

    const requestNumber = generateCustomRequestNumber();
    const referenceUrl = req.file ? `/uploads/${req.file.filename}` : '';

    const info = db
      .prepare(
        `INSERT INTO custom_cake_requests (
          request_number, customer_id, customer_name, customer_mobile, customer_email,
          reference_image_url, cake_size, flavour, egg_type, theme,
          personalized_message, delivery_date, special_instructions
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        requestNumber,
        req.customer?.id || null,
        customer_name,
        customer_mobile,
        customer_email,
        referenceUrl,
        cake_size,
        flavour,
        egg_type,
        theme,
        personalized_message,
        delivery_date,
        special_instructions
      );

    const request = db.prepare('SELECT * FROM custom_cake_requests WHERE id = ?').get(info.lastInsertRowid);
    res.status(201).json({ success: true, request });
  } catch (err) {
    res.status(400).json({ error: err.message || 'Could not submit custom cake request.' });
  }
});

router.get('/custom-cakes/my', requireCustomer, (req, res) => {
  const requests = db
    .prepare('SELECT * FROM custom_cake_requests WHERE customer_id = ? OR customer_mobile = ? ORDER BY id DESC')
    .all(req.customer.id, req.customer.mobile);
  res.json({ requests });
});

module.exports = router;
