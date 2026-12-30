import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { IndianRupee, ShoppingBag, Users, Cake, Clock, CheckCircle2, XCircle, Sparkles } from 'lucide-react';
import { api, formatINR } from '../../lib/api';

const PIE_COLORS = ['#4B2925', '#E9A9BE', '#C96F8E', '#F8D7E5', '#10B981', '#F59E0B', '#EF4444'];

export function AdminOverview() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api('/admin/dashboard')
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) {
    return (
      <div className="space-y-6">
        <div className="h-10 w-64 bg-[#FCE8EF] rounded-xl animate-pulse" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(8)].map((_, i) => <div key={i} className="h-28 bg-white rounded-3xl animate-pulse" />)}
        </div>
      </div>
    );
  }

  const { kpi, recentOrders, monthlyRevenue, orderStatusBreakdown, bestsellingCakes } = data;

  const cards = [
    { label: 'Total Revenue', val: formatINR(kpi.totalRevenue), icon: IndianRupee, color: 'bg-[#4B2925] text-white' },
    { label: 'Total Orders', val: kpi.totalOrders, icon: ShoppingBag, color: 'bg-[#FCE8EF] text-[#4B2925]' },
    { label: 'Total Customers', val: kpi.totalCustomers, icon: Users, color: 'bg-[#FCE8EF] text-[#4B2925]' },
    { label: 'Total Products', val: kpi.totalProducts, icon: Cake, color: 'bg-[#FCE8EF] text-[#4B2925]' },
    { label: 'Pending Orders', val: kpi.pendingOrders, icon: Clock, color: 'bg-amber-50 text-amber-800' },
    { label: 'Completed Orders', val: kpi.completedOrders, icon: CheckCircle2, color: 'bg-emerald-50 text-emerald-700' },
    { label: 'Cancelled Orders', val: kpi.cancelledOrders, icon: XCircle, color: 'bg-rose-50 text-rose-700' },
    { label: 'Custom Requests', val: kpi.customRequestsPending, icon: Sparkles, color: 'bg-[#F8D7E5] text-[#4B2925]' },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#4B2925]">Dashboard Overview</h1>
          <p className="text-sm text-[#8B5E58]">Real-time snapshot of BiteBliss orders, revenue & sweet bestsellers.</p>
        </div>
        <Link to="/admin/products" className="btn-primary px-6 py-2.5 text-sm font-bold">+ Add New Cake</Link>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map(({ label, val, icon: Icon, color }) => (
          <div key={label} className="bg-white rounded-3xl border border-[#FCE8EF] p-5 shadow-sm flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-[#8B5E58]">{label}</p>
              <p className="font-display text-2xl font-bold text-[#4B2925] mt-1">{val}</p>
            </div>
            <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${color}`}>
              <Icon className="w-5 h-5" />
            </div>
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white rounded-3xl border border-[#FCE8EF] p-6 shadow-sm">
          <h2 className="font-display text-xl font-bold text-[#4B2925] mb-4">Monthly Revenue Trend</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyRevenue}>
                <defs>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#E9A9BE" stopOpacity={0.7} />
                    <stop offset="95%" stopColor="#E9A9BE" stopOpacity={0.05} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#FCE8EF" />
                <XAxis dataKey="month" tick={{ fill: '#6E443E', fontSize: 12 }} />
                <YAxis tick={{ fill: '#6E443E', fontSize: 12 }} />
                <Tooltip formatter={(val) => formatINR(val)} contentStyle={{ borderRadius: 16, border: '1px solid #F8D7E5' }} />
                <Area type="monotone" dataKey="revenue" stroke="#4B2925" strokeWidth={2.5} fill="url(#revGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 bg-white rounded-3xl border border-[#FCE8EF] p-6 shadow-sm">
          <h2 className="font-display text-xl font-bold text-[#4B2925] mb-4">Order Status Mix</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={orderStatusBreakdown} dataKey="count" nameKey="status" cx="50%" cy="50%" innerRadius={55} outerRadius={90} paddingAngle={3}>
                  {orderStatusBreakdown.map((_, idx) => (
                    <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: 16, border: '1px solid #F8D7E5' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bestsellers Bar Chart + Recent Orders */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white rounded-3xl border border-[#FCE8EF] p-6 shadow-sm">
          <h2 className="font-display text-xl font-bold text-[#4B2925] mb-4">Bestselling Cakes & Desserts</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={bestsellingCakes} layout="vertical" margin={{ left: 10, right: 16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#FCE8EF" />
                <XAxis type="number" tick={{ fill: '#6E443E', fontSize: 11 }} />
                <YAxis type="category" dataKey="product_name" width={130} tick={{ fill: '#4B2925', fontSize: 11 }} />
                <Tooltip contentStyle={{ borderRadius: 14, border: '1px solid #F8D7E5' }} />
                <Bar dataKey="units_sold" fill="#E9A9BE" radius={[0, 10, 10, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-7 bg-white rounded-3xl border border-[#FCE8EF] p-6 shadow-sm overflow-x-auto">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-xl font-bold text-[#4B2925]">Recent Orders</h2>
            <Link to="/admin/orders" className="text-xs font-bold text-[#C96F8E] hover:underline">Manage All →</Link>
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wider text-[#8B5E58] border-b border-[#FCE8EF]">
                <th className="py-2.5 pr-3">Order ID</th>
                <th className="py-2.5 pr-3">Customer</th>
                <th className="py-2.5 pr-3">Total</th>
                <th className="py-2.5 pr-3">Payment</th>
                <th className="py-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#FCE8EF]">
              {recentOrders.map((o) => (
                <tr key={o.id} className="hover:bg-[#FFF8F0]">
                  <td className="py-3 pr-3 font-bold text-[#4B2925] whitespace-nowrap">{o.order_number}</td>
                  <td className="py-3 pr-3">{o.customer_name}</td>
                  <td className="py-3 pr-3 font-semibold">{formatINR(o.total_amount)}</td>
                  <td className="py-3 pr-3 text-xs">{o.payment_method}</td>
                  <td className="py-3">
                    <span className="px-2.5 py-1 rounded-full bg-[#FCE8EF] text-[#4B2925] text-xs font-bold">{o.order_status}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
