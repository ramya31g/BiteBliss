import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  CreditCard,
  Banknote,
  ShieldCheck,
  Tag,
  Package,
  MapPin,
  Sparkles,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { api, formatINR, loadRazorpayScript } from '../lib/api';

const TIME_SLOTS = ['10:00 AM – 1:00 PM', '1:00 PM – 4:00 PM', '4:00 PM – 7:00 PM', '7:00 PM – 10:00 PM'];

export function CheckoutPage() {
  const {
    customer,
    addresses,
    cart,
    cartSubtotal,
    discountAmount,
    deliveryFee,
    cartTotal,
    appliedCoupon,
    setAppliedCoupon,
    clearCart,
    showToast,
  } = useStore();
  const navigate = useNavigate();

  const [paymentConfig, setPaymentConfig] = useState({ razorpayEnabled: false });
  const [paymentMethod, setPaymentMethod] = useState('COD');
  const [couponCode, setCouponCode] = useState(appliedCoupon?.code || '');
  const [submitting, setSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState(null);

  const [form, setForm] = useState({
    customer_name: customer?.name || '',
    customer_mobile: customer?.mobile || '',
    customer_email: customer?.email || '',
    address_line: '',
    landmark: '',
    city: '',
    pincode: '',
    delivery_date: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
    delivery_time: TIME_SLOTS[2],
    special_instructions: '',
  });

  useEffect(() => {
    api('/orders/payment-config').then(setPaymentConfig).catch(() => {});
  }, []);

  useEffect(() => {
    if (customer) {
      setForm((f) => ({
        ...f,
        customer_name: f.customer_name || customer.name || '',
        customer_mobile: f.customer_mobile || customer.mobile || '',
        customer_email: f.customer_email || customer.email || '',
      }));
    }
  }, [customer]);

  const useSavedAddress = (addr) => {
    setForm((f) => ({
      ...f,
      customer_name: addr.full_name,
      customer_mobile: addr.mobile,
      address_line: addr.address_line,
      landmark: addr.landmark || '',
      city: addr.city,
      pincode: addr.pincode,
    }));
    showToast(`Applied saved address: ${addr.label}`);
  };

  const applyCoupon = async () => {
    if (!couponCode.trim()) return;
    try {
      const res = await api('/coupons/validate', {
        method: 'POST',
        body: { code: couponCode.trim(), subtotal: cartSubtotal },
      });
      setAppliedCoupon({ ...res.coupon, discount: res.discount });
      showToast(res.message);
    } catch (err) {
      setAppliedCoupon(null);
      showToast(err.message, 'error');
    }
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    if (cart.length === 0) return showToast('Your cart is empty.', 'error');

    const payload = {
      ...form,
      coupon_code: appliedCoupon?.code || null,
      items: cart.map((i) => ({
        product_id: i.product_id,
        name: i.name,
        weight: i.weight,
        flavour: i.flavour,
        egg_type: i.egg_type,
        cake_message: i.cake_message,
        quantity: i.quantity,
      })),
    };

    setSubmitting(true);
    try {
      if (paymentMethod === 'COD') {
        const res = await api('/orders', { method: 'POST', body: payload });
        setConfirmedOrder(res.order);
        await clearCart();
        showToast('Order placed! Happiness is on its way.');
      } else {
        // Real Razorpay flow with backend HMAC signature verification
        const orderRes = await api('/orders/razorpay/create', { method: 'POST', body: payload });
        const loaded = await loadRazorpayScript();
        if (!loaded) {
          throw new Error('Could not load Razorpay Checkout SDK.');
        }

        await new Promise((resolve, reject) => {
          const rzp = new window.Razorpay({
            key: orderRes.key_id,
            amount: orderRes.amount,
            currency: orderRes.currency,
            name: 'BiteBliss Bakery',
            description: 'Fresh Cakes & Artisan Desserts',
            image: '/images/bitebliss-logo.jpg',
            order_id: orderRes.razorpay_order_id,
            prefill: {
              name: form.customer_name,
              email: form.customer_email,
              contact: form.customer_mobile,
            },
            theme: { color: '#4B2925' },
            handler: async (response) => {
              try {
                const verifyRes = await api('/orders/razorpay/verify', {
                  method: 'POST',
                  body: {
                    ...payload,
                    razorpay_order_id: response.razorpay_order_id,
                    razorpay_payment_id: response.razorpay_payment_id,
                    razorpay_signature: response.razorpay_signature,
                  },
                });
                setConfirmedOrder(verifyRes.order);
                await clearCart();
                showToast('Payment verified & order confirmed!');
                resolve();
              } catch (err) {
                reject(err);
              }
            },
            modal: {
              ondismiss: () => reject(new Error('Payment cancelled.')),
            },
          });
          rzp.open();
        });
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedOrder) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16">
        <div className="bg-white rounded-[2.25rem] border border-[#FCE8EF] shadow-xl p-8 sm:p-12 text-center space-y-5">
          <div className="w-20 h-20 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-11 h-11" />
          </div>
          <span className="inline-flex items-center gap-1.5 px-4 py-1 rounded-full bg-[#FCE8EF] text-[#C96F8E] text-xs font-bold uppercase tracking-widest">
            <Sparkles className="w-3.5 h-3.5" /> Order Confirmed
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#4B2925]">
            Thank You, {confirmedOrder.customer_name}!
          </h1>
          <p className="text-sm text-[#6E443E]">
            Your BiteBliss order has been received and our bakers are getting ready to craft something sweet.
          </p>

          <div className="bg-[#FFF8F0] rounded-2xl border border-[#F8D7E5] p-5 text-left space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-[#8B5E58]">Order ID</span>
              <span className="font-bold text-[#4B2925] tracking-wider">{confirmedOrder.order_number}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#8B5E58]">Payment</span>
              <span className="font-semibold text-[#4B2925]">{confirmedOrder.payment_method} ({confirmedOrder.payment_status})</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#8B5E58]">Delivery Schedule</span>
              <span className="font-semibold text-[#4B2925]">{confirmedOrder.delivery_date} · {confirmedOrder.delivery_time}</span>
            </div>
            <div className="flex justify-between pt-2 border-t border-[#F8D7E5]">
              <span className="font-bold text-[#4B2925]">Total Payable</span>
              <span className="font-bold text-lg text-[#4B2925]">{formatINR(confirmedOrder.total_amount)}</span>
            </div>
          </div>

          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link
              to={`/track-order?order=${confirmedOrder.order_number}`}
              className="btn-primary px-7 py-3 text-sm font-bold inline-flex items-center gap-2"
            >
              <Package className="w-4 h-4" /> Track Order
            </Link>
            <Link to="/" className="btn-soft px-7 py-3 text-sm font-bold">
              Back to Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-24 text-center space-y-4">
        <h1 className="font-display text-3xl font-bold text-[#4B2925]">Nothing to checkout yet</h1>
        <button onClick={() => navigate('/shop')} className="btn-primary px-7 py-3 text-sm font-semibold cursor-pointer">
          Browse Cakes & Desserts
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-8">
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#4B2925]">Checkout</h1>
        <p className="text-sm text-[#7D5650] mt-1">Freshness sealed, delivered right on your chosen time slot.</p>
      </div>

      <form onSubmit={handlePlaceOrder} className="grid lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-6">
          {/* Saved Addresses */}
          {addresses.length > 0 && (
            <div className="bg-white rounded-3xl border border-[#FCE8EF] p-6 space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-[#8B5E58] flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#C96F8E]" /> Quick Select Saved Address
              </p>
              <div className="grid sm:grid-cols-2 gap-3">
                {addresses.map((a) => (
                  <button
                    type="button"
                    key={a.id}
                    onClick={() => useSavedAddress(a)}
                    className="text-left p-4 rounded-2xl border border-[#F8D7E5] hover:bg-[#FCE8EF] transition-colors cursor-pointer"
                  >
                    <span className="text-xs font-bold text-[#C96F8E] uppercase">{a.label}</span>
                    <p className="text-sm font-semibold text-[#4B2925] mt-0.5">{a.full_name}</p>
                    <p className="text-xs text-[#7D5650] line-clamp-2">{a.address_line}, {a.city} - {a.pincode}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Customer & Delivery Details */}
          <div className="bg-white rounded-3xl border border-[#FCE8EF] p-6 sm:p-8 space-y-5 shadow-sm">
            <h2 className="font-display text-xl font-bold text-[#4B2925]">1. Delivery Information</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#4B2925] mb-1">Full Name *</label>
                <input
                  required
                  value={form.customer_name}
                  onChange={(e) => setForm({ ...form, customer_name: e.target.value })}
                  className="w-full px-4 py-3 rounded-2xl bg-[#FFF8F0] border border-[#F8D7E5] text-sm focus:outline-none focus:ring-2 focus:ring-[#E9A9BE]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#4B2925] mb-1">Mobile Number *</label>
                <input
                  required
                  pattern="[0-9+ ]{10,14}"
                  value={form.customer_mobile}
                  onChange={(e) => setForm({ ...form, customer_mobile: e.target.value })}
                  className="w-full px-4 py-3 rounded-2xl bg-[#FFF8F0] border border-[#F8D7E5] text-sm focus:outline-none focus:ring-2 focus:ring-[#E9A9BE]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#4B2925] mb-1">Email Address (Optional)</label>
                <input
                  type="email"
                  value={form.customer_email}
                  onChange={(e) => setForm({ ...form, customer_email: e.target.value })}
                  className="w-full px-4 py-3 rounded-2xl bg-[#FFF8F0] border border-[#F8D7E5] text-sm focus:outline-none focus:ring-2 focus:ring-[#E9A9BE]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#4B2925] mb-1">Delivery Address *</label>
                <input
                  required
                  value={form.address_line}
                  onChange={(e) => setForm({ ...form, address_line: e.target.value })}
                  placeholder="House/Flat no., Building, Street"
                  className="w-full px-4 py-3 rounded-2xl bg-[#FFF8F0] border border-[#F8D7E5] text-sm focus:outline-none focus:ring-2 focus:ring-[#E9A9BE]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#4B2925] mb-1">Landmark</label>
                <input
                  value={form.landmark}
                  onChange={(e) => setForm({ ...form, landmark: e.target.value })}
                  placeholder="Near park, café, etc."
                  className="w-full px-4 py-3 rounded-2xl bg-[#FFF8F0] border border-[#F8D7E5] text-sm focus:outline-none focus:ring-2 focus:ring-[#E9A9BE]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#4B2925] mb-1">City *</label>
                  <input
                    required
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    className="w-full px-4 py-3 rounded-2xl bg-[#FFF8F0] border border-[#F8D7E5] text-sm focus:outline-none focus:ring-2 focus:ring-[#E9A9BE]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#4B2925] mb-1">Pincode *</label>
                  <input
                    required
                    pattern="\d{6}"
                    maxLength={6}
                    value={form.pincode}
                    onChange={(e) => setForm({ ...form, pincode: e.target.value.replace(/\D/g, '') })}
                    className="w-full px-4 py-3 rounded-2xl bg-[#FFF8F0] border border-[#F8D7E5] text-sm focus:outline-none focus:ring-2 focus:ring-[#E9A9BE]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#4B2925] mb-1">Delivery Date *</label>
                <input
                  required
                  type="date"
                  min={new Date().toISOString().slice(0, 10)}
                  value={form.delivery_date}
                  onChange={(e) => setForm({ ...form, delivery_date: e.target.value })}
                  className="w-full px-4 py-3 rounded-2xl bg-[#FFF8F0] border border-[#F8D7E5] text-sm focus:outline-none focus:ring-2 focus:ring-[#E9A9BE]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#4B2925] mb-1">Delivery Time Slot *</label>
                <select
                  value={form.delivery_time}
                  onChange={(e) => setForm({ ...form, delivery_time: e.target.value })}
                  className="w-full px-4 py-3 rounded-2xl bg-[#FFF8F0] border border-[#F8D7E5] text-sm focus:outline-none focus:ring-2 focus:ring-[#E9A9BE]"
                >
                  {TIME_SLOTS.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#4B2925] mb-1">Special Delivery Instructions</label>
                <textarea
                  rows={2}
                  value={form.special_instructions}
                  onChange={(e) => setForm({ ...form, special_instructions: e.target.value })}
                  placeholder="Call on arrival, ring bell lightly, include candles..."
                  className="w-full px-4 py-3 rounded-2xl bg-[#FFF8F0] border border-[#F8D7E5] text-sm focus:outline-none focus:ring-2 focus:ring-[#E9A9BE]"
                />
              </div>
            </div>
          </div>

          {/* Payment Method */}
          <div className="bg-white rounded-3xl border border-[#FCE8EF] p-6 sm:p-8 space-y-4 shadow-sm">
            <h2 className="font-display text-xl font-bold text-[#4B2925]">2. Payment Method</h2>

            <div className="grid sm:grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => setPaymentMethod('COD')}
                className={`p-5 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                  paymentMethod === 'COD' ? 'border-[#4B2925] bg-[#FCE8EF]/60' : 'border-[#F8D7E5] hover:bg-[#FFF8F0]'
                }`}
              >
                <Banknote className="w-6 h-6 text-[#4B2925] mb-2" />
                <p className="font-bold text-sm text-[#4B2925]">Cash on Delivery</p>
                <p className="text-xs text-[#7D5650] mt-0.5">Pay smoothly when your treats arrive</p>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod('RAZORPAY')}
                className={`p-5 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                  paymentMethod === 'RAZORPAY' ? 'border-[#4B2925] bg-[#FCE8EF]/60' : 'border-[#F8D7E5] hover:bg-[#FFF8F0]'
                }`}
              >
                <CreditCard className="w-6 h-6 text-[#C96F8E] mb-2" />
                <p className="font-bold text-sm text-[#4B2925]">Pay Online (Razorpay)</p>
                <p className="text-xs text-[#7D5650] mt-0.5">
                  {paymentConfig.razorpayEnabled
                    ? 'UPI, Cards, Netbanking · Server-verified'
                    : 'Requires Razorpay API keys in .env'}
                </p>
              </button>
            </div>

            <div className="flex items-center gap-2 text-xs text-[#7D5650] pt-1">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>All online payments are cryptographically verified via HMAC-SHA256 on our backend before confirmation.</span>
            </div>
          </div>
        </div>

        {/* Summary Sidebar */}
        <div className="lg:col-span-5 bg-white rounded-3xl border border-[#FCE8EF] p-6 sm:p-8 space-y-5 shadow-sm sticky top-28">
          <h2 className="font-display text-xl font-bold text-[#4B2925]">Order Summary</h2>
          <div className="space-y-3 max-h-72 overflow-y-auto soft-scrollbar pr-1">
            {cart.map((item) => (
              <div key={item.id} className="flex items-center gap-3 pb-3 border-b border-[#FCE8EF]">
                <img src={item.image_url} alt={item.name} className="w-14 h-14 rounded-xl object-cover shrink-0 bg-[#FCE8EF]" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-[#4B2925] truncate">{item.name}</p>
                  <p className="text-[11px] text-[#8B5E58]">{item.weight} · {item.egg_type} · Qty {item.quantity}</p>
                </div>
                <span className="text-sm font-bold text-[#4B2925]">{formatINR(item.line_total || item.unit_price * item.quantity)}</span>
              </div>
            ))}
          </div>

          <div className="flex gap-2">
            <div className="relative flex-1">
              <Tag className="w-3.5 h-3.5 text-[#C96F8E] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                placeholder="Coupon code"
                className="w-full pl-9 pr-3 py-2.5 rounded-full bg-[#FFF8F0] border border-[#F8D7E5] text-xs uppercase tracking-wider"
              />
            </div>
            <button type="button" onClick={applyCoupon} className="px-4 py-2.5 rounded-full bg-[#FCE8EF] text-xs font-bold text-[#4B2925] hover:bg-[#F8D7E5] cursor-pointer">
              Apply
            </button>
          </div>

          <div className="space-y-2 text-sm border-t border-[#FCE8EF] pt-4">
            <div className="flex justify-between text-[#6E443E]">
              <span>Subtotal</span>
              <span className="font-semibold text-[#4B2925]">{formatINR(cartSubtotal)}</span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Discount ({appliedCoupon?.code})</span>
                <span className="font-semibold">-{formatINR(discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between text-[#6E443E]">
              <span>Delivery Fee</span>
              <span className="font-semibold text-[#4B2925]">{deliveryFee === 0 ? 'FREE' : formatINR(deliveryFee)}</span>
            </div>
            <div className="flex justify-between text-xl font-bold text-[#4B2925] pt-3 border-t border-[#FCE8EF]">
              <span>Final Total</span>
              <span>{formatINR(cartTotal)}</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full btn-primary py-4 text-sm font-bold cursor-pointer disabled:opacity-60"
          >
            {submitting
              ? 'Processing...'
              : paymentMethod === 'RAZORPAY'
                ? `Pay ${formatINR(cartTotal)} Securely`
                : `Place Order (COD) · ${formatINR(cartTotal)}`}
          </button>
        </div>
      </form>
    </div>
  );
}
