import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut } from 'firebase/auth';
import {
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type { CmsEntries } from '../types/spark';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

export async function signInWithGoogleFirebase() {
  const result = await signInWithPopup(auth, googleProvider);
  const fbUser = result.user;
  if (fbUser && fbUser.email) {
    try {
      const userRef = doc(db, 'users', fbUser.uid);
      const existing = await getDoc(userRef);
      if (!existing.exists()) {
        await setDoc(userRef, {
          uid: fbUser.uid,
          name: (fbUser.displayName || fbUser.email.split('@')[0]).slice(0, 120),
          email: fbUser.email.slice(0, 160),
          role: 'mentor',
          branch: 'South Riding',
          status: 'active',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch {
      // Server sync handles fallback smoothly if user profile already exists or rules differ
    }
  }
  return result.user;
}

export async function signOutFirebase() {
  try {
    await signOut(auth);
  } catch {
    // Ignore if not signed into Firebase
  }
}

export async function readPublicCmsFromFirestore(): Promise<CmsEntries | null> {
  const path = 'site_content/public';
  try {
    const snap = await getDoc(doc(db, 'site_content', 'public'));
    if (!snap.exists()) return null;
    const data = snap.data();
    if (data && typeof data.entries === 'object' && data.entries !== null) {
      return data.entries as CmsEntries;
    }
    return null;
  } catch (error) {
    // Do not throw unhandled error for non-existent initial public doc; log structured error only on permission denial
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.includes('Missing or insufficient permissions')) {
      handleFirestoreError(error, OperationType.GET, path);
    }
    return null;
  }
}

export async function writePublicCmsToFirestore(entries: CmsEntries, updatedBy: string): Promise<void> {
  if (!auth.currentUser) return;
  const path = 'site_content/public';
  try {
    await setDoc(doc(db, 'site_content', 'public'), {
      entries,
      updatedBy: updatedBy.slice(0, 160),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
