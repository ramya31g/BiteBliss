import React, { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate, Link } from 'react-router-dom';
import {
  LayoutDashboard,
  Cake,
  FolderTree,
  ShoppingBag,
  Users,
  Tag,
  Sparkles,
  BarChart3,
  LogOut,
  ExternalLink,
  Menu,
  X,
} from 'lucide-react';
import { BrandLogo } from '../../components/BrandLogo';
import { api } from '../../lib/api';

const menuItems = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/orders', label: 'Orders', icon: ShoppingBag },
  { to: '/admin/products', label: 'Products', icon: Cake },
  { to: '/admin/categories', label: 'Categories', icon: FolderTree },
  { to: '/admin/custom-cakes', label: 'Custom Cakes', icon: Sparkles },
  { to: '/admin/customers', label: 'Customers', icon: Users },
  { to: '/admin/coupons', label: 'Offers & Coupons', icon: Tag },
  { to: '/admin/reports', label: 'Reports & CSV', icon: BarChart3 },
];

export function AdminLayout() {
  const navigate = useNavigate();
  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    api('/admin/auth/me')
      .then((res) => setAdmin(res.admin))
      .catch(() => navigate('/login?role=admin'))
      .finally(() => setLoading(false));
  }, [navigate]);

  const handleLogout = async () => {
    await api('/admin/auth/logout', { method: 'POST' }).catch(() => {});
    navigate('/login?role=admin');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FFF8F0] flex items-center justify-center">
        <div className="text-center space-y-3">
          <img src="/images/bitebliss-logo.jpg" alt="BiteBliss" className="w-16 h-16 rounded-full mx-auto animate-pulse ring-4 ring-[#F8D7E5]" />
          <p className="text-sm text-[#8B5E58]">Loading Admin Console...</p>
        </div>
      </div>
    );
  }

  if (!admin) return null;

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-[#4B2925] text-[#FCE8EF]">
      <div className="p-6 border-b border-white/10">
        <BrandLogo size="md" to="/admin" light />
        <p className="text-[11px] text-[#F8D7E5]/80 mt-2 uppercase tracking-widest font-semibold">Admin Console</p>
      </div>

      <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
        {menuItems.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-medium transition-all ${
                isActive
                  ? 'bg-[#E9A9BE] text-[#4B2925] font-bold shadow-md'
                  : 'text-[#FCE8EF]/85 hover:bg-white/10 hover:text-white'
              }`
            }
          >
            <Icon className="w-4 h-4 shrink-0" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="p-4 border-t border-white/10 space-y-2">
        <Link
          to="/"
          target="_blank"
          className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-xs font-semibold text-[#F8D7E5] hover:bg-white/10"
        >
          <ExternalLink className="w-4 h-4" /> View Live Storefront
        </Link>
        <div className="px-4 py-2 text-xs text-[#FCE8EF]/70">
          <p className="font-semibold text-white truncate">{admin.name}</p>
          <p className="truncate">{admin.email}</p>
        </div>
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-xs font-bold text-rose-200 hover:bg-rose-500/20 cursor-pointer"
        >
          <LogOut className="w-4 h-4" /> Logout
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#FFF8F0] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/50" onClick={() => setSidebarOpen(false)} />
          <div className="relative w-64 h-full">
            <SidebarContent />
            <button onClick={() => setSidebarOpen(false)} className="absolute top-4 right-4 text-white p-1">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="lg:hidden bg-[#4B2925] text-white px-4 h-16 flex items-center justify-between sticky top-0 z-40">
          <BrandLogo size="sm" to="/admin" light />
          <button onClick={() => setSidebarOpen(true)} className="p-2">
            <Menu className="w-6 h-6" />
          </button>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1400px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
