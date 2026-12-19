import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type Auth,
} from 'firebase/auth';
import {
  doc,
  getDocFromServer,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  type Firestore,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

/**
 * Konfigurasi Firebase Cloud Firestore & Auth.
 * Secara default membaca dari `firebase-applet-config.json` yang sudah diprovision.
 * Jika Anda memindahkan proyek ke Firebase Console pribadi, cukup ganti isi
 * `firebase-applet-config.json` (atau gunakan variabel environment VITE_FIREBASE_*).
 */
export interface AppFirebaseConfig {
  projectId: string;
  appId: string;
  apiKey: string;
  authDomain: string;
  firestoreDatabaseId?: string;
  storageBucket?: string;
  messagingSenderId?: string;
}

const resolvedConfig: AppFirebaseConfig = {
  projectId:
    import.meta.env.VITE_FIREBASE_PROJECT_ID || firebaseConfig.projectId || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || firebaseConfig.appId || '',
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || firebaseConfig.apiKey || '',
  authDomain:
    import.meta.env.VITE_FIREBASE_AUTH_DOMAIN ||
    firebaseConfig.authDomain ||
    '',
  firestoreDatabaseId:
    import.meta.env.VITE_FIREBASE_DATABASE_ID ||
    firebaseConfig.firestoreDatabaseId ||
    '(default)',
  storageBucket:
    import.meta.env.VITE_FIREBASE_STORAGE_BUCKET ||
    firebaseConfig.storageBucket ||
    '',
  messagingSenderId:
    import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID ||
    firebaseConfig.messagingSenderId ||
    '',
};

export const isFirebaseConfigured = Boolean(
  resolvedConfig.apiKey &&
    resolvedConfig.projectId &&
    resolvedConfig.appId &&
    !resolvedConfig.apiKey.includes('YOUR_') &&
    !resolvedConfig.projectId.includes('remixed-project-id')
);

let app: FirebaseApp | null = null;
let dbInstance: Firestore | null = null;
let authInstance: Auth | null = null;

if (isFirebaseConfigured) {
  try {
    app = getApps().length > 0 ? getApps()[0] : initializeApp(resolvedConfig);
    dbInstance = initializeFirestore(
      app,
      {
        localCache: persistentLocalCache({
          tabManager: persistentMultipleTabManager(),
        }),
      },
      resolvedConfig.firestoreDatabaseId
    );
    authInstance = getAuth(app);
  } catch (err) {
    console.error('Gagal menginisialisasi Firebase:', err);
  }
}

export const db = dbInstance;
export const auth = authInstance;
export const activeFirebaseProjectId = resolvedConfig.projectId;
export const activeFirestoreDatabaseId =
  resolvedConfig.firestoreDatabaseId || '(default)';

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export async function signInWithGoogle() {
  if (!auth) {
    throw new Error('Firebase Auth belum terkonfigurasi.');
  }
  return signInWithPopup(auth, googleProvider);
}

export async function signOutAccount() {
  if (!auth) return;
  await signOut(auth);
}

export async function testFirestoreConnection(): Promise<boolean> {
  if (!db) return false;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error) {
      if (error.message.includes('the client is offline')) {
        console.error(
          'Koneksi Firebase offline. Periksa konfigurasi Firebase atau jaringan Anda.'
        );
        return false;
      }
      // permission-denied means the server IS reachable and security rules responded
      if (error.message.toLowerCase().includes('permission')) {
        return true;
      }
    }
    return false;
  }
}
