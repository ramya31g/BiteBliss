import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Minus, Plus, Trash2, Tag, ArrowRight, ShoppingBag, Sparkles, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { api, formatINR } from '../lib/api';

export function CartPage() {
  const {
    cart,
    cartSubtotal,
    deliveryFee,
    discountAmount,
    cartTotal,
    appliedCoupon,
    setAppliedCoupon,
    updateCartItem,
    removeCartItem,
    showToast,
  } = useStore();
  const navigate = useNavigate();
  const [couponInput, setCouponInput] = useState(appliedCoupon?.code || '');
  const [checking, setChecking] = useState(false);

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    setChecking(true);
    try {
      const res = await api('/coupons/validate', {
        method: 'POST',
        body: { code: couponInput.trim(), subtotal: cartSubtotal },
      });
      setAppliedCoupon({ ...res.coupon, discount: res.discount });
      showToast(res.message);
    } catch (err) {
      setAppliedCoupon(null);
      showToast(err.message, 'error');
    } finally {
      setChecking(false);
    }
  };

  if (cart.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-24 text-center space-y-5">
        <div className="w-20 h-20 rounded-full bg-[#FCE8EF] text-[#C96F8E] flex items-center justify-center mx-auto">
          <ShoppingBag className="w-9 h-9" />
        </div>
        <h1 className="font-display text-3xl font-bold text-[#4B2925]">Your Sweet Box Is Empty</h1>
        <p className="text-sm text-[#7D5650]">Fill it with handcrafted celebration cakes, macarons, and warm fudge brownies!</p>
        <div className="pt-2 flex justify-center gap-3">
          <Link to="/cakes" className="btn-primary px-8 py-3 text-sm font-semibold">Explore Cakes</Link>
          <Link to="/desserts" className="btn-soft px-8 py-3 text-sm font-semibold">Browse Desserts</Link>
        </div>
      </div>
    );
  }

  const freeThreshold = 999;
  const remainingForFree = Math.max(0, freeThreshold - (cartSubtotal - discountAmount));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-8">
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#4B2925]">Your Shopping Box</h1>
        <p className="text-sm text-[#7D5650] mt-1">{cart.length} item{cart.length === 1 ? '' : 's'} ready for your celebration</p>
      </div>

      {/* Free delivery nudge */}
      <div className="mb-6 px-5 py-3 rounded-2xl bg-[#FCE8EF] border border-[#F8D7E5] text-sm text-[#4B2925] flex items-center gap-2">
        <Sparkles className="w-4 h-4 text-[#C96F8E] shrink-0" />
        {remainingForFree > 0 ? (
          <span>Add <strong>{formatINR(remainingForFree)}</strong> more for <strong>FREE chilled delivery!</strong></span>
        ) : (
          <span>Yay! Your order qualifies for <strong>FREE chilled delivery!</strong></span>
        )}
      </div>

      <div className="grid lg:grid-cols-12 gap-8 items-start">
        {/* Items List */}
        <div className="lg:col-span-8 space-y-4">
          {cart.map((item) => (
            <div
              key={item.id}
              className="bg-white rounded-3xl border border-[#FCE8EF] p-4 sm:p-5 flex flex-col sm:flex-row gap-4 shadow-sm"
            >
              <Link to={`/product/${item.slug}`} className="w-full sm:w-28 h-28 rounded-2xl overflow-hidden bg-[#FCE8EF] shrink-0">
                <img src={item.image_url} alt={item.name} className="w-full h-full object-cover" />
              </Link>

              <div className="flex-1 flex flex-col justify-between gap-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <Link to={`/product/${item.slug}`} className="font-display font-bold text-lg text-[#4B2925] hover:text-[#C96F8E]">
                      {item.name}
                    </Link>
                    <p className="text-xs text-[#8B5E58] mt-0.5">
                      {item.egg_type} {item.flavour ? `· ${item.flavour}` : ''}
                    </p>
                    {item.cake_message && (
                      <p className="text-xs text-[#C96F8E] mt-1 italic">Message: &ldquo;{item.cake_message}&rdquo;</p>
                    )}
                  </div>
                  <button
                    onClick={() => removeCartItem(item.id)}
                    aria-label="Remove item"
                    className="p-2 rounded-full text-[#8B5E58] hover:text-rose-700 hover:bg-rose-50 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    {item.weight_options?.length > 0 && (
                      <select
                        value={item.weight}
                        onChange={(e) => updateCartItem(item.id, { weight: e.target.value })}
                        className="px-3 py-1.5 rounded-full bg-[#FFF8F0] border border-[#F8D7E5] text-xs font-semibold text-[#4B2925] cursor-pointer"
                      >
                        {item.weight_options.map((w) => (
                          <option key={w.label} value={w.label}>{w.label}</option>
                        ))}
                      </select>
                    )}

                    <div className="inline-flex items-center bg-[#FFF8F0] border border-[#F8D7E5] rounded-full p-0.5">
                      <button
                        onClick={() => updateCartItem(item.id, { quantity: Math.max(1, item.quantity - 1) })}
                        className="w-7 h-7 rounded-full hover:bg-[#FCE8EF] flex items-center justify-center cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-7 text-center text-xs font-bold">{item.quantity}</span>
                      <button
                        onClick={() => updateCartItem(item.id, { quantity: Math.min(20, item.quantity + 1) })}
                        className="w-7 h-7 rounded-full hover:bg-[#FCE8EF] flex items-center justify-center cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="text-right">
                    <p className="text-lg font-bold text-[#4B2925]">{formatINR(item.line_total || item.unit_price * item.quantity)}</p>
                    <p className="text-[11px] text-[#8B5E58]">{formatINR(item.unit_price)} each</p>
                  </div>
                </div>
              </div>
            </div>
          ))}

          <Link to="/shop" className="inline-flex items-center gap-2 text-sm font-semibold text-[#4B2925] hover:text-[#C96F8E] pt-2">
            ← Continue Shopping
          </Link>
        </div>

        {/* Summary Card */}
        <div className="lg:col-span-4 bg-white rounded-3xl border border-[#FCE8EF] p-6 shadow-sm space-y-5 sticky top-28">
          <h2 className="font-display text-xl font-bold text-[#4B2925]">Order Summary</h2>

          {/* Coupon Form */}
          <form onSubmit={handleApplyCoupon} className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-[#8B5E58] flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5 text-[#C96F8E]" /> Have a Coupon Code?
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                placeholder="e.g. BLISS20"
                className="flex-1 px-4 py-2.5 rounded-full bg-[#FFF8F0] border border-[#F8D7E5] text-sm uppercase tracking-wider focus:outline-none focus:ring-2 focus:ring-[#E9A9BE]"
              />
              <button
                type="submit"
                disabled={checking}
                className="px-5 py-2.5 rounded-full bg-[#4B2925] text-white text-xs font-bold hover:bg-[#5E3530] cursor-pointer disabled:opacity-60"
              >
                {checking ? '...' : 'Apply'}
              </button>
            </div>
            {appliedCoupon && (
              <div className="flex items-center justify-between px-3.5 py-2 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-semibold">
                <span>Applied {appliedCoupon.code} (-{formatINR(discountAmount)})</span>
                <button
                  type="button"
                  onClick={() => {
                    setAppliedCoupon(null);
                    setCouponInput('');
                  }}
                  className="cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </form>

          <div className="space-y-2.5 text-sm border-t border-[#FCE8EF] pt-4">
            <div className="flex justify-between text-[#6E443E]">
              <span>Subtotal</span>
              <span className="font-semibold text-[#4B2925]">{formatINR(cartSubtotal)}</span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Coupon Discount</span>
                <span className="font-semibold">-{formatINR(discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between text-[#6E443E]">
              <span>Delivery Fee</span>
              <span className="font-semibold text-[#4B2925]">
                {deliveryFee === 0 ? <span className="text-emerald-700">FREE</span> : formatINR(deliveryFee)}
              </span>
            </div>
            <div className="flex justify-between text-lg font-bold text-[#4B2925] pt-3 border-t border-[#FCE8EF]">
              <span>Total Amount</span>
              <span>{formatINR(cartTotal)}</span>
            </div>
          </div>

          <button
            onClick={() => navigate('/checkout')}
            className="w-full btn-primary py-3.5 text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            Proceed to Checkout <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
