import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api, calcPriceByWeight } from '../lib/api';

const StoreContext = createContext(null);

const LOCAL_CART_KEY = 'bb_guest_cart_v1';
const LOCAL_WISH_KEY = 'bb_guest_wish_v1';
const RECENT_KEY = 'bb_recent_products_v1';

export function StoreProvider({ children }) {
  const [customer, setCustomer] = useState(null);
  const [addresses, setAddresses] = useState([]);
  const [authChecked, setAuthChecked] = useState(false);

  const [cart, setCart] = useState([]);
  const [wishlist, setWishlist] = useState([]);
  const [recentProducts, setRecentProducts] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
    } catch {
      return [];
    }
  });
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type, id: Date.now() });
    setTimeout(() => {
      setToast((prev) => (prev && Date.now() - prev.id >= 3200 ? null : prev));
    }, 3400);
  }, []);

  const refreshCart = useCallback(async (user) => {
    if (user) {
      try {
        const data = await api('/cart');
        setCart(data.items || []);
      } catch {
        setCart([]);
      }
    } else {
      try {
        setCart(JSON.parse(localStorage.getItem(LOCAL_CART_KEY) || '[]'));
      } catch {
        setCart([]);
      }
    }
  }, []);

  const refreshWishlist = useCallback(async (user) => {
    if (user) {
      try {
        const data = await api('/wishlist');
        setWishlist(data.items || []);
      } catch {
        setWishlist([]);
      }
    } else {
      try {
        setWishlist(JSON.parse(localStorage.getItem(LOCAL_WISH_KEY) || '[]'));
      } catch {
        setWishlist([]);
      }
    }
  }, []);

  const bootstrap = useCallback(async () => {
    try {
      const data = await api('/auth/me');
      setCustomer(data.customer);
      setAddresses(data.addresses || []);
      await Promise.all([refreshCart(data.customer), refreshWishlist(data.customer)]);
    } catch {
      setCustomer(null);
      setAddresses([]);
      await Promise.all([refreshCart(null), refreshWishlist(null)]);
    } finally {
      setAuthChecked(true);
    }
  }, [refreshCart, refreshWishlist]);

  useEffect(() => {
    bootstrap();
  }, [bootstrap]);

  const onCustomerLogin = async (cust) => {
    // Sync any guest cart items to backend cart upon login
    const guestItems = (() => {
      try {
        return JSON.parse(localStorage.getItem(LOCAL_CART_KEY) || '[]');
      } catch {
        return [];
      }
    })();
    if (guestItems.length > 0) {
      for (const item of guestItems) {
        try {
          await api('/cart', {
            method: 'POST',
            body: {
              product_id: item.product_id,
              weight: item.weight,
              flavour: item.flavour,
              egg_type: item.egg_type,
              cake_message: item.cake_message,
              delivery_date: item.delivery_date,
              delivery_time: item.delivery_time,
              quantity: item.quantity,
            },
          });
        } catch {
          // ignore unavailable item
        }
      }
      localStorage.removeItem(LOCAL_CART_KEY);
    }
    setCustomer(cust);
    try {
      const me = await api('/auth/me');
      setAddresses(me.addresses || []);
    } catch {}
    await Promise.all([refreshCart(cust), refreshWishlist(cust)]);
  };

  const logoutCustomer = async () => {
    try {
      await api('/auth/logout', { method: 'POST' });
    } catch {}
    setCustomer(null);
    setAddresses([]);
    setAppliedCoupon(null);
    await Promise.all([refreshCart(null), refreshWishlist(null)]);
    showToast('Signed out gracefully. See you soon!');
  };

  const addToCart = async (product, opts = {}) => {
    const weight = opts.weight || product.weight_options?.[0]?.label || (product.type === 'cake' ? '0.5 kg' : 'Box of 2');
    const flavour = opts.flavour || product.flavours?.[0] || '';
    const egg_type = opts.egg_type || (product.is_eggless_only ? 'Eggless' : 'Eggless');
    const quantity = Number(opts.quantity || 1);
    const cake_message = opts.cake_message || '';
    const delivery_date = opts.delivery_date || '';
    const delivery_time = opts.delivery_time || '';

    if (customer) {
      const data = await api('/cart', {
        method: 'POST',
        body: { product_id: product.id, weight, flavour, egg_type, cake_message, delivery_date, delivery_time, quantity },
      });
      setCart(data.items || []);
    } else {
      const unit_price = calcPriceByWeight(product, weight);
      setCart((prev) => {
        const idx = prev.findIndex(
          (i) => i.product_id === product.id && i.weight === weight && i.flavour === flavour && i.egg_type === egg_type && i.cake_message === cake_message
        );
        let next;
        if (idx >= 0) {
          next = prev.map((item, i) =>
            i === idx
              ? { ...item, quantity: Math.min(20, item.quantity + quantity), line_total: unit_price * Math.min(20, item.quantity + quantity) }
              : item
          );
        } else {
          next = [
            {
              id: `guest-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              product_id: product.id,
              name: product.name,
              slug: product.slug,
              image_url: product.image_url,
              type: product.type,
              weight,
              flavour,
              egg_type,
              cake_message,
              delivery_date,
              delivery_time,
              quantity,
              unit_price,
              line_total: unit_price * quantity,
              weight_options: product.weight_options || [],
            },
            ...prev,
          ];
        }
        localStorage.setItem(LOCAL_CART_KEY, JSON.stringify(next));
        return next;
      });
    }
    showToast(`Added ${product.name} to your box!`);
  };

  const updateCartItem = async (itemId, updates) => {
    if (customer) {
      const data = await api(`/cart/${itemId}`, { method: 'PUT', body: updates });
      setCart(data.items || []);
    } else {
      setCart((prev) => {
        const next = prev.map((item) => {
          if (item.id !== itemId) return item;
          const weight = updates.weight ?? item.weight;
          const quantity = updates.quantity ?? item.quantity;
          const match = (item.weight_options || []).find((w) => w.label === weight);
          const oldMatch = (item.weight_options || []).find((w) => w.label === item.weight);
          const base = oldMatch && oldMatch.multiplier ? item.unit_price / oldMatch.multiplier : item.unit_price;
          const unit_price = match ? Math.round(base * match.multiplier) : item.unit_price;
          return { ...item, ...updates, weight, quantity, unit_price, line_total: unit_price * quantity };
        });
        localStorage.setItem(LOCAL_CART_KEY, JSON.stringify(next));
        return next;
      });
    }
  };

  const removeCartItem = async (itemId) => {
    if (customer) {
      const data = await api(`/cart/${itemId}`, { method: 'DELETE' });
      setCart(data.items || []);
    } else {
      setCart((prev) => {
        const next = prev.filter((i) => i.id !== itemId);
        localStorage.setItem(LOCAL_CART_KEY, JSON.stringify(next));
        return next;
      });
    }
    showToast('Removed from cart.', 'info');
  };

  const clearCart = async () => {
    if (customer) {
      try {
        await api('/cart', { method: 'DELETE' });
      } catch {}
    }
    localStorage.removeItem(LOCAL_CART_KEY);
    setCart([]);
    setAppliedCoupon(null);
  };

  const toggleWishlist = async (product) => {
    if (customer) {
      const data = await api(`/wishlist/${product.id}`, { method: 'POST' });
      await refreshWishlist(customer);
      showToast(data.saved ? `Saved ${product.name} to wishlist.` : `Removed from wishlist.`, data.saved ? 'success' : 'info');
      return data.saved;
    } else {
      let saved = false;
      setWishlist((prev) => {
        const exists = prev.some((p) => p.id === product.id);
        const next = exists ? prev.filter((p) => p.id !== product.id) : [product, ...prev];
        saved = !exists;
        localStorage.setItem(LOCAL_WISH_KEY, JSON.stringify(next));
        return next;
      });
      showToast(saved ? `Saved ${product.name} to wishlist.` : `Removed from wishlist.`, saved ? 'success' : 'info');
      return saved;
    }
  };

  const isInWishlist = (productId) => wishlist.some((p) => p.id === productId);

  const trackRecentlyViewed = useCallback((product) => {
    if (!product?.id) return;
    setRecentProducts((prev) => {
      const filtered = prev.filter((p) => p.id !== product.id);
      const next = [product, ...filtered].slice(0, 8);
      localStorage.setItem(RECENT_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const cartSubtotal = cart.reduce((sum, i) => sum + Number(i.line_total || i.unit_price * i.quantity), 0);
  const cartCount = cart.reduce((sum, i) => sum + Number(i.quantity || 1), 0);
  const discountAmount = appliedCoupon?.discount ? Math.min(cartSubtotal, Number(appliedCoupon.discount)) : 0;
  const deliveryFee = cartSubtotal === 0 ? 0 : cartSubtotal - discountAmount >= 999 ? 0 : 49;
  const cartTotal = Math.max(0, cartSubtotal - discountAmount + deliveryFee);

  return (
    <StoreContext.Provider
      value={{
        customer,
        setCustomer,
        addresses,
        setAddresses,
        authChecked,
        onCustomerLogin,
        logoutCustomer,
        cart,
        cartCount,
        cartSubtotal,
        deliveryFee,
        discountAmount,
        cartTotal,
        appliedCoupon,
        setAppliedCoupon,
        addToCart,
        updateCartItem,
        removeCartItem,
        clearCart,
        wishlist,
        toggleWishlist,
        isInWishlist,
        recentProducts,
        trackRecentlyViewed,
        toast,
        showToast,
        bootstrap,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  return useContext(StoreContext);
}
