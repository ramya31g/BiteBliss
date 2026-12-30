import React from 'react';
import { BrowserRouter, Routes, Route, Outlet, Navigate } from 'react-router-dom';
import { StoreProvider } from './context/StoreContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { Toast } from './components/Toast';

import { HomePage } from './pages/HomePage';
import { ShopPage } from './pages/ShopPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { CartPage } from './pages/CartPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { CustomCakePage } from './pages/CustomCakePage';
import { TrackOrderPage } from './pages/TrackOrderPage';
import { ProfilePage, WishlistPage } from './pages/AuthPages';
import { UnifiedAuthPage } from './pages/UnifiedAuthPage';
import { OffersPage, AboutPage, ContactPage } from './pages/InfoPages';

import { AdminLayout } from './pages/admin/AdminLayout';
import { AdminOverview } from './pages/admin/AdminOverview';
import { AdminProductsPage, AdminCategoriesPage } from './pages/admin/AdminCatalog';
import {
  AdminOrdersPage,
  AdminCustomersPage,
  AdminCouponsPage,
  AdminCustomCakesPage,
  AdminReportsPage,
} from './pages/admin/AdminOperations';

function CustomerLayout() {
  return (
    <div className="min-h-screen flex flex-col bg-[#FFF8F0]">
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <BrowserRouter>
        <Routes>
          {/* Customer Storefront */}
          <Route element={<CustomerLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/shop" element={<ShopPage />} />
            <Route path="/cakes" element={<ShopPage presetType="cake" />} />
            <Route path="/desserts" element={<ShopPage presetType="dessert" />} />
            <Route path="/product/:slug" element={<ProductDetailPage />} />
            <Route path="/custom-cakes" element={<CustomCakePage />} />
            <Route path="/offers" element={<OffersPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/cart" element={<CartPage />} />
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route path="/track-order" element={<TrackOrderPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/wishlist" element={<WishlistPage />} />
          </Route>

          {/* Unified Customer & Admin Authentication Page */}
          <Route path="/login" element={<UnifiedAuthPage />} />
          <Route path="/register" element={<Navigate to="/login?mode=register" replace />} />
          <Route path="/admin/login" element={<Navigate to="/login?role=admin" replace />} />

          {/* Protected Admin Dashboard */}
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminOverview />} />
            <Route path="orders" element={<AdminOrdersPage />} />
            <Route path="products" element={<AdminProductsPage />} />
            <Route path="categories" element={<AdminCategoriesPage />} />
            <Route path="custom-cakes" element={<AdminCustomCakesPage />} />
            <Route path="customers" element={<AdminCustomersPage />} />
            <Route path="coupons" element={<AdminCouponsPage />} />
            <Route path="reports" element={<AdminReportsPage />} />
          </Route>
        </Routes>
        <Toast />
      </BrowserRouter>
    </StoreProvider>
  );
}
