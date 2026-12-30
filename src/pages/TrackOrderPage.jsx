import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Search,
  ShoppingBag,
  CheckCircle2,
  ChefHat,
  Package,
  Truck,
  Home,
  XCircle,
} from 'lucide-react';
import { api, formatINR } from '../lib/api';

const STAGES = [
  { key: 'Pending', label: 'Order Placed', icon: ShoppingBag },
  { key: 'Confirmed', label: 'Order Confirmed', icon: CheckCircle2 },
  { key: 'Preparing', label: 'Cake Preparation', icon: ChefHat },
  { key: 'Ready', label: 'Ready for Delivery', icon: Package },
  { key: 'Out for Delivery', label: 'Out for Delivery', icon: Truck },
  { key: 'Delivered', label: 'Delivered', icon: Home },
];

export function TrackOrderPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initial = searchParams.get('order') || '';
  const [orderInput, setOrderInput] = useState(initial);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const fetchOrder = async (num) => {
    if (!num.trim()) return;
    setLoading(true);
    setError('');
    try {
      const res = await api(`/orders/track/${encodeURIComponent(num.trim())}`);
      setResult(res);
    } catch (err) {
      setResult(null);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initial) fetchOrder(initial);
  }, [initial]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!orderInput.trim()) return;
    setSearchParams({ order: orderInput.trim().toUpperCase() });
    fetchOrder(orderInput);
  };

  const currentIndex = result
    ? STAGES.findIndex((s) => s.key === result.order.order_status)
    : -1;
  const isCancelled = result?.order?.order_status === 'Cancelled';

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="text-center max-w-2xl mx-auto space-y-3">
        <h1 className="font-display text-3xl sm:text-5xl font-bold text-[#4B2925]">Track Your Sweet Order</h1>
        <p className="text-sm text-[#7D5650]">
          Enter your BiteBliss Order ID (e.g. <code className="bg-[#FCE8EF] px-2 py-0.5 rounded font-semibold">BB-SEED-1001</code>) to see live baking & delivery progress.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="max-w-xl mx-auto flex gap-2.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#8B5E58] absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={orderInput}
            onChange={(e) => setOrderInput(e.target.value.toUpperCase())}
            placeholder="Enter Order ID (e.g. BB-261230-XXXX)"
            className="w-full pl-11 pr-4 py-3.5 rounded-full bg-white border border-[#F8D7E5] text-sm uppercase tracking-wider focus:outline-none focus:ring-2 focus:ring-[#E9A9BE] shadow-sm"
          />
        </div>
        <button type="submit" disabled={loading} className="btn-primary px-8 py-3.5 text-sm font-bold cursor-pointer">
          {loading ? 'Checking...' : 'Track'}
        </button>
      </form>

      {error && (
        <div className="max-w-xl mx-auto p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-sm text-center">
          {error}
        </div>
      )}

      {result && (
        <div className="bg-white rounded-[2.25rem] border border-[#FCE8EF] shadow-lg p-6 sm:p-10 space-y-8 animate-fade-up">
          {/* Header */}
          <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[#FCE8EF]">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#C96F8E]">Order ID</p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#4B2925]">{result.order.order_number}</h2>
              <p className="text-xs text-[#8B5E58] mt-1">
                Scheduled Delivery: {result.order.delivery_date} · {result.order.delivery_time}
              </p>
            </div>
            <span
              className={`px-5 py-2 rounded-full text-sm font-bold ${
                isCancelled ? 'bg-rose-100 text-rose-700' : 'bg-[#FCE8EF] text-[#4B2925]'
              }`}
            >
              {result.order.order_status}
            </span>
          </div>

          {/* 6-Stage Stepper */}
          {isCancelled ? (
            <div className="p-6 rounded-2xl bg-rose-50 border border-rose-200 flex items-center gap-3 text-rose-700">
              <XCircle className="w-8 h-8 shrink-0" />
              <div>
                <p className="font-bold">This order was cancelled</p>
                <p className="text-xs mt-0.5">Please contact hello@bitebliss.in if you need any assistance.</p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
              {STAGES.map((stage, idx) => {
                const Icon = stage.icon;
                const active = idx <= currentIndex;
                const current = idx === currentIndex;
                return (
                  <div
                    key={stage.key}
                    className={`p-4 rounded-2xl border text-center transition-all ${
                      current
                        ? 'bg-[#4B2925] text-white border-[#4B2925] shadow-lg scale-105'
                        : active
                          ? 'bg-[#FCE8EF] text-[#4B2925] border-[#E9A9BE]'
                          : 'bg-[#FFF8F0] text-[#9C7670] border-[#F8D7E5]'
                    }`}
                  >
                    <div className={`w-10 h-10 rounded-full mx-auto flex items-center justify-center mb-2 ${current ? 'bg-[#E9A9BE] text-white' : active ? 'bg-white text-[#4B2925]' : 'bg-white/70'}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <p className="text-xs font-bold leading-snug">{stage.label}</p>
                  </div>
                );
              })}
            </div>
          )}

          {/* Details & Items */}
          <div className="grid md:grid-cols-2 gap-8 pt-4 border-t border-[#FCE8EF]">
            <div className="space-y-3">
              <h3 className="font-display font-bold text-lg text-[#4B2925]">Items in Your Box</h3>
              {result.items.map((item) => (
                <div key={item.id} className="flex items-center gap-3 p-3 rounded-2xl bg-[#FFF8F0]">
                  <img src={item.product_image} alt={item.product_name} className="w-14 h-14 rounded-xl object-cover bg-[#FCE8EF]" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-[#4B2925] truncate">{item.product_name}</p>
                    <p className="text-xs text-[#8B5E58]">{item.weight} · {item.egg_type} · Qty {item.quantity}</p>
                  </div>
                  <span className="font-bold text-sm text-[#4B2925]">{formatINR(item.line_total)}</span>
                </div>
              ))}
              <div className="flex justify-between pt-2 text-sm font-bold text-[#4B2925]">
                <span>Total ({result.order.payment_method})</span>
                <span>{formatINR(result.order.total_amount)}</span>
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="font-display font-bold text-lg text-[#4B2925]">Live Timeline</h3>
              <div className="space-y-3 border-l-2 border-[#F8D7E5] pl-4">
                {result.history.map((h, i) => (
                  <div key={i} className="relative">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#C96F8E] absolute -left-[22px] top-1.5" />
                    <p className="text-sm font-bold text-[#4B2925]">{h.status}</p>
                    <p className="text-xs text-[#7D5650]">{h.note}</p>
                    <p className="text-[11px] text-[#9C7670] mt-0.5">{h.created_at}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
