import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Search,
  Heart,
  ShoppingBag,
  User,
  Menu,
  X,
  Sparkles,
  LogOut,
  Package,
  ShieldCheck,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { useStore } from '../context/StoreContext';

const navLinks = [
  { to: '/', label: 'Home' },
  { to: '/cakes', label: 'All Cakes' },
  { to: '/desserts', label: 'Desserts' },
  { to: '/custom-cakes', label: 'Custom Cakes' },
  { to: '/offers', label: 'Offers' },
  { to: '/about', label: 'About Us' },
  { to: '/contact', label: 'Contact' },
];

export function Navbar() {
  const { cartCount, wishlist, customer, logoutCustomer } = useStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const navigate = useNavigate();

  const handleSearch = (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    navigate(`/shop?q=${encodeURIComponent(searchQuery.trim())}`);
    setSearchOpen(false);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-50">
      {/* Top Announcement Ribbon */}
      <div className="bg-[#4B2925] text-[#FCE8EF] text-xs py-2 px-4">
        <div className="max-w-7xl mx-auto flex items-center justify-center gap-2 text-center">
          <Sparkles className="w-3.5 h-3.5 text-[#F8D7E5] shrink-0" />
          <span>
            Free delivery on orders above <strong>₹999</strong> · Use code{' '}
            <span className="font-semibold text-[#F8D7E5] tracking-wider">BLISS20</span> for 20% off your first celebration!
          </span>
          <Link to="/track-order" className="hidden sm:inline underline text-[#F8D7E5] ml-2 hover:text-white">
            Track Order
          </Link>
        </div>
      </div>

      {/* Main Navigation */}
      <nav className="glass-nav border-b border-[#F8D7E5]/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
          <BrandLogo size="md" showTagline />

          {/* Desktop Links */}
          <div className="hidden xl:flex items-center gap-6">
            {navLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/'}
                className={({ isActive }) =>
                  `text-sm font-medium transition-colors relative py-1 ${
                    isActive
                      ? 'text-[#C96F8E] after:content-[""] after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-[#C96F8E] after:rounded-full'
                      : 'text-[#4B2925] hover:text-[#C96F8E]'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </div>

          {/* Right Action Icons */}
          <div className="flex items-center gap-1.5 sm:gap-2.5">
            <button
              onClick={() => setSearchOpen((v) => !v)}
              aria-label="Search cakes and desserts"
              className="p-2.5 rounded-full text-[#4B2925] hover:bg-[#FCE8EF] transition-colors cursor-pointer"
            >
              <Search className="w-5 h-5" />
            </button>

            <Link
              to="/wishlist"
              aria-label="Wishlist"
              className="relative p-2.5 rounded-full text-[#4B2925] hover:bg-[#FCE8EF] transition-colors"
            >
              <Heart className="w-5 h-5" />
              {wishlist.length > 0 && (
                <span className="absolute top-1 right-1 bg-[#E9A9BE] text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                  {wishlist.length}
                </span>
              )}
            </Link>

            <Link
              to="/cart"
              aria-label="Shopping Cart"
              className="relative p-2.5 rounded-full text-[#4B2925] hover:bg-[#FCE8EF] transition-colors"
            >
              <ShoppingBag className="w-5 h-5" />
              {cartCount > 0 && (
                <span className="absolute top-1 right-1 bg-[#4B2925] text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </Link>

            {/* Customer Profile / Login */}
            <div className="relative hidden sm:block">
              {customer ? (
                <>
                  <button
                    onClick={() => setUserMenuOpen((v) => !v)}
                    className="flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-full bg-[#FCE8EF] hover:bg-[#F8D7E5] text-[#4B2925] text-sm font-medium transition-colors cursor-pointer"
                  >
                    <span className="w-7 h-7 rounded-full bg-[#4B2925] text-white flex items-center justify-center text-xs font-bold">
                      {(customer.name || customer.mobile || 'U').charAt(0).toUpperCase()}
                    </span>
                    <span className="max-w-[90px] truncate">{customer.name || 'Account'}</span>
                  </button>
                  {userMenuOpen && (
                    <div
                      onMouseLeave={() => setUserMenuOpen(false)}
                      className="absolute right-0 mt-2 w-52 bg-white rounded-2xl shadow-xl border border-[#F8D7E5] py-2 z-50"
                    >
                      <div className="px-4 py-2 border-b border-[#FCE8EF]">
                        <p className="text-xs text-[#8B5E58]">Signed in as</p>
                        <p className="text-sm font-semibold text-[#4B2925] truncate">+91 {customer.mobile}</p>
                      </div>
                      <Link
                        to="/profile"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-[#4B2925] hover:bg-[#FCE8EF]"
                      >
                        <User className="w-4 h-4" /> My Profile & Orders
                      </Link>
                      <Link
                        to="/track-order"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-[#4B2925] hover:bg-[#FCE8EF]"
                      >
                        <Package className="w-4 h-4" /> Track Order
                      </Link>
                      <button
                        onClick={() => {
                          setUserMenuOpen(false);
                          logoutCustomer();
                        }}
                        className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-rose-700 hover:bg-rose-50 cursor-pointer"
                      >
                        <LogOut className="w-4 h-4" /> Logout
                      </button>
                    </div>
                  )}
                </>
              ) : (
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#4B2925] text-white text-sm font-medium hover:bg-[#5E3530] transition-colors"
                >
                  <User className="w-4 h-4" />
                  <span>Login</span>
                </Link>
              )}
            </div>

            <Link
              to="/login?role=admin"
              title="Admin Login"
              className="hidden lg:inline-flex p-2 rounded-full text-[#8B5E58] hover:text-[#4B2925] hover:bg-[#FCE8EF] transition-colors"
            >
              <ShieldCheck className="w-4 h-4" />
            </Link>

            <button
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Toggle Menu"
              className="xl:hidden p-2 rounded-full text-[#4B2925] hover:bg-[#FCE8EF] cursor-pointer"
            >
              {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Expandable Search Bar */}
        {searchOpen && (
          <div className="border-t border-[#F8D7E5] bg-white/95 px-4 py-3 animate-fade-up">
            <form onSubmit={handleSearch} className="max-w-2xl mx-auto flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#8B5E58] absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search chocolate cake, red velvet, macarons, eggless..."
                  className="w-full pl-11 pr-4 py-2.5 rounded-full bg-[#FFF8F0] border border-[#F8D7E5] focus:outline-none focus:ring-2 focus:ring-[#E9A9BE] text-sm"
                />
              </div>
              <button type="submit" className="btn-primary px-6 py-2.5 text-sm font-medium cursor-pointer">
                Search
              </button>
            </form>
          </div>
        )}

        {/* Mobile Menu */}
        {mobileOpen && (
          <div className="xl:hidden border-t border-[#F8D7E5] bg-[#FFF8F0] px-4 py-5 space-y-2 shadow-lg">
            {navLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/'}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `block px-4 py-2.5 rounded-xl text-sm font-medium ${
                    isActive ? 'bg-[#F8D7E5] text-[#4B2925]' : 'text-[#4B2925] hover:bg-[#FCE8EF]'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
            <NavLink
              to="/track-order"
              onClick={() => setMobileOpen(false)}
              className="block px-4 py-2.5 rounded-xl text-sm font-medium text-[#4B2925] hover:bg-[#FCE8EF]"
            >
              Track Order
            </NavLink>
            <div className="pt-2 border-t border-[#F8D7E5] flex items-center gap-2">
              {customer ? (
                <Link
                  to="/profile"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center btn-primary py-2.5 text-sm font-medium"
                >
                  My Account
                </Link>
              ) : (
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center btn-primary py-2.5 text-sm font-medium"
                >
                  Customer Login
                </Link>
              )}
              <Link
                to="/login?role=admin"
                onClick={() => setMobileOpen(false)}
                className="px-4 py-2.5 rounded-full bg-[#FCE8EF] text-[#4B2925] text-sm font-medium"
              >
                Admin
              </Link>
            </div>
          </div>
        )}
      </nav>
    </header>
  );
}
