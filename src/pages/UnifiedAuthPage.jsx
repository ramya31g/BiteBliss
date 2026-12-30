import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import {
  User,
  LayoutDashboard,
  Mail,
  Lock,
  Phone,
  Eye,
  EyeOff,
  CheckCircle2,
  Circle,
  ArrowLeft,
  ShieldCheck,
  Sparkles,
  KeyRound,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { useStore } from '../context/StoreContext';
import { api } from '../lib/api';

const PASSWORD_RULES = [
  { id: 'len', label: '8+ characters', test: (p) => p.length >= 8 },
  { id: 'upper', label: 'Uppercase letter', test: (p) => /[A-Z]/.test(p) },
  { id: 'lower', label: 'Lowercase letter', test: (p) => /[a-z]/.test(p) },
  { id: 'num', label: 'Number (0-9)', test: (p) => /\d/.test(p) },
  { id: 'spec', label: 'Special symbol (!@#...)', test: (p) => /[^A-Za-z0-9]/.test(p) },
];

export function UnifiedAuthPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { onCustomerLogin, showToast, customer } = useStore();

  const initialRole = searchParams.get('role') === 'admin' ? 'admin' : 'customer';
  const initialMode = searchParams.get('mode') === 'register' ? 'register' : 'login';

  const [role, setRole] = useState(initialRole); // 'customer' | 'admin'
  const [customerMode, setCustomerMode] = useState(initialMode); // 'login' | 'register' | 'forgot'
  const [adminForgot, setAdminForgot] = useState(false);

  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [devNotice, setDevNotice] = useState('');
  const [loading, setLoading] = useState(false);

  const [showPwd, setShowPwd] = useState(false);
  const [showRegPwd, setShowRegPwd] = useState(false);
  const [showConfirmPwd, setShowConfirmPwd] = useState(false);
  const [showAdminPwd, setShowAdminPwd] = useState(false);

  // Customer Login State
  const [custLogin, setCustLogin] = useState({ email: '', password: '', rememberMe: true });

  // Customer Registration State
  const [custReg, setCustReg] = useState({
    name: '',
    email: '',
    mobile: '',
    password: '',
    confirmPassword: '',
  });

  // Customer Forgot Password State
  const [custResetStep, setCustResetStep] = useState('request'); // 'request' | 'confirm'
  const [custReset, setCustReset] = useState({ email: '', code: '', newPassword: '', confirmPassword: '' });

  // Admin Login State
  const [adminLogin, setAdminLogin] = useState({ identifier: '', password: '' });

  // Admin Forgot Password State
  const [adminResetStep, setAdminResetStep] = useState('request');
  const [adminReset, setAdminReset] = useState({ identifier: '', code: '', newPassword: '' });

  // Sync URL query params nicely when switching tabs
  const switchRole = (nextRole) => {
    setRole(nextRole);
    setError('');
    setSuccessMsg('');
    setDevNotice('');
    setAdminForgot(false);
    const params = new URLSearchParams();
    if (nextRole === 'admin') {
      params.set('role', 'admin');
    } else if (customerMode === 'register') {
      params.set('mode', 'register');
    }
    setSearchParams(params, { replace: true });
  };

  const switchCustomerMode = (nextMode) => {
    setCustomerMode(nextMode);
    setError('');
    setSuccessMsg('');
    setDevNotice('');
    if (nextMode === 'forgot') setCustResetStep('request');
    const params = new URLSearchParams();
    if (nextMode === 'register') params.set('mode', 'register');
    setSearchParams(params, { replace: true });
  };

  useEffect(() => {
    const r = searchParams.get('role') === 'admin' ? 'admin' : 'customer';
    setRole(r);
  }, [searchParams]);

  useEffect(() => {
    if (customer && role === 'customer') {
      navigate('/');
    }
  }, [customer, role, navigate]);

  // ============ HANDLERS ============
  const handleCustomerLogin = async (e) => {
    e.preventDefault();
    setError('');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(custLogin.email.trim())) {
      return setError('Please enter a valid email address.');
    }
    if (!custLogin.password) {
      return setError('Please enter your password.');
    }
    setLoading(true);
    try {
      const res = await api('/auth/login', {
        method: 'POST',
        body: {
          email: custLogin.email.trim(),
          password: custLogin.password,
          remember_me: custLogin.rememberMe,
        },
      });
      await onCustomerLogin(res.customer);
      showToast(`Welcome back, ${res.customer.name || 'Sweet Lover'}!`);
      navigate('/');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCustomerRegister = async (e) => {
    e.preventDefault();
    setError('');

    const { name, email, mobile, password, confirmPassword } = custReg;
    if (!name.trim() || name.trim().length < 2) {
      return setError('Please enter your full name.');
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return setError('Please enter a valid email address.');
    }
    const digits = mobile.replace(/\D/g, '').slice(-10);
    if (!/^[6-9]\d{9}$/.test(digits)) {
      return setError('Please enter a valid 10-digit mobile number.');
    }
    const failedRule = PASSWORD_RULES.find((r) => !r.test(password));
    if (failedRule) {
      return setError(`Password requirement missing: ${failedRule.label}.`);
    }
    if (password !== confirmPassword) {
      return setError('Password and Confirm Password do not match.');
    }

    setLoading(true);
    try {
      const res = await api('/auth/register', {
        method: 'POST',
        body: {
          name: name.trim(),
          email: email.trim(),
          mobile: digits,
          password,
          confirm_password: confirmPassword,
        },
      });
      await onCustomerLogin(res.customer);
      showToast('Account created! Welcome to BiteBliss!');
      navigate('/');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCustForgotRequest = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setLoading(true);
    try {
      const res = await api('/auth/forgot-password', {
        method: 'POST',
        body: { email: custReset.email.trim() },
      });
      setSuccessMsg(res.message);
      setDevNotice(res.devNotice || '');
      setCustResetStep('confirm');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCustForgotConfirm = async (e) => {
    e.preventDefault();
    setError('');
    if (custReset.newPassword !== custReset.confirmPassword) {
      return setError('Passwords do not match.');
    }
    setLoading(true);
    try {
      const res = await api('/auth/reset-password', {
        method: 'POST',
        body: {
          email: custReset.email.trim(),
          code: custReset.code.trim(),
          new_password: custReset.newPassword,
          confirm_password: custReset.confirmPassword,
        },
      });
      showToast(res.message);
      setCustLogin((f) => ({ ...f, email: custReset.email }));
      switchCustomerMode('login');
      setSuccessMsg('Password reset! Please sign in with your new password.');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleAdminLogin = async (e) => {
    e.preventDefault();
    setError('');
    if (!adminLogin.identifier.trim() || !adminLogin.password) {
      return setError('Please enter both admin email/username and password.');
    }
    setLoading(true);
    try {
      await api('/admin/auth/login', {
        method: 'POST',
        body: {
          identifier: adminLogin.identifier.trim(),
          password: adminLogin.password,
        },
      });
      showToast('Signed in to BiteBliss Admin Console.');
      navigate('/admin');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleAdminForgotRequest = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setLoading(true);
    try {
      const res = await api('/admin/auth/forgot-password', {
        method: 'POST',
        body: { identifier: adminReset.identifier.trim() },
      });
      setSuccessMsg(res.message);
      setDevNotice(res.devNotice || '');
      setAdminResetStep('confirm');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleAdminForgotConfirm = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api('/admin/auth/reset-password', {
        method: 'POST',
        body: {
          identifier: adminReset.identifier.trim(),
          code: adminReset.code.trim(),
          new_password: adminReset.newPassword,
        },
      });
      showToast(res.message);
      setAdminForgot(false);
      setAdminResetStep('request');
      setSuccessMsg('Admin password updated! Please sign in.');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const pwdScore = PASSWORD_RULES.filter((r) => r.test(custReg.password)).length;

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#FCE8EF] via-[#FFF8F0] to-[#F8D7E5]/80 py-10 px-4 flex flex-col items-center justify-center relative overflow-hidden">
      {/* Subtle decorative glow */}
      <div className="absolute -top-24 -left-24 w-72 h-72 rounded-full bg-[#F8D7E5]/60 blur-3xl pointer-events-none" />
      <div className="absolute -bottom-24 -right-24 w-80 h-80 rounded-full bg-[#E9A9BE]/35 blur-3xl pointer-events-none" />

      <div className="w-full max-w-xl relative z-10 space-y-6">
        <div className="bg-white/95 backdrop-blur-md rounded-[2.5rem] border border-[#F8D7E5] shadow-[0_24px_60px_-20px_rgba(75,41,37,0.18)] p-6 sm:p-10 space-y-6 animate-fade-up">
          {/* Official Logo + Heading */}
          <div className="text-center space-y-2.5">
            <div className="flex justify-center">
              <BrandLogo size="xl" to="/" />
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#4B2925] tracking-tight pt-1">
              Welcome to BiteBliss!
            </h1>
            <p className="text-sm sm:text-base text-[#8B5E58]">
              Your sweetest moments start here.
            </p>
          </div>

          {/* ROLE SELECTION CARDS (Same Page — No Navigation) */}
          <div className="grid grid-cols-2 gap-3 sm:gap-4" role="tablist" aria-label="Select Account Role">
            <button
              type="button"
              role="tab"
              aria-selected={role === 'customer'}
              onClick={() => switchRole('customer')}
              className={`relative p-4 rounded-2xl border-2 text-left transition-all duration-200 cursor-pointer flex items-start gap-3 ${
                role === 'customer'
                  ? 'border-[#C96F8E] bg-gradient-to-br from-[#FCE8EF] to-white shadow-md scale-[1.01]'
                  : 'border-[#F8D7E5] bg-[#FFF8F0]/60 hover:bg-[#FCE8EF]/40'
              }`}
            >
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                  role === 'customer' ? 'bg-[#C96F8E] text-white shadow-sm' : 'bg-[#FCE8EF] text-[#4B2925]'
                }`}
              >
                <User className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="font-display font-bold text-sm sm:text-base text-[#4B2925] leading-tight">
                  Customer Login
                </p>
                <p className="text-[11px] sm:text-xs text-[#7D5650] mt-0.5 leading-snug">
                  Shop cakes and desserts
                </p>
              </div>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={role === 'admin'}
              onClick={() => switchRole('admin')}
              className={`relative p-4 rounded-2xl border-2 text-left transition-all duration-200 cursor-pointer flex items-start gap-3 ${
                role === 'admin'
                  ? 'border-[#4B2925] bg-gradient-to-br from-[#4B2925] to-[#6A3B35] text-white shadow-md scale-[1.01]'
                  : 'border-[#F8D7E5] bg-[#FFF8F0]/60 hover:bg-[#FCE8EF]/40'
              }`}
            >
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                  role === 'admin' ? 'bg-[#E9A9BE] text-[#4B2925] shadow-sm' : 'bg-[#FCE8EF] text-[#4B2925]'
                }`}
              >
                <LayoutDashboard className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className={`font-display font-bold text-sm sm:text-base leading-tight ${role === 'admin' ? 'text-white' : 'text-[#4B2925]'}`}>
                  Admin Login
                </p>
                <p className={`text-[11px] sm:text-xs mt-0.5 leading-snug ${role === 'admin' ? 'text-[#FCE8EF]/85' : 'text-[#7D5650]'}`}>
                  Manage your bakery store
                </p>
              </div>
            </button>
          </div>

          {/* Alerts */}
          {error && (
            <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold text-center">
              {error}
            </div>
          )}
          {successMsg && (
            <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold text-center">
              {successMsg}
            </div>
          )}
          {devNotice && (
            <div className="p-3 rounded-2xl bg-[#FCE8EF] border border-[#E9A9BE]/60 text-[11px] text-[#4B2925] text-center">
              <strong>Dev Mode:</strong> {devNotice}
            </div>
          )}

          {/* ==================== CUSTOMER PANEL ==================== */}
          {role === 'customer' && (
            <div className="space-y-5">
              {/* Sub-mode Pill Switcher */}
              {customerMode !== 'forgot' && (
                <div className="grid grid-cols-2 p-1 rounded-full bg-[#FCE8EF]">
                  <button
                    type="button"
                    onClick={() => switchCustomerMode('login')}
                    className={`py-2.5 rounded-full text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                      customerMode === 'login' ? 'bg-white text-[#4B2925] shadow-sm' : 'text-[#7D5650] hover:text-[#4B2925]'
                    }`}
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => switchCustomerMode('register')}
                    className={`py-2.5 rounded-full text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                      customerMode === 'register' ? 'bg-white text-[#4B2925] shadow-sm' : 'text-[#7D5650] hover:text-[#4B2925]'
                    }`}
                  >
                    Create Account
                  </button>
                </div>
              )}

              {/* CUSTOMER LOGIN FORM */}
              {customerMode === 'login' && (
                <form onSubmit={handleCustomerLogin} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-[#4B2925] mb-1.5">Email Address</label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-[#8B5E58] absolute left-4 top-1/2 -translate-y-1/2" />
                      <input
                        required
                        type="email"
                        autoComplete="email"
                        value={custLogin.email}
                        onChange={(e) => setCustLogin({ ...custLogin, email: e.target.value })}
                        placeholder="you@example.com"
                        className="w-full pl-11 pr-4 py-3 rounded-2xl bg-[#FFF8F0] border border-[#F8D7E5] text-sm focus:outline-none focus:ring-2 focus:ring-[#E9A9BE]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#4B2925] mb-1.5">Password</label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-[#8B5E58] absolute left-4 top-1/2 -translate-y-1/2" />
                      <input
                        required
                        type={showPwd ? 'text' : 'password'}
                        autoComplete="current-password"
                        value={custLogin.password}
                        onChange={(e) => setCustLogin({ ...custLogin, password: e.target.value })}
                        placeholder="Enter your password"
                        className="w-full pl-11 pr-11 py-3 rounded-2xl bg-[#FFF8F0] border border-[#F8D7E5] text-sm focus:outline-none focus:ring-2 focus:ring-[#E9A9BE]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPwd((v) => !v)}
                        aria-label="Toggle password visibility"
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#8B5E58] hover:text-[#4B2925] cursor-pointer"
                      >
                        {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs pt-0.5">
                    <label className="flex items-center gap-2 cursor-pointer text-[#6E443E] font-medium">
                      <input
                        type="checkbox"
                        checked={custLogin.rememberMe}
                        onChange={(e) => setCustLogin({ ...custLogin, rememberMe: e.target.checked })}
                        className="rounded accent-[#C96F8E] w-4 h-4"
                      />
                      <span>Remember Me</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setCustReset((r) => ({ ...r, email: custLogin.email }));
                        switchCustomerMode('forgot');
                      }}
                      className="font-semibold text-[#C96F8E] hover:underline cursor-pointer"
                    >
                      Forgot Password?
                    </button>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full btn-primary py-3.5 text-sm font-bold cursor-pointer disabled:opacity-60"
                  >
                    {loading ? 'Signing In...' : 'Login'}
                  </button>

                  <p className="text-center text-xs text-[#7D5650] pt-1">
                    Don&apos;t have an account?{' '}
                    <button
                      type="button"
                      onClick={() => switchCustomerMode('register')}
                      className="font-bold text-[#C96F8E] hover:underline cursor-pointer"
                    >
                      Create Account.
                    </button>
                  </p>
                </form>
              )}

              {/* CUSTOMER REGISTRATION FORM */}
              {customerMode === 'register' && (
                <form onSubmit={handleCustomerRegister} className="space-y-3.5">
                  <div>
                    <label className="block text-xs font-bold text-[#4B2925] mb-1">Full Name *</label>
                    <div className="relative">
                      <User className="w-4 h-4 text-[#8B5E58] absolute left-4 top-1/2 -translate-y-1/2" />
                      <input
                        required
                        type="text"
                        autoComplete="name"
                        value={custReg.name}
                        onChange={(e) => setCustReg({ ...custReg, name: e.target.value })}
                        placeholder="Ananya Sharma"
                        className="w-full pl-11 pr-4 py-2.5 rounded-2xl bg-[#FFF8F0] border border-[#F8D7E5] text-sm focus:outline-none focus:ring-2 focus:ring-[#E9A9BE]"
                      />
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-bold text-[#4B2925] mb-1">Email Address *</label>
                      <div className="relative">
                        <Mail className="w-4 h-4 text-[#8B5E58] absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          required
                          type="email"
                          autoComplete="email"
                          value={custReg.email}
                          onChange={(e) => setCustReg({ ...custReg, email: e.target.value })}
                          placeholder="ananya@email.com"
                          className="w-full pl-10 pr-3 py-2.5 rounded-2xl bg-[#FFF8F0] border border-[#F8D7E5] text-sm focus:outline-none focus:ring-2 focus:ring-[#E9A9BE]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#4B2925] mb-1">Mobile Number *</label>
                      <div className="relative">
                        <Phone className="w-4 h-4 text-[#8B5E58] absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          required
                          type="tel"
                          maxLength={10}
                          autoComplete="tel"
                          value={custReg.mobile}
                          onChange={(e) => setCustReg({ ...custReg, mobile: e.target.value.replace(/\D/g, '').slice(0, 10) })}
                          placeholder="9876543210"
                          className="w-full pl-10 pr-3 py-2.5 rounded-2xl bg-[#FFF8F0] border border-[#F8D7E5] text-sm focus:outline-none focus:ring-2 focus:ring-[#E9A9BE]"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-bold text-[#4B2925] mb-1">Password *</label>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-[#8B5E58] absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          required
                          type={showRegPwd ? 'text' : 'password'}
                          autoComplete="new-password"
                          value={custReg.password}
                          onChange={(e) => setCustReg({ ...custReg, password: e.target.value })}
                          placeholder="Strong password"
                          className="w-full pl-10 pr-10 py-2.5 rounded-2xl bg-[#FFF8F0] border border-[#F8D7E5] text-sm focus:outline-none focus:ring-2 focus:ring-[#E9A9BE]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowRegPwd((v) => !v)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8B5E58] cursor-pointer"
                        >
                          {showRegPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#4B2925] mb-1">Confirm Password *</label>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-[#8B5E58] absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          required
                          type={showConfirmPwd ? 'text' : 'password'}
                          autoComplete="new-password"
                          value={custReg.confirmPassword}
                          onChange={(e) => setCustReg({ ...custReg, confirmPassword: e.target.value })}
                          placeholder="Re-enter password"
                          className="w-full pl-10 pr-10 py-2.5 rounded-2xl bg-[#FFF8F0] border border-[#F8D7E5] text-sm focus:outline-none focus:ring-2 focus:ring-[#E9A9BE]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirmPwd((v) => !v)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8B5E58] cursor-pointer"
                        >
                          {showConfirmPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Live Password Strength Meter */}
                  {custReg.password && (
                    <div className="p-3 rounded-2xl bg-[#FFF8F0] border border-[#FCE8EF] space-y-2">
                      <div className="flex gap-1">
                        {[1, 2, 3, 4, 5].map((lvl) => (
                          <div
                            key={lvl}
                            className={`h-1.5 flex-1 rounded-full transition-colors ${
                              lvl <= pwdScore
                                ? pwdScore >= 5
                                  ? 'bg-emerald-500'
                                  : pwdScore >= 3
                                    ? 'bg-amber-400'
                                    : 'bg-rose-400'
                                : 'bg-[#F8D7E5]'
                            }`}
                          />
                        ))}
                      </div>
                      <div className="grid grid-cols-2 gap-x-3 gap-y-1">
                        {PASSWORD_RULES.map((rule) => {
                          const ok = rule.test(custReg.password);
                          return (
                            <span key={rule.id} className={`flex items-center gap-1.5 text-[11px] ${ok ? 'text-emerald-700 font-semibold' : 'text-[#8B5E58]'}`}>
                              {ok ? <CheckCircle2 className="w-3 h-3 shrink-0" /> : <Circle className="w-3 h-3 shrink-0" />}
                              {rule.label}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full btn-primary py-3.5 text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    <Sparkles className="w-4 h-4 text-[#F8D7E5]" />
                    {loading ? 'Creating Account...' : 'Create Account'}
                  </button>

                  <p className="text-center text-xs text-[#7D5650]">
                    Already have an account?{' '}
                    <button
                      type="button"
                      onClick={() => switchCustomerMode('login')}
                      className="font-bold text-[#C96F8E] hover:underline cursor-pointer"
                    >
                      Sign In.
                    </button>
                  </p>
                </form>
              )}

              {/* CUSTOMER FORGOT PASSWORD */}
              {customerMode === 'forgot' && (
                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-[#4B2925]">
                    <KeyRound className="w-5 h-5 text-[#C96F8E]" />
                    <h2 className="font-display text-lg font-bold">Reset Customer Password</h2>
                  </div>

                  {custResetStep === 'request' ? (
                    <form onSubmit={handleCustForgotRequest} className="space-y-4">
                      <input
                        required
                        type="email"
                        value={custReset.email}
                        onChange={(e) => setCustReset({ ...custReset, email: e.target.value })}
                        placeholder="Enter your registered email"
                        className="w-full px-4 py-3 rounded-2xl bg-[#FFF8F0] border border-[#F8D7E5] text-sm"
                      />
                      <button type="submit" disabled={loading} className="w-full btn-primary py-3 text-sm font-bold cursor-pointer">
                        {loading ? 'Sending...' : 'Send Reset Code'}
                      </button>
                    </form>
                  ) : (
                    <form onSubmit={handleCustForgotConfirm} className="space-y-3">
                      <input
                        required
                        maxLength={6}
                        value={custReset.code}
                        onChange={(e) => setCustReset({ ...custReset, code: e.target.value.replace(/\D/g, '') })}
                        placeholder="6-digit reset code"
                        className="w-full px-4 py-3 rounded-2xl bg-[#FFF8F0] border border-[#F8D7E5] text-sm tracking-widest text-center font-bold"
                      />
                      <input
                        required
                        type="password"
                        value={custReset.newPassword}
                        onChange={(e) => setCustReset({ ...custReset, newPassword: e.target.value })}
                        placeholder="New strong password"
                        className="w-full px-4 py-3 rounded-2xl bg-[#FFF8F0] border border-[#F8D7E5] text-sm"
                      />
                      <input
                        required
                        type="password"
                        value={custReset.confirmPassword}
                        onChange={(e) => setCustReset({ ...custReset, confirmPassword: e.target.value })}
                        placeholder="Confirm new password"
                        className="w-full px-4 py-3 rounded-2xl bg-[#FFF8F0] border border-[#F8D7E5] text-sm"
                      />
                      <button type="submit" disabled={loading} className="w-full btn-primary py-3 text-sm font-bold cursor-pointer">
                        {loading ? 'Updating...' : 'Update Password'}
                      </button>
                    </form>
                  )}

                  <button
                    type="button"
                    onClick={() => switchCustomerMode('login')}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8B5E58] hover:text-[#4B2925] cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" /> Back to Customer Login
                  </button>
                </div>
              )}
            </div>
          )}

          {/* ==================== ADMIN PANEL ==================== */}
          {role === 'admin' && (
            <div className="space-y-5">
              <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-2xl bg-[#4B2925]/5 border border-[#4B2925]/15 text-xs text-[#4B2925]">
                <ShieldCheck className="w-4 h-4 text-[#4B2925] shrink-0" />
                <span>Restricted access · Separate administrator authentication</span>
              </div>

              {!adminForgot ? (
                <form onSubmit={handleAdminLogin} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-[#4B2925] mb-1.5">Admin Email / Username</label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-[#8B5E58] absolute left-4 top-1/2 -translate-y-1/2" />
                      <input
                        required
                        type="text"
                        autoComplete="username"
                        value={adminLogin.identifier}
                        onChange={(e) => setAdminLogin({ ...adminLogin, identifier: e.target.value })}
                        placeholder="admin@bitebliss.in"
                        className="w-full pl-11 pr-4 py-3 rounded-2xl bg-[#FFF8F0] border border-[#E9A9BE]/70 text-sm focus:outline-none focus:ring-2 focus:ring-[#4B2925]/40"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#4B2925] mb-1.5">Admin Password</label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-[#8B5E58] absolute left-4 top-1/2 -translate-y-1/2" />
                      <input
                        required
                        type={showAdminPwd ? 'text' : 'password'}
                        autoComplete="current-password"
                        value={adminLogin.password}
                        onChange={(e) => setAdminLogin({ ...adminLogin, password: e.target.value })}
                        placeholder="Enter admin password"
                        className="w-full pl-11 pr-11 py-3 rounded-2xl bg-[#FFF8F0] border border-[#E9A9BE]/70 text-sm focus:outline-none focus:ring-2 focus:ring-[#4B2925]/40"
                      />
                      <button
                        type="button"
                        onClick={() => setShowAdminPwd((v) => !v)}
                        aria-label="Toggle admin password visibility"
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#8B5E58] hover:text-[#4B2925] cursor-pointer"
                      >
                        {showAdminPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        setError('');
                        setSuccessMsg('');
                        setAdminReset((r) => ({ ...r, identifier: adminLogin.identifier }));
                        setAdminResetStep('request');
                        setAdminForgot(true);
                      }}
                      className="text-xs font-semibold text-[#C96F8E] hover:underline cursor-pointer"
                    >
                      Forgot Password?
                    </button>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full btn-primary py-3.5 text-sm font-bold cursor-pointer disabled:opacity-60"
                  >
                    {loading ? 'Verifying...' : 'Login to Admin Dashboard'}
                  </button>
                </form>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-[#4B2925]">
                    <KeyRound className="w-5 h-5 text-[#C96F8E]" />
                    <h2 className="font-display text-lg font-bold">Reset Admin Password</h2>
                  </div>

                  {adminResetStep === 'request' ? (
                    <form onSubmit={handleAdminForgotRequest} className="space-y-4">
                      <input
                        required
                        type="text"
                        value={adminReset.identifier}
                        onChange={(e) => setAdminReset({ ...adminReset, identifier: e.target.value })}
                        placeholder="Admin email or username"
                        className="w-full px-4 py-3 rounded-2xl bg-[#FFF8F0] border border-[#F8D7E5] text-sm"
                      />
                      <button type="submit" disabled={loading} className="w-full btn-primary py-3 text-sm font-bold cursor-pointer">
                        {loading ? 'Sending...' : 'Request Admin Reset Code'}
                      </button>
                    </form>
                  ) : (
                    <form onSubmit={handleAdminForgotConfirm} className="space-y-3">
                      <input
                        required
                        maxLength={6}
                        value={adminReset.code}
                        onChange={(e) => setAdminReset({ ...adminReset, code: e.target.value.replace(/\D/g, '') })}
                        placeholder="6-digit reset code"
                        className="w-full px-4 py-3 rounded-2xl bg-[#FFF8F0] border border-[#F8D7E5] text-sm text-center tracking-widest font-bold"
                      />
                      <input
                        required
                        type="password"
                        value={adminReset.newPassword}
                        onChange={(e) => setAdminReset({ ...adminReset, newPassword: e.target.value })}
                        placeholder="New admin password (8+ chars)"
                        className="w-full px-4 py-3 rounded-2xl bg-[#FFF8F0] border border-[#F8D7E5] text-sm"
                      />
                      <button type="submit" disabled={loading} className="w-full btn-primary py-3 text-sm font-bold cursor-pointer">
                        {loading ? 'Updating...' : 'Reset Admin Password'}
                      </button>
                    </form>
                  )}

                  <button
                    type="button"
                    onClick={() => { setAdminForgot(false); setError(''); setSuccessMsg(''); }}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8B5E58] hover:text-[#4B2925] cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" /> Back to Admin Login
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Footer link back to store */}
          <div className="pt-4 border-t border-[#FCE8EF] text-center">
            <Link to="/" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8B5E58] hover:text-[#4B2925]">
              <ArrowLeft className="w-3.5 h-3.5" /> Back to BiteBliss Storefront
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
