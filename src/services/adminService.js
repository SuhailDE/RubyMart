import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { auth, db, handleFirestoreError, OperationType, storage } from '../firebase/firebase';
import {
  CATEGORIES,
  COUPONS,
  INITIAL_PRODUCTS,
  INITIAL_REVIEWS,
  PROMO_BANNERS,
} from '../data/catalog';

const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_ORDER_STATUSES = new Set([
  'Pending',
  'Confirmed',
  'Processing',
  'Shipped',
  'Delivered',
  'Cancelled',
  'Returned',
]);
const ALLOWED_PAYMENT_STATUSES = new Set([
  'Pending (COD)',
  'Awaiting Server Verification',
  'Paid (Verified)',
  'Refunded',
]);

function normalizeTimestamp(val) {
  if (!val) return new Date().toISOString();
  if (typeof val === 'string') return val;
  if (typeof val?.toDate === 'function') return val.toDate().toISOString();
  return new Date().toISOString();
}

export async function seedInitialCatalogToFirestore() {
  const batch = writeBatch(db);
  const seedActorUid = auth.currentUser?.uid || 'seed-verified-buyer';

  CATEGORIES.forEach((cat) => {
    batch.set(doc(db, 'categories', cat.id), {
      ...cat,
      createdAt: serverTimestamp(),
    });
  });

  INITIAL_PRODUCTS.forEach((product) => {
    batch.set(doc(db, 'products', product.id), {
      ...product,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });

  COUPONS.forEach((coupon) => {
    batch.set(doc(db, 'coupons', coupon.code), {
      ...coupon,
      isActive: true,
      updatedAt: serverTimestamp(),
    });
  });

  PROMO_BANNERS.forEach((banner) => {
    batch.set(doc(db, 'banners', banner.id), {
      ...banner,
      isActive: true,
      updatedAt: serverTimestamp(),
    });
  });

  INITIAL_REVIEWS.forEach((rev) => {
    batch.set(doc(db, 'reviews', rev.id), {
      ...rev,
      userId: seedActorUid,
      createdAt: serverTimestamp(),
    });
  });

  batch.set(doc(db, 'settings', 'store'), {
    dhakaDeliveryFee: 70,
    outsideDhakaDeliveryFee: 130,
    freeDeliveryThreshold: 3000,
    codEnabled: true,
    bkashEnabled: true,
    nagadEnabled: true,
    bankTransferEnabled: true,
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'test', 'connection'), { ok: true, updatedAt: serverTimestamp() });

  await batch.commit();
}

export async function uploadCatalogImage(file, folder = 'products') {
  if (!file) return null;
  if (!['products', 'categories', 'banners'].includes(folder)) {
    throw new Error('Invalid upload folder.');
  }
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error('Only JPEG, PNG, or WebP images are permitted.');
  }
  if (file.size >= MAX_IMAGE_BYTES) {
    throw new Error('Image must be smaller than 5 MB.');
  }
  const safeName = `${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
  const storagePath = `${folder}/${safeName}`;
  const storageRef = ref(storage, storagePath);
  const snapshot = await uploadBytes(storageRef, file, {
    contentType: file.type,
  });
  const downloadUrl = await getDownloadURL(snapshot.ref);

  if (auth.currentUser?.uid) {
    const fileId = `file-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    setDoc(doc(db, 'files', fileId), {
      id: fileId,
      userId: auth.currentUser.uid,
      fileName: file.name.slice(0, 200),
      storagePath,
      downloadUrl,
      contentType: file.type.slice(0, 120),
      sizeBytes: Math.floor(file.size),
      createdAt: serverTimestamp(),
    }).catch(() => {
      // Non-blocking metadata record for catalog asset uploads
    });
  }

  return downloadUrl;
}

