import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
} from 'firebase/firestore';
import {
  auth,
  db,
  handleFirestoreError,
  isFirebaseConfigured,
  OperationType,
} from '../firebase/firebase';

const DEFAULT_STORE_SETTINGS = {
  dhakaDeliveryFee: 70,
  outsideDhakaDeliveryFee: 130,
  freeDeliveryThreshold: 3000,
  codEnabled: true,
  bkashEnabled: true,
  nagadEnabled: true,
  bankTransferEnabled: true,
};

function normalizeTimestamp(val) {
  if (!val) return new Date().toISOString();
  if (typeof val === 'string') return val;
  if (typeof val?.toDate === 'function') return val.toDate().toISOString();
  return new Date().toISOString();
}

export async function fetchStoreCatalog() {
  if (!isFirebaseConfigured) {
    return {
      categories: [],
      products: [],
      reviews: [],
      coupons: [],
      banners: [],
      settings: DEFAULT_STORE_SETTINGS,
      seededInFirestore: false,
      firestoreError: 'Firebase configuration is missing.',
    };
  }

  try {
    const fetchProductsSafe = async () => {
      try {
        return await getDocs(query(collection(db, 'products'), orderBy('createdAt', 'desc'), limit(80)));
      } catch (err) {
        if (err?.code === 'permission-denied' || err?.code === 'unavailable') {
          throw err;
        }
        return await getDocs(query(collection(db, 'products'), limit(80)));
      }
    };

    const fetchReviewsSafe = async () => {
      try {
        return await getDocs(query(collection(db, 'reviews'), orderBy('createdAt', 'desc'), limit(40)));
      } catch (err) {
        if (err?.code === 'permission-denied' || err?.code === 'unavailable') {
          throw err;
        }
        return await getDocs(query(collection(db, 'reviews'), limit(40)));
      }
    };

    const [catSnap, prodSnap, revSnap, couponSnap, bannerSnap, settingsSnap] = await Promise.all([
      getDocs(query(collection(db, 'categories'), limit(30))),
      fetchProductsSafe(),
      fetchReviewsSafe(),
      getDocs(query(collection(db, 'coupons'), limit(20))),
      getDocs(query(collection(db, 'banners'), limit(10))),
      getDoc(doc(db, 'settings', 'store')),
    ]);

    const products = prodSnap.docs
      .map((d) => {
        const data = d.data();
        return { ...data, id: d.id, createdAt: normalizeTimestamp(data.createdAt) };
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    const categories = catSnap.docs.map((d) => ({ ...d.data(), id: d.id }));
    const reviews = revSnap.docs
      .map((d) => {
        const data = d.data();
        return { ...data, id: d.id, createdAt: normalizeTimestamp(data.createdAt) };
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    const coupons = couponSnap.docs.map((d) => ({ ...d.data(), code: d.id }));
    const banners = bannerSnap.docs.map((d) => ({ ...d.data(), id: d.id }));
    const settings = settingsSnap.exists() ? settingsSnap.data() : DEFAULT_STORE_SETTINGS;

    return {
      categories,
      products,
      reviews,
      coupons,
      banners,
      settings,
      seededInFirestore: products.length > 0 || categories.length > 0,
      firestoreError: null,
    };
  } catch (error) {
    const errorDetail = error?.code
      ? `${error.code}: ${error.message || 'Firestore request failed'}`
      : error?.message || 'Unable to load catalog from Firestore.';
    console.error('Firestore catalog load failed:', errorDetail);
    return {
      categories: [],
      products: [],
      reviews: [],
      coupons: [],
      banners: [],
      settings: DEFAULT_STORE_SETTINGS,
      seededInFirestore: false,
      firestoreError: errorDetail,
    };
  }
}

export async function createProductReviewInFirestore({
  product,
  userId,
  author,
  location,
  rating,
  title,
  comment,
}) {
  if (!auth.currentUser || auth.currentUser.uid !== userId) {
    throw new Error('Authentication session mismatch. Please sign in again.');
  }

  const path = 'reviews';
  const reviewPayload = {
    id: `rev-${Date.now()}`,
    productId: product.id,
    userId: auth.currentUser.uid,
    author: author.trim().slice(0, 100),
    location: (location || 'Bangladesh').trim().slice(0, 100),
    rating: Math.min(5, Math.max(1, Number(rating) || 5)),
    title: title.trim().slice(0, 140),
    comment: comment.trim().slice(0, 1200),
    verified: true,
    createdAt: serverTimestamp(),
  };

  try {
    const docRef = await addDoc(collection(db, path), reviewPayload);
    return {
      ...reviewPayload,
      id: docRef.id,
      createdAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}
