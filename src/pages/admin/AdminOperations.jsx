import React, { useEffect, useState } from 'react';
import { Download, Search, Trash2 } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { api, formatINR } from '../../lib/api';
import { useStore } from '../../context/StoreContext';

const ORDER_STATUSES = ['Pending', 'Confirmed', 'Preparing', 'Ready', 'Out for Delivery', 'Delivered', 'Cancelled'];

// ============ ORDERS MANAGEMENT ============
export function AdminOrdersPage() {
  const { showToast } = useStore();
  const [orders, setOrders] = useState([]);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('All');

  const load = () => {
    api(`/admin/orders?q=${encodeURIComponent(q)}&status=${encodeURIComponent(status)}`)
      .then((r) => setOrders(r.orders || []))
      .catch(() => {});
  };
  useEffect(() => { load(); }, [q, status]);

  const changeStatus = async (id, nextStatus) => {
    try {
      await api(`/admin/orders/${id}/status`, { method: 'PUT', body: { status: nextStatus } });
      showToast(`Order marked as ${nextStatus}`);
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-[#4B2925]">Order Management</h1>
        <p className="text-sm text-[#8B5E58]">Status updates reflect instantly on the customer&apos;s order tracking page.</p>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search className="w-4 h-4 text-[#8B5E58] absolute left-4 top-1/2 -translate-y-1/2" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search order ID, name or mobile..." className="w-full pl-11 pr-4 py-2.5 rounded-full bg-white border border-[#F8D7E5] text-sm" />
        </div>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="px-4 py-2.5 rounded-full bg-white border border-[#F8D7E5] text-sm font-medium">
          <option value="All">All Statuses</option>
          {ORDER_STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>

      <div className="space-y-4">
        {orders.map((o) => (
          <div key={o.id} className="bg-white rounded-3xl border border-[#FCE8EF] p-5 sm:p-6 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#FCE8EF]">
              <div>
                <p className="font-display font-bold text-lg text-[#4B2925]">{o.order_number}</p>
                <p className="text-xs text-[#8B5E58]">{o.customer_name} · {o.customer_mobile} · Delivery: {o.delivery_date} ({o.delivery_time})</p>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-bold text-lg text-[#4B2925]">{formatINR(o.total_amount)}</span>
                <select
                  value={o.order_status}
                  onChange={(e) => changeStatus(o.id, e.target.value)}
                  className="px-3.5 py-2 rounded-full bg-[#FCE8EF] text-[#4B2925] text-xs font-bold border border-[#E9A9BE] cursor-pointer"
                >
                  {ORDER_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
            <div className="grid md:grid-cols-2 gap-4 text-xs text-[#6E443E]">
              <div>
                <p className="font-bold text-[#4B2925] mb-1">Ordered Items:</p>
                <ul className="space-y-1">
                  {o.items?.map((i) => (
                    <li key={i.id}>• {i.product_name} ({i.weight}, {i.egg_type}) × {i.quantity} {i.cake_message ? `— "${i.cake_message}"` : ''}</li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="font-bold text-[#4B2925] mb-1">Delivery & Payment:</p>
                <p>{o.address_line} {o.landmark}, {o.city} - {o.pincode}</p>
                <p className="mt-1"><strong>{o.payment_method}</strong> · Payment Status: <span className="uppercase font-semibold">{o.payment_status}</span></p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ============ CUSTOMERS MANAGEMENT ============
export function AdminCustomersPage() {
  const { showToast } = useStore();
  const [customers, setCustomers] = useState([]);
  const [q, setQ] = useState('');

  const load = () => api(`/admin/customers?q=${encodeURIComponent(q)}`).then((r) => setCustomers(r.customers || [])).catch(() => {});
  useEffect(() => { load(); }, [q]);

  const toggleActive = async (id) => {
    await api(`/admin/customers/${id}/toggle`, { method: 'PUT' });
    showToast('Customer status updated.');
    load();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-[#4B2925]">Customer Management</h1>
        <p className="text-sm text-[#8B5E58]">Sensitive credentials (OTPs & passwords) are never displayed here.</p>
      </div>
      <div className="relative max-w-sm">
        <Search className="w-4 h-4 text-[#8B5E58] absolute left-4 top-1/2 -translate-y-1/2" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, mobile or email..." className="w-full pl-11 pr-4 py-2.5 rounded-full bg-white border border-[#F8D7E5] text-sm" />
      </div>
      <div className="bg-white rounded-3xl border border-[#FCE8EF] shadow-sm overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs uppercase tracking-wider text-[#8B5E58] border-b border-[#FCE8EF]">
              <th className="p-4">Customer</th>
              <th className="p-4">Mobile</th>
              <th className="p-4">Orders</th>
              <th className="p-4">Total Spent</th>
              <th className="p-4">Joined</th>
              <th className="p-4">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#FCE8EF]">
            {customers.map((c) => (
              <tr key={c.id} className="hover:bg-[#FFF8F0]">
                <td className="p-4">
                  <p className="font-bold text-[#4B2925]">{c.name || 'Customer'}</p>
                  <p className="text-xs text-[#8B5E58]">{c.email || '—'}</p>
                </td>
                <td className="p-4 font-medium">+91 {c.mobile}</td>
                <td className="p-4">{c.order_count}</td>
                <td className="p-4 font-bold">{formatINR(c.total_spent)}</td>
                <td className="p-4 text-xs text-[#8B5E58]">{String(c.created_at).slice(0, 10)}</td>
                <td className="p-4">
                  <button
                    onClick={() => toggleActive(c.id)}
                    className={`px-3 py-1 rounded-full text-xs font-bold cursor-pointer ${c.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}
                  >
                    {c.is_active ? 'Active' : 'Disabled'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ============ COUPONS MANAGEMENT ============
export function AdminCouponsPage() {
  const { showToast } = useStore();
  const [coupons, setCoupons] = useState([]);
  const [form, setForm] = useState({ code: '', title: '', discount_type: 'percent', discount_value: '', min_purchase: 500, max_discount: 300, expires_at: '2027-12-31' });

  const load = () => api('/admin/coupons').then((r) => setCoupons(r.coupons || [])).catch(() => {});
  useEffect(() => { load(); }, []);

  const create = async (e) => {
    e.preventDefault();
    try {
      await api('/admin/coupons', { method: 'POST', body: form });
      showToast('Coupon created!');
      setForm({ code: '', title: '', discount_type: 'percent', discount_value: '', min_purchase: 500, max_discount: 300, expires_at: '2027-12-31' });
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const toggle = async (c) => {
    await api(`/admin/coupons/${c.id}`, { method: 'PUT', body: { is_active: !c.is_active } });
    load();
  };

  const remove = async (id) => {
    await api(`/admin/coupons/${id}`, { method: 'DELETE' });
    load();
  };

  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl font-bold text-[#4B2925]">Offers & Coupons</h1>
      <form onSubmit={create} className="bg-white rounded-3xl border border-[#FCE8EF] p-6 grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <input required placeholder="CODE (e.g. LOVE15)" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} className="px-4 py-2.5 rounded-xl bg-[#FFF8F0] border border-[#F8D7E5] text-sm uppercase" />
        <input required placeholder="Offer Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="px-4 py-2.5 rounded-xl bg-[#FFF8F0] border border-[#F8D7E5] text-sm" />
        <select value={form.discount_type} onChange={(e) => setForm({ ...form, discount_type: e.target.value })} className="px-4 py-2.5 rounded-xl bg-[#FFF8F0] border border-[#F8D7E5] text-sm">
          <option value="percent">Percentage (%)</option>
          <option value="flat">Flat Amount (₹)</option>
        </select>
        <input required type="number" placeholder="Discount Value" value={form.discount_value} onChange={(e) => setForm({ ...form, discount_value: e.target.value })} className="px-4 py-2.5 rounded-xl bg-[#FFF8F0] border border-[#F8D7E5] text-sm" />
        <input type="number" placeholder="Min Purchase (₹)" value={form.min_purchase} onChange={(e) => setForm({ ...form, min_purchase: e.target.value })} className="px-4 py-2.5 rounded-xl bg-[#FFF8F0] border border-[#F8D7E5] text-sm" />
        <input type="number" placeholder="Max Discount (₹)" value={form.max_discount} onChange={(e) => setForm({ ...form, max_discount: e.target.value })} className="px-4 py-2.5 rounded-xl bg-[#FFF8F0] border border-[#F8D7E5] text-sm" />
        <input type="date" value={form.expires_at} onChange={(e) => setForm({ ...form, expires_at: e.target.value })} className="px-4 py-2.5 rounded-xl bg-[#FFF8F0] border border-[#F8D7E5] text-sm" />
        <button type="submit" className="btn-primary py-2.5 text-sm font-bold cursor-pointer">+ Create Coupon</button>
      </form>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {coupons.map((c) => (
          <div key={c.id} className="bg-white rounded-3xl border border-[#FCE8EF] p-5 space-y-3 shadow-sm">
            <div className="flex justify-between items-start">
              <div>
                <p className="font-bold text-lg text-[#4B2925] tracking-wider">{c.code}</p>
                <p className="text-xs text-[#8B5E58]">{c.title}</p>
              </div>
              <button onClick={() => remove(c.id)} className="text-rose-500 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
            </div>
            <p className="text-xs text-[#6E443E]">
              {c.discount_type === 'percent' ? `${c.discount_value}% off` : `₹${c.discount_value} off`} · Min ₹{c.min_purchase} · Used {c.used_count}×
            </p>
            <button onClick={() => toggle(c)} className={`px-3 py-1 rounded-full text-xs font-bold cursor-pointer ${c.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-stone-100 text-stone-600'}`}>
              {c.is_active ? 'Enabled' : 'Disabled'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

// ============ CUSTOM CAKE REQUESTS ============
export function AdminCustomCakesPage() {
  const { showToast } = useStore();
  const [requests, setRequests] = useState([]);

  const load = () => api('/admin/custom-cakes').then((r) => setRequests(r.requests || [])).catch(() => {});
  useEffect(() => { load(); }, []);

  const update = async (id, payload) => {
    await api(`/admin/custom-cakes/${id}`, { method: 'PUT', body: payload });
    showToast('Custom request updated!');
    load();
  };

  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl font-bold text-[#4B2925]">Custom Cake Requests</h1>
      <div className="space-y-5">
        {requests.map((r) => (
          <div key={r.id} className="bg-white rounded-3xl border border-[#FCE8EF] p-6 grid md:grid-cols-12 gap-6 shadow-sm">
            <div className="md:col-span-3">
              {r.reference_image_url ? (
                <img src={r.reference_image_url} alt={r.theme} className="w-full aspect-square rounded-2xl object-cover bg-[#FCE8EF]" />
              ) : (
                <div className="w-full aspect-square rounded-2xl bg-[#FCE8EF] flex items-center justify-center text-xs text-[#8B5E58]">No Reference Photo</div>
              )}
            </div>
            <div className="md:col-span-9 space-y-3">
              <div className="flex flex-wrap justify-between gap-2">
                <div>
                  <span className="text-xs font-bold text-[#C96F8E]">{r.request_number}</span>
                  <h3 className="font-display text-xl font-bold text-[#4B2925]">{r.theme || r.flavour} · {r.cake_size}</h3>
                  <p className="text-xs text-[#8B5E58]">{r.customer_name} · +91 {r.customer_mobile} · Delivery: {r.delivery_date}</p>
                </div>
                <select
                  value={r.status}
                  onChange={(e) => update(r.id, { status: e.target.value })}
                  className="px-4 py-1.5 rounded-full bg-[#FCE8EF] text-xs font-bold text-[#4B2925] h-fit cursor-pointer"
                >
                  {['Pending', 'Quoted', 'Approved', 'Preparing', 'Ready', 'Delivered', 'Rejected'].map((s) => <option key={s}>{s}</option>)}
                </select>
              </div>
              <p className="text-sm text-[#6E443E]">
                <strong>Flavour:</strong> {r.flavour} ({r.egg_type}) {r.personalized_message ? `· Message: "${r.personalized_message}"` : ''}
              </p>
              {r.special_instructions && <p className="text-xs text-[#7D5650] bg-[#FFF8F0] p-3 rounded-xl">{r.special_instructions}</p>}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const fd = new FormData(e.target);
                  update(r.id, {
                    quoted_price: fd.get('quoted_price'),
                    admin_notes: fd.get('admin_notes'),
                    status: 'Quoted',
                  });
                }}
                className="flex flex-wrap gap-2 pt-2"
              >
                <input name="quoted_price" defaultValue={r.quoted_price || ''} type="number" placeholder="Quote Price (₹)" className="w-40 px-3.5 py-2 rounded-xl bg-[#FFF8F0] border border-[#F8D7E5] text-xs" />
                <input name="admin_notes" defaultValue={r.admin_notes || ''} placeholder="Note to customer..." className="flex-1 min-w-[200px] px-3.5 py-2 rounded-xl bg-[#FFF8F0] border border-[#F8D7E5] text-xs" />
                <button type="submit" className="btn-primary px-5 py-2 text-xs font-bold cursor-pointer">Send Quote</button>
              </form>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ============ REPORTS & CSV EXPORT ============
export function AdminReportsPage() {
  const [period, setPeriod] = useState('monthly');
  const [report, setReport] = useState(null);

  useEffect(() => {
    api(`/admin/reports?period=${period}`).then(setReport).catch(() => {});
  }, [period]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-3xl font-bold text-[#4B2925]">Sales Analytics & Reports</h1>
        <div className="flex flex-wrap gap-2">
          {['orders', 'products', 'customers'].map((t) => (
            <a
              key={t}
              href={`/api/admin/reports/export/csv?type=${t}`}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white border border-[#F8D7E5] text-xs font-bold text-[#4B2925] hover:bg-[#FCE8EF]"
            >
              <Download className="w-3.5 h-3.5" /> Export {t} CSV
            </a>
          ))}
        </div>
      </div>

      <div className="flex gap-2">
        {['daily', 'weekly', 'monthly', 'annual'].map((p) => (
          <button
            key={p}
            onClick={() => setPeriod(p)}
            className={`px-4 py-2 rounded-full text-xs font-bold capitalize cursor-pointer ${
              period === p ? 'bg-[#4B2925] text-white' : 'bg-white border border-[#F8D7E5] text-[#4B2925]'
            }`}
          >
            {p}
          </button>
        ))}
      </div>

      {report && (
        <>
          <div className="bg-white rounded-3xl border border-[#FCE8EF] p-6 shadow-sm">
            <h2 className="font-display text-xl font-bold text-[#4B2925] mb-4 capitalize">{period} Revenue</h2>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={report.salesSeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#FCE8EF" />
                  <XAxis dataKey="label" tick={{ fill: '#6E443E', fontSize: 12 }} />
                  <YAxis tick={{ fill: '#6E443E', fontSize: 12 }} />
                  <Tooltip formatter={(val) => formatINR(val)} contentStyle={{ borderRadius: 14, border: '1px solid #F8D7E5' }} />
                  <Bar dataKey="revenue" fill="#4B2925" radius={[10, 10, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-4">
            <div className="bg-white rounded-3xl border border-[#FCE8EF] p-6">
              <p className="text-xs font-bold uppercase text-[#8B5E58]">Registered Customers</p>
              <p className="font-display text-3xl font-bold text-[#4B2925] mt-1">{report.customerStats.total}</p>
            </div>
            <div className="bg-white rounded-3xl border border-[#FCE8EF] p-6">
              <p className="text-xs font-bold uppercase text-[#8B5E58]">Repeat Buyers</p>
              <p className="font-display text-3xl font-bold text-[#4B2925] mt-1">{report.customerStats.repeatBuyers}</p>
            </div>
            <div className="bg-white rounded-3xl border border-[#FCE8EF] p-6">
              <p className="text-xs font-bold uppercase text-[#8B5E58]">Newsletter Subscribers</p>
              <p className="font-display text-3xl font-bold text-[#4B2925] mt-1">{report.customerStats.newsletterSubscribers}</p>
            </div>
          </div>

          <div className="bg-white rounded-3xl border border-[#FCE8EF] p-6 overflow-x-auto">
            <h2 className="font-display text-xl font-bold text-[#4B2925] mb-4">Product Performance</h2>
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wider text-[#8B5E58] border-b border-[#FCE8EF]">
                  <th className="py-2.5 pr-3">Product</th>
                  <th className="py-2.5 pr-3">Units Sold</th>
                  <th className="py-2.5">Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#FCE8EF]">
                {report.productPerformance.map((p) => (
                  <tr key={p.product_name}>
                    <td className="py-3 pr-3 font-semibold text-[#4B2925]">{p.product_name}</td>
                    <td className="py-3 pr-3">{p.units_sold}</td>
                    <td className="py-3 font-bold">{formatINR(p.revenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
