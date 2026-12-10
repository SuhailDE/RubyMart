import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  getRedirectResult,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  updateProfile as updateFirebaseAuthProfile,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase/firebase';

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export const ADMIN_UID = 'Qa2ksHwHWrUHRJ2sGqblZXuf8YA2';
const ADMIN_EMAIL = 'suhail0168@gmail.com';

export async function getAdminAuthorizationStatus(firebaseUser) {
  if (!firebaseUser) {
    return { isAdmin: false, adminClaimVerified: false, adminDocVerified: false };
  }
  const isConfiguredAdminUid = firebaseUser.uid === ADMIN_UID;
  let adminClaimVerified = false;
  let adminDocVerified = false;
  const isVerifiedAdminEmail =
    firebaseUser.email?.toLowerCase() === ADMIN_EMAIL && firebaseUser.emailVerified === true;

  try {
    const tokenResult = await firebaseUser.getIdTokenResult();
    adminClaimVerified = tokenResult?.claims?.admin === true;
  } catch {
    adminClaimVerified = false;
  }

  try {
    const adminSnap = await getDoc(doc(db, 'admins', firebaseUser.uid));
    adminDocVerified = adminSnap.exists();
  } catch {
    adminDocVerified = false;
  }

  return {
    isAdmin: isConfiguredAdminUid || adminClaimVerified || adminDocVerified || isVerifiedAdminEmail,
    adminClaimVerified,
    adminDocVerified,
  };
}

export async function checkIsAdmin(firebaseUser) {
  const status = await getAdminAuthorizationStatus(firebaseUser);
  return status.isAdmin;
}

const pendingProfilePromises = new Map();

export async function ensureUserProfile(firebaseUser, extra = {}) {
  if (!firebaseUser) return null;
  const uid = firebaseUser.uid;
  if (pendingProfilePromises.has(uid)) {
    return pendingProfilePromises.get(uid);
  }

  const task = (async () => {
    const userPath = `users/${uid}`;
    const userRef = doc(db, 'users', uid);

    let profileData = null;
    let profileSyncError = null;
    try {
      const snap = await getDoc(userRef);
      if (snap.exists()) {
        profileData = snap.data();
      } else {
        const newProfile = {
          uid,
          email: (firebaseUser.email || '').toLowerCase(),
          displayName: extra.displayName || firebaseUser.displayName || 'Ruby Mart Customer',
          role: 'customer', // Strictly enforced: customers cannot assign themselves admin
          phone: extra.phone || '',
          division: extra.division || 'Dhaka',
          district: extra.district || 'Dhaka',
          area: extra.area || '',
          address: extra.address || '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        await setDoc(userRef, newProfile);
        profileData = {
          ...newProfile,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
      }
    } catch (error) {
      if (error?.code === 'permission-denied') {
        profileSyncError = 'Firestore profile write was blocked by deployed security rules.';
        console.warn('Firestore profile sync blocked by rules:', error?.message);
        profileData = {
          uid,
          email: firebaseUser.email || '',
          displayName: extra.displayName || firebaseUser.displayName || 'Customer',
          role: 'customer',
          phone: '',
          division: 'Dhaka',
          district: 'Dhaka',
          area: '',
          address: '',
        };
      } else {
        handleFirestoreError(error, OperationType.WRITE, userPath);
      }
    }

    const adminStatus = await getAdminAuthorizationStatus(firebaseUser);
    return {
      ...profileData,
      uid,
      email: firebaseUser.email || profileData?.email || '',
      displayName: profileData?.displayName || firebaseUser.displayName || 'Customer',
      emailVerified: firebaseUser.emailVerified,
      isAdmin: adminStatus.isAdmin,
      adminClaimVerified: adminStatus.adminClaimVerified,
      adminDocVerified: adminStatus.adminDocVerified,
      role: adminStatus.isAdmin ? 'admin' : 'customer',
      profileSyncError,
    };
  })();

  pendingProfilePromises.set(uid, task);
  try {
    return await task;
  } finally {
    pendingProfilePromises.delete(uid);
  }
}

export async function consumeGoogleRedirectResult() {
  try {
    const result = await getRedirectResult(auth);
    if (result?.user) {
      return ensureUserProfile(result.user);
    }
    return null;
  } catch (error) {
    console.warn('Google redirect sign-in error:', error?.code || error?.message);
    throw error;
  }
}

export async function registerWithEmail({ name, email, password }) {
  const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
  await updateFirebaseAuthProfile(credential.user, { displayName: name.trim() });
  return ensureUserProfile(credential.user, { displayName: name.trim() });
}

export async function loginWithEmail({ email, password }) {
  const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
  return ensureUserProfile(credential.user);
}

export async function loginWithGoogle() {
  try {
    const credential = await signInWithPopup(auth, googleProvider);
    return ensureUserProfile(credential.user);
  } catch (error) {
    const code = error?.code || '';
    if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') {
      await signInWithRedirect(auth, googleProvider);
      return { redirecting: true };
    }
    throw error;
  }
}

export async function resetPasswordEmail(email) {
  await sendPasswordResetEmail(auth, email.trim());
}

export async function logoutFirebase() {
  await signOut(auth);
}

export async function updateCustomerProfile(uid, updates) {
  if (!auth.currentUser || auth.currentUser.uid !== uid) {
    throw new Error('Authentication session mismatch. Sign in again to update your profile.');
  }

  const safeUpdates = {
    displayName: String(updates.displayName || '').trim().slice(0, 120),
    phone: String(updates.phone || '').trim().slice(0, 24),
    division: String(updates.division || 'Dhaka').trim().slice(0, 40),
    district: String(updates.district || 'Dhaka').trim().slice(0, 60),
    area: String(updates.area || '').trim().slice(0, 80),
    address: String(updates.address || '').trim().slice(0, 300),
    updatedAt: serverTimestamp(),
  };

  try {
    await updateDoc(doc(db, 'users', uid), safeUpdates);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
  return safeUpdates;
}

export async function sendCurrentUserVerificationEmail() {
  if (!auth.currentUser) {
    throw new Error('Sign in first to send a verification email.');
  }
  await sendEmailVerification(auth.currentUser);
}

export async function reloadCurrentUserProfile() {
  if (!auth.currentUser) return null;
  await auth.currentUser.reload();
  await auth.currentUser.getIdToken(true);
  return ensureUserProfile(auth.currentUser);
}

export function subscribeToAuthChanges(callback) {
  return onAuthStateChanged(auth, callback);
}
