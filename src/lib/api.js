export async function api(path, options = {}) {
  const config = {
    credentials: 'include',
    headers: {
      ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      ...(options.headers || {}),
    },
    ...options,
  };

  if (options.body && !(options.body instanceof FormData) && typeof options.body !== 'string') {
    config.body = JSON.stringify(options.body);
  }

  const res = await fetch(`/api${path}`, config);
  const contentType = res.headers.get('content-type') || '';

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    if (contentType.includes('application/json')) {
      const errData = await res.json().catch(() => ({}));
      message = errData.error || errData.message || message;
    }
    const err = new Error(message);
    err.status = res.status;
    throw err;
  }

  if (contentType.includes('application/json')) {
    return res.json();
  }
  return res.text();
}

export function formatINR(amount) {
  const num = Number(amount || 0);
  return `₹${num.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
}

export function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export function calcPriceByWeight(product, weightLabel) {
  const weights = Array.isArray(product?.weight_options) ? product.weight_options : [];
  const match = weights.find((w) => w.label === weightLabel);
  const mult = match ? Number(match.multiplier || 1) : 1;
  const base =
    product?.discount_price && Number(product.discount_price) < Number(product.base_price)
      ? Number(product.discount_price)
      : Number(product?.base_price || 0);
  return Math.round(base * mult);
}
