import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { deleteObject, getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { auth, db, handleFirestoreError, OperationType, storage } from '../firebase/firebase';

const ALLOWED_USER_FILE_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'application/pdf',
  'text/plain',
  'text/csv',
]);
const MAX_USER_FILE_BYTES = 10 * 1024 * 1024;

function normalizeTimestamp(val) {
  if (!val) return new Date().toISOString();
  if (typeof val === 'string') return val;
  if (typeof val?.toDate === 'function') return val.toDate().toISOString();
  return new Date().toISOString();
}

export async function fetchUserFiles(uid) {
  if (!uid) return [];
  const path = 'files';
  try {
    const q = query(collection(db, path), where('userId', '==', uid), limit(100));
    const snap = await getDocs(q);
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

export async function uploadUserFile(uid, file) {
  if (!auth.currentUser || auth.currentUser.uid !== uid) {
    throw new Error('Authentication session mismatch. Please sign in again.');
  }
  if (!file) {
    throw new Error('Select a file to upload.');
  }
  if (!ALLOWED_USER_FILE_TYPES.has(file.type)) {
    throw new Error('Only JPEG, PNG, WebP, GIF, PDF, TXT, or CSV files are permitted.');
  }
  if (file.size <= 0 || file.size >= MAX_USER_FILE_BYTES) {
    throw new Error('File must be smaller than 10 MB.');
  }

  const fileId = `file-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const storagePath = `users/${uid}/${Date.now()}_${safeName}`;
  const storageRef = ref(storage, storagePath);

  const snapshot = await uploadBytes(storageRef, file, {
    contentType: file.type,
  });
  const downloadUrl = await getDownloadURL(snapshot.ref);

  const record = {
    id: fileId,
    userId: uid,
    fileName: file.name.slice(0, 200),
    storagePath,
    downloadUrl,
    contentType: file.type.slice(0, 120),
    sizeBytes: Math.floor(file.size),
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'files', fileId), record);
    return {
      ...record,
      createdAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `files/${fileId}`);
  }
}

export async function deleteUserFile(fileRecord) {
  if (!fileRecord?.id) return;
  const path = `files/${fileRecord.id}`;
  try {
    await deleteDoc(doc(db, 'files', fileRecord.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
  if (fileRecord.storagePath) {
    try {
      await deleteObject(ref(storage, fileRecord.storagePath));
    } catch {
      // Ignore missing Storage object after Firestore metadata deletion
    }
  }
}