export async function saveProductAdmin(productData) {
  const isNew = !productData.id;
  const id = productData.id || `rm-${Date.now()}`;
  const path = `products/${id}`;
  const cleanName = String(productData.name || '').trim().slice(0, 160);
  const cleanSlug = String(productData.slug || '').trim().slice(0, 160);
  const cleanSku = String(productData.sku || '').trim().slice(0, 40);

  if (cleanName.length < 2) {
    throw new Error('Product name must be at least 2 characters.');
  }
  if (cleanSlug.length < 2) {
    throw new Error('Product slug must be at least 2 characters.');
  }
  if (cleanSku.length < 2) {
    throw new Error('Product SKU must be at least 2 characters.');
  }

  const payload = {
    id,
    name: cleanName,
    slug: cleanSlug,
    brand: String(productData.brand || '').trim().slice(0, 80),
    categorySlug: String(productData.categorySlug || 'electronics').trim().slice(0, 80),
    categoryName: String(productData.categoryName || 'General').trim().slice(0, 80),
    subcategory: String(productData.subcategory || '').trim().slice(0, 80),
    sku: cleanSku,
    description: String(productData.description || '').trim().slice(0, 2000),
    image: productData.image || null,
    svgType: String(productData.svgType || 'electronics').slice(0, 40),
    sizes: Array.isArray(productData.sizes) && productData.sizes.length > 0 ? productData.sizes : ['Standard'],
    colors: Array.isArray(productData.colors) && productData.colors.length > 0 ? productData.colors : ['Default'],
    highlights:
      Array.isArray(productData.highlights) && productData.highlights.length > 0
        ? productData.highlights
        : ['Quality checked by Ruby Mart'],
    price: Math.max(0, Number(productData.price) || 0),
    discountPercent: Math.min(90, Math.max(0, Number(productData.discountPercent) || 0)),
    stock: Math.max(0, Math.floor(Number(productData.stock) || 0)),
    rating: Math.min(5, Math.max(0, Number(productData.rating) || 4.8)),
    reviewCount: Math.max(0, Math.floor(Number(productData.reviewCount) || 0)),
    featured: Boolean(productData.featured),
    trending: Boolean(productData.trending),
    bestSeller: Boolean(productData.bestSeller),
    newArrival: Boolean(productData.newArrival),
    isActive: productData.isActive !== false,
    updatedAt: serverTimestamp(),
  };

  if (isNew) {
    payload.createdAt = serverTimestamp();
  }

  try {
    await setDoc(doc(db, 'products', id), payload, { merge: true });
    return { ...payload, createdAt: productData.createdAt || new Date().toISOString() };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteProductAdmin(productId) {
  const path = `products/${productId}`;
  try {
    await deleteDoc(doc(db, 'products', productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveCategoryAdmin(categoryData) {
  const isNew = !categoryData.id;
  const id = categoryData.id || `cat-${Date.now()}`;
  const path = `categories/${id}`;
  const payload = {
    id,
    slug: String(categoryData.slug || '').trim().slice(0, 80),
    name: String(categoryData.name || '').trim().slice(0, 80),
    description: String(categoryData.description || '').trim().slice(0, 300),
    image: categoryData.image || null,
    svgType: String(categoryData.svgType || 'electronics').slice(0, 40),
  };
  if (isNew) {
    payload.createdAt = serverTimestamp();
  }
  try {
    await setDoc(doc(db, 'categories', id), payload, { merge: true });
    return payload;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCategoryAdmin(categoryId) {
  const path = `categories/${categoryId}`;
  try {
    await deleteDoc(doc(db, 'categories', categoryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveCouponAdmin(couponData) {
  const code = String(couponData.code || '').trim().toUpperCase();
  if (!/^[A-Z0-9_-]{2,32}$/.test(code)) {
    throw new Error('Coupon code must be 2–32 uppercase letters, numbers, hyphens, or underscores.');
  }
  const type = couponData.type === 'free_shipping' ? 'free_shipping' : 'percent';
  const rawVal = Number(couponData.value) || 0;
  const value = type === 'percent' ? Math.min(90, Math.max(1, rawVal)) : 0;

  const path = `coupons/${code}`;
  const payload = {
    code,
    type,
    value,
    minSubtotal: Math.max(0, Number(couponData.minSubtotal) || 0),
    description: String(couponData.description || '').trim().slice(0, 200),
    isActive: couponData.isActive !== false,
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'coupons', code), payload, { merge: true });
    return payload;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCouponAdmin(code) {
  const path = `coupons/${code}`;
  try {
    await deleteDoc(doc(db, 'coupons', code));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveBannerAdmin(bannerData) {
  const id = bannerData.id || `promo-${Date.now()}`;
  const path = `banners/${id}`;
  const payload = {
    id,
    title: String(bannerData.title || '').trim().slice(0, 160),
    subtitle: String(bannerData.subtitle || '').trim().slice(0, 400),
    ctaLabel: String(bannerData.ctaLabel || 'Shop Now').trim().slice(0, 60),
    href: String(bannerData.href || '/shop').trim().slice(0, 200),
    code: String(bannerData.code || '').trim().slice(0, 32),
    isActive: bannerData.isActive !== false,
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'banners', id), payload, { merge: true });
    return payload;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveSettingsAdmin(settingsData) {
  const path = 'settings/store';
  const cleanSettings = {
    dhakaDeliveryFee: Math.min(2000, Math.max(0, Number(settingsData.dhakaDeliveryFee) || 0)),
    outsideDhakaDeliveryFee: Math.min(2000, Math.max(0, Number(settingsData.outsideDhakaDeliveryFee) || 0)),
    freeDeliveryThreshold: Math.max(0, Number(settingsData.freeDeliveryThreshold) || 0),
    codEnabled: settingsData.codEnabled !== false,
    bkashEnabled: settingsData.bkashEnabled !== false,
    nagadEnabled: settingsData.nagadEnabled !== false,
    bankTransferEnabled: settingsData.bankTransferEnabled !== false,
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'settings', 'store'), cleanSettings, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchAllOrdersAdmin() {
  const path = 'orders';
  try {
    const snap = await getDocs(
      query(collection(db, path), orderBy('createdAt', 'desc'), limit(60))
    );
    return snap.docs.map((d) => ({
      ...d.data(),
      id: d.id,
      createdAt: normalizeTimestamp(d.data().createdAt),
    }));
  } catch (error) {
    if (error?.code === 'permission-denied' || error?.code === 'unavailable') {
      handleFirestoreError(error, OperationType.LIST, path);
    }
    try {
      const fallbackSnap = await getDocs(query(collection(db, path), limit(60)));
      return fallbackSnap.docs
        .map((d) => ({
          ...d.data(),
          id: d.id,
          createdAt: normalizeTimestamp(d.data().createdAt),
        }))
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    } catch (innerErr) {
      handleFirestoreError(innerErr, OperationType.LIST, path);
    }
  }
}

export async function updateOrderStatusAdmin(orderId, status, paymentStatus) {
  if (!ALLOWED_ORDER_STATUSES.has(status)) {
    throw new Error('Invalid order status.');
  }
  if (paymentStatus && !ALLOWED_PAYMENT_STATUSES.has(paymentStatus)) {
    throw new Error('Invalid payment status.');
  }
  const path = `orders/${orderId}`;
  const updates = {
    status,
    updatedAt: serverTimestamp(),
  };
  if (paymentStatus) {
    updates.paymentStatus = paymentStatus;
  }
  try {
    await updateDoc(doc(db, 'orders', orderId), updates);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchCustomersAdmin() {
  const path = 'users';
  try {
    const snap = await getDocs(query(collection(db, path), limit(200)));
    return snap.docs
      .map((d) => ({
        ...d.data(),
        uid: d.id,
        createdAt: normalizeTimestamp(d.data().createdAt),
      }))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllFilesAdmin() {
  const path = 'files';
  try {
    const snap = await getDocs(query(collection(db, path), limit(300)));
    return snap.docs
      .map((d) => ({
        ...d.data(),
        id: d.id,
        createdAt: normalizeTimestamp(d.data().createdAt),
      }))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function deleteReviewAdmin(reviewId) {
  const path = `reviews/${reviewId}`;
  try {
    await deleteDoc(doc(db, 'reviews', reviewId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
