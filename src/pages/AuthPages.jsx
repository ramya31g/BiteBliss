import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Phone, ShieldCheck, User, MapPin, Package, LogOut, Trash2, Heart } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { ProductCard } from '../components/ProductCard';
import { useStore } from '../context/StoreContext';
import { api, formatINR } from '../lib/api';

// ============ CUSTOMER OTP LOGIN ============
export function CustomerLoginPage() {
  const { onCustomerLogin, showToast, customer } = useStore();
  const navigate = useNavigate();

  const [step, setStep] = useState('mobile'); // mobile | otp
  const [mobile, setMobile] = useState('');
  const [name, setName] = useState('');
  const [otp, setOtp] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const [devNotice, setDevNotice] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (customer) navigate('/profile');
  }, [customer, navigate]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const sendOtp = async (e) => {
    e?.preventDefault();
    setLoading(true);
    try {
      const res = await api('/auth/otp/send', { method: 'POST', body: { mobile } });
      setStep('otp');
      setCooldown(res.cooldown || 30);
      setDevNotice(res.devNotice || '');
      showToast('OTP sent! Please check your SMS messages.');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const verifyOtp = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api('/auth/otp/verify', { method: 'POST', body: { mobile, otp, name } });
      await onCustomerLogin(res.customer);
      showToast(res.isNewUser ? 'Welcome to BiteBliss!' : 'Welcome back!');
      navigate('/profile');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-white rounded-[2.25rem] border border-[#FCE8EF] shadow-xl p-8 sm:p-10 space-y-6">
        <div className="text-center space-y-3">
          <div className="flex justify-center">
            <BrandLogo size="lg" to="/" />
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#4B2925]">
            {step === 'mobile' ? 'Sign In with Mobile' : 'Verify Your OTP'}
          </h1>
          <p className="text-sm text-[#7D5650]">
            {step === 'mobile'
              ? 'Fast, password-free login for seamless cake ordering & tracking.'
              : `Enter the 6-digit code sent to +91 ${mobile}`}
          </p>
        </div>

        {step === 'mobile' ? (
          <form onSubmit={sendOtp} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-[#4B2925] mb-1.5">Your Name (for new accounts)</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Ananya Sharma"
                className="w-full px-4 py-3 rounded-2xl bg-[#FFF8F0] border border-[#F8D7E5] text-sm focus:outline-none focus:ring-2 focus:ring-[#E9A9BE]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#4B2925] mb-1.5">Mobile Number *</label>
              <div className="relative flex items-center">
                <span className="absolute left-4 text-sm font-semibold text-[#8B5E58]">+91</span>
                <input
                  required
                  type="tel"
                  maxLength={10}
                  pattern="[6-9][0-9]{9}"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  placeholder="9876543210"
                  className="w-full pl-14 pr-4 py-3 rounded-2xl bg-[#FFF8F0] border border-[#F8D7E5] text-sm font-medium tracking-wider focus:outline-none focus:ring-2 focus:ring-[#E9A9BE]"
                />
              </div>
            </div>
            <button type="submit" disabled={loading} className="w-full btn-primary py-3.5 text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60">
              <Phone className="w-4 h-4" /> {loading ? 'Sending OTP...' : 'Send OTP'}
            </button>
          </form>
        ) : (
          <form onSubmit={verifyOtp} className="space-y-4">
            {devNotice && (
              <div className="p-3 rounded-2xl bg-[#FCE8EF] text-xs text-[#4B2925] border border-[#E9A9BE]/60">
                <strong>Development Mode:</strong> {devNotice}
              </div>
            )}
            <div>
              <label className="block text-xs font-bold text-[#4B2925] mb-1.5">6-Digit OTP</label>
              <input
                required
                type="text"
                maxLength={6}
                pattern="[0-9]{6}"
                autoFocus
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="• • • • • •"
                className="w-full px-4 py-3.5 rounded-2xl bg-[#FFF8F0] border border-[#F8D7E5] text-center text-2xl font-bold tracking-[0.5em] focus:outline-none focus:ring-2 focus:ring-[#E9A9BE]"
              />
            </div>
            <button type="submit" disabled={loading} className="w-full btn-primary py-3.5 text-sm font-bold cursor-pointer disabled:opacity-60">
              {loading ? 'Verifying...' : 'Verify & Login'}
            </button>
            <div className="flex items-center justify-between text-xs pt-1">
              <button type="button" onClick={() => setStep('mobile')} className="text-[#8B5E58] hover:text-[#4B2925] cursor-pointer">
                Change Number
              </button>
              <button
                type="button"
                disabled={cooldown > 0 || loading}
                onClick={sendOtp}
                className="font-bold text-[#C96F8E] disabled:opacity-50 cursor-pointer"
              >
                {cooldown > 0 ? `Resend OTP in ${cooldown}s` : 'Resend OTP'}
              </button>
            </div>
          </form>
        )}

        <div className="pt-4 border-t border-[#FCE8EF] flex items-center justify-center gap-2 text-[11px] text-[#8B5E58]">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span>Secured with expiring one-time passcodes</span>
        </div>
      </div>
    </div>
  );
}

// ============ CUSTOMER PROFILE ============
export function ProfilePage() {
  const { customer, setCustomer, addresses, setAddresses, logoutCustomer, showToast, authChecked } = useStore();
  const navigate = useNavigate();
  const [tab, setTab] = useState('orders');
  const [orders, setOrders] = useState([]);
  const [customReqs, setCustomReqs] = useState([]);
  const [profileForm, setProfileForm] = useState({ name: '', email: '' });
  const [addrForm, setAddrForm] = useState({ label: 'Home', full_name: '', mobile: '', address_line: '', landmark: '', city: '', pincode: '' });

  useEffect(() => {
    if (authChecked && !customer) {
      navigate('/login');
    }
    if (customer) {
      setProfileForm({ name: customer.name || '', email: customer.email || '' });
      setAddrForm((a) => ({ ...a, full_name: customer.name || '', mobile: customer.mobile || '' }));
      api('/orders/my').then((r) => setOrders(r.orders || [])).catch(() => {});
      api('/custom-cakes/my').then((r) => setCustomReqs(r.requests || [])).catch(() => {});
    }
  }, [customer, authChecked, navigate]);

  if (!customer) return null;

  const saveProfile = async (e) => {
    e.preventDefault();
    try {
      const res = await api('/auth/profile', { method: 'PUT', body: profileForm });
      setCustomer(res.customer);
      showToast('Profile updated!');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const addAddress = async (e) => {
    e.preventDefault();
    try {
      const res = await api('/auth/addresses', { method: 'POST', body: addrForm });
      setAddresses(res.addresses || []);
      setAddrForm({ label: 'Home', full_name: customer.name || '', mobile: customer.mobile || '', address_line: '', landmark: '', city: '', pincode: '' });
      showToast('Address saved!');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const deleteAddress = async (id) => {
    const res = await api(`/auth/addresses/${id}`, { method: 'DELETE' });
    setAddresses(res.addresses || []);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="bg-white rounded-[2rem] border border-[#FCE8EF] p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-[#4B2925] text-white flex items-center justify-center font-display text-2xl font-bold">
            {(customer.name || customer.mobile).charAt(0).toUpperCase()}
          </div>
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#4B2925]">{customer.name || 'Sweet Customer'}</h1>
            <p className="text-sm text-[#8B5E58]">+91 {customer.mobile} {customer.email ? `· ${customer.email}` : ''}</p>
          </div>
        </div>
        <button onClick={() => { logoutCustomer(); navigate('/'); }} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-rose-50 text-rose-700 text-sm font-semibold hover:bg-rose-100 cursor-pointer">
          <LogOut className="w-4 h-4" /> Logout
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          ['orders', 'Order History', Package],
          ['profile', 'Edit Profile', User],
          ['addresses', 'Saved Addresses', MapPin],
        ].map(([id, label, Icon]) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold cursor-pointer ${
              tab === id ? 'bg-[#4B2925] text-white' : 'bg-white border border-[#F8D7E5] text-[#4B2925] hover:bg-[#FCE8EF]'
            }`}
          >
            <Icon className="w-4 h-4" /> {label}
          </button>
        ))}
      </div>

      {tab === 'orders' && (
        <div className="space-y-4">
          {orders.length === 0 ? (
            <div className="bg-white rounded-3xl border border-[#FCE8EF] p-12 text-center space-y-3">
              <p className="font-display text-xl font-bold text-[#4B2925]">No orders yet</p>
              <Link to="/shop" className="btn-primary inline-block px-7 py-2.5 text-sm font-semibold">Order Your First Cake</Link>
            </div>
          ) : (
            orders.map((o) => (
              <div key={o.id} className="bg-white rounded-3xl border border-[#FCE8EF] p-6 shadow-sm space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#FCE8EF]">
                  <div>
                    <span className="font-bold text-[#4B2925]">{o.order_number}</span>
                    <span className="text-xs text-[#8B5E58] ml-3">{o.delivery_date} · {o.delivery_time}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="px-3 py-1 rounded-full bg-[#FCE8EF] text-[#4B2925] text-xs font-bold">{o.order_status}</span>
                    <Link to={`/track-order?order=${o.order_number}`} className="text-xs font-bold text-[#C96F8E] hover:underline">Track →</Link>
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
                  <span className="text-[#6E443E]">{o.items?.map((i) => `${i.product_name} (x${i.quantity})`).join(', ')}</span>
                  <span className="font-bold text-[#4B2925]">{formatINR(o.total_amount)}</span>
                </div>
              </div>
            ))
          )}

          {customReqs.length > 0 && (
            <div className="pt-6 space-y-3">
              <h3 className="font-display text-xl font-bold text-[#4B2925]">My Custom Cake Requests</h3>
              {customReqs.map((r) => (
                <div key={r.id} className="bg-white rounded-2xl border border-[#FCE8EF] p-5 flex flex-wrap justify-between gap-3 text-sm">
                  <div>
                    <p className="font-bold text-[#4B2925]">{r.request_number} — {r.theme || r.flavour} ({r.cake_size})</p>
                    <p className="text-xs text-[#8B5E58]">Delivery: {r.delivery_date} {r.admin_notes ? `· Note: ${r.admin_notes}` : ''}</p>
                  </div>
                  <div className="text-right">
                    <span className="px-3 py-1 rounded-full bg-[#FCE8EF] text-xs font-bold">{r.status}</span>
                    {r.quoted_price && <p className="font-bold text-[#4B2925] mt-1">{formatINR(r.quoted_price)}</p>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'profile' && (
        <form onSubmit={saveProfile} className="bg-white rounded-3xl border border-[#FCE8EF] p-8 max-w-lg space-y-4">
          <div>
            <label className="block text-xs font-bold text-[#4B2925] mb-1">Full Name</label>
            <input value={profileForm.name} onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })} className="w-full px-4 py-3 rounded-2xl bg-[#FFF8F0] border border-[#F8D7E5] text-sm" />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#4B2925] mb-1">Email Address</label>
            <input type="email" value={profileForm.email} onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })} className="w-full px-4 py-3 rounded-2xl bg-[#FFF8F0] border border-[#F8D7E5] text-sm" />
          </div>
          <button type="submit" className="btn-primary px-7 py-3 text-sm font-bold cursor-pointer">Save Changes</button>
        </form>
      )}

      {tab === 'addresses' && (
        <div className="grid md:grid-cols-2 gap-6">
          <div className="space-y-3">
            {addresses.map((a) => (
              <div key={a.id} className="bg-white rounded-2xl border border-[#FCE8EF] p-5 flex justify-between gap-3">
                <div>
                  <span className="text-[11px] font-bold uppercase text-[#C96F8E]">{a.label}</span>
                  <p className="font-bold text-[#4B2925]">{a.full_name} · {a.mobile}</p>
                  <p className="text-xs text-[#7D5650]">{a.address_line} {a.landmark}, {a.city} - {a.pincode}</p>
                </div>
                <button onClick={() => deleteAddress(a.id)} className="text-rose-500 hover:text-rose-700 cursor-pointer self-start">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
          <form onSubmit={addAddress} className="bg-white rounded-3xl border border-[#FCE8EF] p-6 space-y-3">
            <h3 className="font-display font-bold text-lg text-[#4B2925]">Add New Address</h3>
            <div className="grid grid-cols-2 gap-3">
              <input placeholder="Label (Home/Work)" value={addrForm.label} onChange={(e) => setAddrForm({ ...addrForm, label: e.target.value })} className="px-3.5 py-2.5 rounded-xl bg-[#FFF8F0] border border-[#F8D7E5] text-sm" />
              <input required placeholder="Full Name" value={addrForm.full_name} onChange={(e) => setAddrForm({ ...addrForm, full_name: e.target.value })} className="px-3.5 py-2.5 rounded-xl bg-[#FFF8F0] border border-[#F8D7E5] text-sm" />
              <input required placeholder="Mobile" value={addrForm.mobile} onChange={(e) => setAddrForm({ ...addrForm, mobile: e.target.value })} className="col-span-2 px-3.5 py-2.5 rounded-xl bg-[#FFF8F0] border border-[#F8D7E5] text-sm" />
              <input required placeholder="Full Address" value={addrForm.address_line} onChange={(e) => setAddrForm({ ...addrForm, address_line: e.target.value })} className="col-span-2 px-3.5 py-2.5 rounded-xl bg-[#FFF8F0] border border-[#F8D7E5] text-sm" />
              <input required placeholder="City" value={addrForm.city} onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })} className="px-3.5 py-2.5 rounded-xl bg-[#FFF8F0] border border-[#F8D7E5] text-sm" />
              <input required placeholder="Pincode" maxLength={6} value={addrForm.pincode} onChange={(e) => setAddrForm({ ...addrForm, pincode: e.target.value })} className="px-3.5 py-2.5 rounded-xl bg-[#FFF8F0] border border-[#F8D7E5] text-sm" />
            </div>
            <button type="submit" className="btn-primary px-6 py-2.5 text-sm font-bold cursor-pointer">Save Address</button>
          </form>
        </div>
      )}
    </div>
  );
}

// ============ WISHLIST PAGE ============
export function WishlistPage() {
  const { wishlist } = useStore();
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-8 flex items-center gap-3">
        <div className="w-12 h-12 rounded-2xl bg-[#FCE8EF] text-[#C96F8E] flex items-center justify-center">
          <Heart className="w-6 h-6 fill-[#E9A9BE]" />
        </div>
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#4B2925]">My Sweet Wishlist</h1>
          <p className="text-sm text-[#7D5650]">{wishlist.length} saved favourite{wishlist.length === 1 ? '' : 's'}</p>
        </div>
      </div>

      {wishlist.length === 0 ? (
        <div className="bg-white rounded-3xl border border-[#FCE8EF] p-14 text-center space-y-4">
          <p className="font-display text-2xl font-bold text-[#4B2925]">No saved cakes yet</p>
          <p className="text-sm text-[#8B5E58]">Tap the heart on any cake or dessert to save it for later.</p>
          <Link to="/shop" className="btn-primary inline-block px-7 py-3 text-sm font-semibold">Explore Menu</Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {wishlist.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
