import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase/firebase';

export async function fetchUserCart(uid) {
  const path = `carts/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'carts', uid));
    if (!snap.exists()) return [];
    const data = snap.data();
    return Array.isArray(data.items) ? data.items : [];
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveUserCart(uid, items) {
  const path = `carts/${uid}`;
  const cleanItems = (items || []).slice(0, 50).map((item) => ({
    key: item.key,
    productId: item.productId,
    size: item.size || 'Standard',
    color: item.color || 'Default',
    quantity: Math.max(1, Number(item.quantity) || 1),
  }));

  try {
    await setDoc(doc(db, 'carts', uid), {
      userId: uid,
      items: cleanItems,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function mergeCartItems(guestItems = [], remoteItems = []) {
  const mergedMap = new Map();
  for (const item of [...remoteItems, ...guestItems]) {
    if (!item?.key || !item?.productId) continue;
    const existing = mergedMap.get(item.key);
    if (existing) {
      mergedMap.set(item.key, {
        ...existing,
        quantity: existing.quantity + (Number(item.quantity) || 1),
      });
    } else {
      mergedMap.set(item.key, { ...item, quantity: Number(item.quantity) || 1 });
    }
  }
  return Array.from(mergedMap.values()).slice(0, 50);
}

export async function fetchUserWishlist(uid) {
  const path = `wishlists/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'wishlists', uid));
    if (!snap.exists()) return [];
    const data = snap.data();
    return Array.isArray(data.productIds) ? data.productIds : [];
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveUserWishlist(uid, productIds) {
  const path = `wishlists/${uid}`;
  try {
    await setDoc(doc(db, 'wishlists', uid), {
      userId: uid,
      productIds: Array.from(new Set(productIds || [])).slice(0, 100),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
