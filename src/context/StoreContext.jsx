import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { readStorage, writeStorage } from '../services/storageService';
import { getDiscountedPrice } from '../utils/formatters';
import { useToast } from './ToastContext';
import {
  consumeGoogleRedirectResult,
  ensureUserProfile,
  logoutFirebase,
  reloadCurrentUserProfile,
  subscribeToAuthChanges,
  updateCustomerProfile,
} from '../services/authService';
import {
  createProductReviewInFirestore,
  fetchStoreCatalog,
} from '../services/productService';
import {
  fetchUserCart,
  fetchUserWishlist,
  mergeCartItems,
  saveUserCart,
  saveUserWishlist,
} from '../services/cartService';
import {
  createTransactionalOrder,
  fetchOrdersForUser,
} from '../services/orderService';
import { seedInitialCatalogToFirestore } from '../services/adminService';

const StoreContext = createContext(null);

function extractErrorMessage(err, fallback) {
  const raw = err?.message || '';
  if (raw.startsWith('{')) {
    try {
      const parsed = JSON.parse(raw);
      if (parsed?.error) return parsed.error;
    } catch {
      // Keep original message
    }
  }
  return raw || fallback;
}

export function StoreProvider({ children }) {
  const { showToast } = useToast();

  const [products, setProducts] = useState([]);
  const [rawCategories, setRawCategories] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [banners, setBanners] = useState([]);
  const [storeSettings, setStoreSettings] = useState({
    dhakaDeliveryFee: 70,
    outsideDhakaDeliveryFee: 130,
    freeDeliveryThreshold: 3000,
    codEnabled: true,
    bkashEnabled: true,
    nagadEnabled: true,
    bankTransferEnabled: true,
  });

  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState(null);
  const [seededInFirestore, setSeededInFirestore] = useState(false);

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState(null);

  const [cart, setCart] = useState(() => readStorage('cart', []));
  const [wishlist, setWishlist] = useState(() => readStorage('wishlist', []));
  const [appliedCoupon, setAppliedCoupon] = useState(() => readStorage('coupon', null));
  const [orders, setOrders] = useState([]);
  const [newsletterSubscribers, setNewsletterSubscribers] = useState(() =>
    readStorage('newsletter', [])
  );
  const [isCartOpen, setIsCartOpen] = useState(false);

  const cartRef = useRef(cart);
  const wishlistRef = useRef(wishlist);
  useEffect(() => {
    cartRef.current = cart;
  }, [cart]);
  useEffect(() => {
    wishlistRef.current = wishlist;
  }, [wishlist]);

  const refreshCatalog = useCallback(async () => {
    setCatalogLoading(true);
    setCatalogError(null);
    try {
      const data = await fetchStoreCatalog();
      setRawCategories(data.categories);
      setProducts(data.products);
      setReviews(data.reviews);
      setCoupons(data.coupons);
      setBanners(data.banners);
      if (data.settings) setStoreSettings(data.settings);
      setSeededInFirestore(Boolean(data.seededInFirestore));
      if (data.firestoreError) {
        setCatalogError(data.firestoreError);
        showToast(`Firestore catalog error: ${data.firestoreError}`, 'error');
      }
    } catch (err) {
      const msg = extractErrorMessage(err, 'Unable to load catalog from Firestore.');
      setCatalogError(msg);
      showToast(msg, 'error');
    } finally {
      setCatalogLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    refreshCatalog();
  }, [refreshCatalog]);

  useEffect(() => {
    consumeGoogleRedirectResult().catch((err) => {
      showToast(err?.message || 'Google redirect sign-in failed.', 'error');
    });
  }, [showToast]);

  useEffect(() => {
    const unsubscribe = subscribeToAuthChanges(async (firebaseUser) => {
      if (!firebaseUser) {
        setUser(null);
        const localCart = readStorage('cart', []);
        const localWishlist = readStorage('wishlist', []);
        cartRef.current = localCart;
        wishlistRef.current = localWishlist;
        setCart(localCart);
        setWishlist(localWishlist);
        setOrders([]);
        setAuthReady(true);
        return;
      }

      setAuthReady(false);
      try {
        const profile = await ensureUserProfile(firebaseUser);
        setUser(profile);
        if (profile?.profileSyncError) {
          showToast(profile.profileSyncError, 'error');
        }

        const guestCart = readStorage('cart', []);
        const [remoteCart, remoteWishlist, remoteOrders] = await Promise.all([
          fetchUserCart(firebaseUser.uid),
          fetchUserWishlist(firebaseUser.uid),
          fetchOrdersForUser(firebaseUser.uid),
        ]);

        const mergedCart = mergeCartItems(guestCart, remoteCart);
        cartRef.current = mergedCart;
        setCart(mergedCart);
        if (guestCart.length > 0) {
          await saveUserCart(firebaseUser.uid, mergedCart);
          writeStorage('cart', []);
        }

        const guestWishlist = readStorage('wishlist', []);
        const mergedWishlist = Array.from(new Set([...(remoteWishlist || []), ...guestWishlist]));
        wishlistRef.current = mergedWishlist;
        setWishlist(mergedWishlist);
        if (guestWishlist.length > 0) {
          await saveUserWishlist(firebaseUser.uid, mergedWishlist);
          writeStorage('wishlist', []);
        }

        setOrders(remoteOrders || []);
      } catch (err) {
        const msg = extractErrorMessage(err, 'Unable to sync account data with Firestore.');
        console.error('Auth hydration notice:', msg);
        showToast(msg, 'error');
      } finally {
        setAuthReady(true);
      }
    });

    return () => unsubscribe();
  }, [showToast]);

  // Persist guest state to localStorage; authenticated state syncs via service calls
  useEffect(() => {
    if (!user) {
      writeStorage('cart', cart);
    }
  }, [cart, user]);

  useEffect(() => {
    if (!user) {
      writeStorage('wishlist', wishlist);
    }
  }, [wishlist, user]);

  useEffect(() => writeStorage('coupon', appliedCoupon), [appliedCoupon]);
  useEffect(() => writeStorage('newsletter', newsletterSubscribers), [newsletterSubscribers]);

  const categoriesWithCounts = useMemo(() => {
    return rawCategories.map((cat) => ({
      ...cat,
      productCount: products.filter((p) => p.isActive && p.categorySlug === cat.slug).length,
    }));
  }, [rawCategories, products]);

  const cartItemsDetailed = useMemo(() => {
    return cart
      .map((item) => {
        const product = products.find((p) => p.id === item.productId);
        if (!product) return null;
        const unitPrice = getDiscountedPrice(product.price, product.discountPercent);
        return {
          ...item,
          product,
          unitPrice,
          lineTotal: unitPrice * item.quantity,
        };
      })
      .filter(Boolean);
  }, [cart, products]);

  const cartCount = useMemo(
    () => cartItemsDetailed.reduce((sum, item) => sum + item.quantity, 0),
    [cartItemsDetailed]
  );

  const cartSubtotal = useMemo(
    () => cartItemsDetailed.reduce((sum, item) => sum + item.lineTotal, 0),
    [cartItemsDetailed]
  );

  const couponDiscount = useMemo(() => {
    if (!appliedCoupon || cartSubtotal <= 0) return 0;
    const matched = coupons.find((c) => c.code === appliedCoupon.code && c.isActive !== false);
    if (!matched || cartSubtotal < matched.minSubtotal) return 0;
    if (matched.type === 'percent') {
      return Math.round((cartSubtotal * matched.value) / 100);
    }
    return 0;
  }, [appliedCoupon, cartSubtotal, coupons]);

  const hasFreeShippingCoupon = useMemo(() => {
    if (!appliedCoupon) return false;
    const matched = coupons.find((c) => c.code === appliedCoupon.code && c.isActive !== false);
    return Boolean(matched && matched.type === 'free_shipping' && cartSubtotal >= matched.minSubtotal);
  }, [appliedCoupon, cartSubtotal, coupons]);

  const syncCartRemote = useCallback(
    (nextCart) => {
      if (user?.uid) {
        saveUserCart(user.uid, nextCart).catch((err) => {
          showToast(extractErrorMessage(err, 'Unable to sync cart with Firestore.'), 'error');
        });
      }
    },
    [showToast, user?.uid]
  );

  const addToCart = useCallback(
    (product, options = {}) => {
      if (!product || product.stock <= 0) {
        showToast('This item is currently out of stock.', 'error');
        return;
      }
      const quantity = Math.max(1, Number(options.quantity) || 1);
      const size = options.size || (product.sizes && product.sizes[0]) || 'Standard';
      const color = options.color || (product.colors && product.colors[0]) || 'Default';
      const key = `${product.id}__${size}__${color}`;

      const prev = cartRef.current;
      const existingIndex = prev.findIndex((i) => i.key === key);
      let updated;
      if (existingIndex > -1) {
        updated = [...prev];
        const nextQty = Math.min(updated[existingIndex].quantity + quantity, product.stock);
        updated[existingIndex] = { ...updated[existingIndex], quantity: nextQty };
      } else {
        updated = [
          ...prev,
          {
            key,
            productId: product.id,
            size,
            color,
            quantity: Math.min(quantity, product.stock),
          },
        ];
      }

      cartRef.current = updated;
      setCart(updated);
      syncCartRemote(updated);
      showToast(`${product.name} added to your bag.`);
      if (options.openDrawer !== false) {
        setIsCartOpen(true);
      }
    },
    [showToast, syncCartRemote]
  );

  const updateCartQuantity = useCallback(
    (itemKey, nextQty) => {
      const prev = cartRef.current;
      const updated =
        nextQty <= 0
          ? prev.filter((item) => item.key !== itemKey)
          : prev.map((item) => {
              if (item.key !== itemKey) return item;
              const product = products.find((p) => p.id === item.productId);
              const maxStock = product ? product.stock : 99;
              return { ...item, quantity: Math.min(nextQty, maxStock) };
            });
      cartRef.current = updated;
      setCart(updated);
      syncCartRemote(updated);
    },
    [products, syncCartRemote]
  );

  const removeFromCart = useCallback(
    (itemKey) => {
      const updated = cartRef.current.filter((item) => item.key !== itemKey);
      cartRef.current = updated;
      setCart(updated);
      syncCartRemote(updated);
      showToast('Item removed from bag.', 'info');
    },
    [showToast, syncCartRemote]
  );

  const clearCart = useCallback(() => {
    cartRef.current = [];
    setCart([]);
    setAppliedCoupon(null);
    syncCartRemote([]);
  }, [syncCartRemote]);

  const applyCouponCode = useCallback(
    (rawCode) => {
      const code = (rawCode || '').trim().toUpperCase();
      if (!code) {
        return { ok: false, message: 'Enter a promo code.' };
      }
      const found = coupons.find((c) => c.code === code && c.isActive !== false);
      if (!found) {
        return { ok: false, message: `Promo code "${code}" is invalid or expired.` };
      }
      if (cartSubtotal < found.minSubtotal) {
        return {
          ok: false,
          message: `Minimum order of ৳${found.minSubtotal.toLocaleString('en-IN')} required for ${found.code}.`,
        };
      }
      setAppliedCoupon(found);
      showToast(`Coupon ${found.code} applied.`);
      return { ok: true, message: found.description };
    },
    [cartSubtotal, coupons, showToast]
  );

  const removeCoupon = useCallback(() => {
    setAppliedCoupon(null);
    showToast('Promo code removed.', 'info');
  }, [showToast]);

  const toggleWishlist = useCallback(
    (productId, productName) => {
      const prev = wishlistRef.current;
      const exists = prev.includes(productId);
      const updated = exists ? prev.filter((id) => id !== productId) : [...prev, productId];
      wishlistRef.current = updated;
      setWishlist(updated);
      if (user?.uid) {
        saveUserWishlist(user.uid, updated).catch((err) => {
          showToast(extractErrorMessage(err, 'Unable to sync wishlist with Firestore.'), 'error');
        });
      }
      showToast(
        exists
          ? `${productName || 'Item'} removed from wishlist.`
          : `${productName || 'Item'} saved to wishlist.`,
        exists ? 'info' : 'success'
      );
    },
    [showToast, user?.uid]
  );

  const addProductReview = useCallback(
    async ({ productId, author, location, rating, title, comment }) => {
      const product = products.find((p) => p.id === productId);
      if (!product) return false;

      if (!user?.uid) {
        showToast('Please sign in to publish a review.', 'error');
        return false;
      }

      try {
        const saved = await createProductReviewInFirestore({
          product,
          userId: user.uid,
          author: author || user.displayName,
          location,
          rating,
          title,
          comment,
        });
        setReviews((prev) => [saved, ...prev]);
        await refreshCatalog();
        showToast('Review published to Firestore.');
        return true;
      } catch (err) {
        showToast(extractErrorMessage(err, 'Unable to save review.'), 'error');
        return false;
      }
    },
    [products, refreshCatalog, showToast, user]
  );

  const placeOrder = useCallback(
    async ({ customer, paymentMethod, paymentReference }) => {
      if (cartItemsDetailed.length === 0) {
        return { ok: false, message: 'Your shopping bag is empty.' };
      }

      if (!user?.uid) {
        return { ok: false, message: 'Please sign in to place a server-verified order.' };
      }

      const res = await createTransactionalOrder({
        uid: user.uid,
        cartItems: cartItemsDetailed,
        customer,
        paymentMethod,
        couponCode: appliedCoupon?.code || null,
        paymentReference,
      });

      if (!res.ok) {
        return res;
      }

      setOrders((prev) => [res.order, ...prev]);
      clearCart();
      await refreshCatalog();
      showToast(`Order ${res.order.id} verified and placed.`);
      return res;
    },
    [
      appliedCoupon,
      cartItemsDetailed,
      clearCart,
      refreshCatalog,
      showToast,
      user?.uid,
    ]
  );

  const logoutUser = useCallback(async () => {
    await logoutFirebase();
    setUser(null);
    showToast('Signed out successfully.', 'info');
  }, [showToast]);

  const updateProfile = useCallback(
    async (updates) => {
      if (!user?.uid) return;
      const saved = await updateCustomerProfile(user.uid, updates);
      setUser((prev) => (prev ? { ...prev, ...saved } : prev));
      showToast('Account profile updated in Firestore.');
    },
    [showToast, user?.uid]
  );

  const refreshUserSession = useCallback(async () => {
    const updated = await reloadCurrentUserProfile();
    if (updated) {
      setUser(updated);
    }
    return updated;
  }, []);

  const seedFirestore = useCallback(async () => {
    await seedInitialCatalogToFirestore();
    await refreshCatalog();
    showToast('Initial Ruby Mart catalog seeded to Firestore.');
  }, [refreshCatalog, showToast]);

  const subscribeNewsletter = useCallback(
    (email) => {
      const clean = email.trim().toLowerCase();
      if (newsletterSubscribers.includes(clean)) {
        showToast('You are already subscribed to Ruby Mart updates.', 'info');
        return;
      }
      setNewsletterSubscribers((prev) => [...prev, clean]);
      showToast('Subscribed to Ruby Mart seasonal releases.');
    },
    [newsletterSubscribers, showToast]
  );

  const value = {
    products,
    setProducts,
    categories: categoriesWithCounts,
    reviews,
    setReviews,
    coupons,
    setCoupons,
    banners,
    setBanners,
    storeSettings,
    setStoreSettings,
    catalogLoading,
    catalogError,
    seededInFirestore,
    authReady,
    user,
    setUser,
    cart: cartItemsDetailed,
    cartCount,
    cartSubtotal,
    appliedCoupon,
    couponDiscount,
    hasFreeShippingCoupon,
    wishlist,
    orders,
    setOrders,
    isCartOpen,
    setIsCartOpen,
    refreshCatalog,
    seedFirestore,
    addToCart,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    applyCouponCode,
    removeCoupon,
    toggleWishlist,
    addProductReview,
    placeOrder,
    logoutUser,
    updateProfile,
    refreshUserSession,
    subscribeNewsletter,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error('useStore must be used within a StoreProvider');
  }
  return ctx;
}
