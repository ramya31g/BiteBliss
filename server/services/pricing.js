const { db } = require('../db');

function parseJsonSafe(str, fallback = []) {
  if (!str) return fallback;
  if (typeof str !== 'string') return str;
  try {
    return JSON.parse(str);
  } catch {
    return fallback;
  }
}

function formatProduct(row) {
  if (!row) return null;
  return {
    ...row,
    weight_options: parseJsonSafe(row.weight_options, []),
    flavours: parseJsonSafe(row.flavours, []),
    gallery_urls: parseJsonSafe(row.gallery_urls, []),
    is_eggless_available: Boolean(row.is_eggless_available),
    is_eggless_only: Boolean(row.is_eggless_only),
    is_available: Boolean(row.is_available),
    is_bestseller: Boolean(row.is_bestseller),
    is_featured: Boolean(row.is_featured),
    is_new: Boolean(row.is_new),
    is_special_offer: Boolean(row.is_special_offer),
    effective_price: row.discount_price && row.discount_price < row.base_price
      ? Number(row.discount_price)
      : Number(row.base_price),
  };
}

function calculateUnitPrice(product, weight, eggType = 'Eggless') {
  const weights = parseJsonSafe(product.weight_options, []);
  const matched = weights.find((w) => w.label === weight);
  const multiplier = matched ? Number(matched.multiplier || 1) : 1;

  const base = product.discount_price && product.discount_price < product.base_price
    ? Number(product.discount_price)
    : Number(product.base_price);

  let price = Math.round(base * multiplier);
  if (eggType === 'Eggless' && !product.is_eggless_only && product.type === 'cake') {
    // Keep seamless pricing (no hidden surprise charge — or small configurable option)
    price = price;
  }
  return price;
}

function getDeliveryFee(subtotal) {
  const defaultFee = Number(process.env.DEFAULT_DELIVERY_FEE || 49);
  const threshold = Number(process.env.FREE_DELIVERY_THRESHOLD || 999);
  if (subtotal <= 0) return 0;
  return subtotal >= threshold ? 0 : defaultFee;
}

function evaluateCoupon(code, subtotal) {
  if (!code || !String(code).trim()) {
    return { valid: false, discount: 0, message: 'Please enter a coupon code.' };
  }
  const normalized = String(code).trim().toUpperCase();
  const coupon = db.prepare('SELECT * FROM coupons WHERE UPPER(code) = ?').get(normalized);
  if (!coupon) {
    return { valid: false, discount: 0, message: 'Invalid coupon code.' };
  }
  if (!coupon.is_active) {
    return { valid: false, discount: 0, message: 'This coupon is no longer active.' };
  }
  if (coupon.expires_at && new Date(coupon.expires_at) < new Date()) {
    return { valid: false, discount: 0, message: 'This coupon has expired.' };
  }
  if (coupon.usage_limit && coupon.used_count >= coupon.usage_limit) {
    return { valid: false, discount: 0, message: 'This coupon has reached its usage limit.' };
  }
  if (subtotal < Number(coupon.min_purchase || 0)) {
    return {
      valid: false,
      discount: 0,
      message: `Minimum order of ₹${Number(coupon.min_purchase)} required for ${coupon.code}.`,
    };
  }

  let discount = 0;
  if (coupon.discount_type === 'percent') {
    discount = Math.round((subtotal * Number(coupon.discount_value)) / 100);
    if (coupon.max_discount) {
      discount = Math.min(discount, Number(coupon.max_discount));
    }
  } else {
    discount = Math.min(subtotal, Math.round(Number(coupon.discount_value)));
  }

  return {
    valid: true,
    coupon: {
      id: coupon.id,
      code: coupon.code,
      title: coupon.title,
      discount_type: coupon.discount_type,
      discount_value: coupon.discount_value,
      min_purchase: coupon.min_purchase,
      max_discount: coupon.max_discount,
    },
    discount,
    message: `Coupon ${coupon.code} applied! You saved ₹${discount}.`,
  };
}

function generateOrderNumber() {
  const now = new Date();
  const y = String(now.getFullYear()).slice(-2);
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `BB-${y}${m}${d}-${rand}`;
}

function generateCustomRequestNumber() {
  const rand = Math.random().toString(36).substring(2, 7).toUpperCase();
  return `BBC-${rand}`;
}

module.exports = {
  parseJsonSafe,
  formatProduct,
  calculateUnitPrice,
  getDeliveryFee,
  evaluateCoupon,
  generateOrderNumber,
  generateCustomRequestNumber,
};
