import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  where,
} from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { db, functions, handleFirestoreError, OperationType } from '../firebase/firebase';

function normalizeTimestamp(val) {
  if (!val) return new Date().toISOString();
  if (typeof val === 'string') return val;
  if (typeof val?.toDate === 'function') return val.toDate().toISOString();
  return new Date().toISOString();
}

export async function fetchOrderById(orderId) {
  if (!orderId) return null;
  const path = `orders/${orderId}`;
  try {
    const snap = await getDoc(doc(db, 'orders', orderId));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      ...data,
      id: snap.id,
      createdAt: normalizeTimestamp(data.createdAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchOrdersForUser(uid) {
  if (!uid) return [];
  const path = 'orders';
  try {
    const q = query(
      collection(db, path),
      where('userId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(30)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        ...data,
        id: d.id,
        createdAt: normalizeTimestamp(data.createdAt),
      };
    });
  } catch (error) {
    if (error?.code === 'permission-denied' || error?.code === 'unavailable') {
      handleFirestoreError(error, OperationType.LIST, path);
    }
    // Fallback without composite index if index isn't built yet
    try {
      const qFallback = query(collection(db, path), where('userId', '==', uid), limit(30));
      const snap = await getDocs(qFallback);
      return snap.docs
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

export async function createTransactionalOrder({
  uid,
  cartItems,
  customer,
  paymentMethod,
  couponCode,
  paymentReference,
}) {
  if (!uid) {
    return { ok: false, message: 'Sign in is required to place an order.' };
  }

  const createValidatedOrder = httpsCallable(functions, 'createValidatedOrder');
  try {
    const response = await createValidatedOrder({
      items: (cartItems || []).map((entry) => ({
        productId: entry.product.id,
        quantity: entry.quantity,
        size: entry.size || 'Standard',
        color: entry.color || 'Default',
      })),
      customer,
      paymentMethod,
      couponCode: couponCode || null,
      paymentReference: paymentReference || null,
    });

    const payload = response?.data;
    if (!payload?.ok || !payload?.order) {
      return { ok: false, message: 'Order verification did not return a valid confirmation.' };
    }

    return { ok: true, order: payload.order };
  } catch (error) {
    const code = error?.code || '';
    if (
      code === 'functions/not-found' ||
      code === 'functions/unavailable' ||
      code === 'functions/internal'
    ) {
      return {
        ok: false,
        message:
          'Server order verification is unavailable. Deploy Cloud Functions (createValidatedOrder) to Firebase project rubymart-e0c92.',
      };
    }
    return {
      ok: false,
      message: error?.message || 'Unable to verify and place order right now.',
    };
  }
}
