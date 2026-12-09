import { initializeApp, getApps } from "firebase/app";
import { getAuth, signInAnonymously } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import {FIREBASE_SETUP_MESSAGE,friendlyError} from "./utils/friendlyError";

const firebaseConfig = {
  apiKey: process.env.REACT_APP_FIREBASE_API_KEY,
  authDomain: process.env.REACT_APP_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.REACT_APP_FIREBASE_PROJECT_ID,
  storageBucket: process.env.REACT_APP_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.REACT_APP_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.REACT_APP_FIREBASE_APP_ID,
};

// ✅ Debug (nur im Dev-Mode). Zeigt dir 100% was wirklich ankommt.
if (process.env.NODE_ENV !== "production") {
  // Key nicht komplett ausgeben (reicht zum Prüfen)
  const key = firebaseConfig.apiKey || "";
  const maskedKey = key ? `${key.slice(0, 6)}...${key.slice(-4)}` : "(missing)";

  // eslint-disable-next-line no-console
  console.log("[Firebase] ENV CHECK", {
    apiKey: maskedKey,
    authDomain: firebaseConfig.authDomain || "(missing)",
    projectId: firebaseConfig.projectId || "(missing)",
    storageBucket: firebaseConfig.storageBucket || "(missing)",
    messagingSenderId: firebaseConfig.messagingSenderId || "(missing)",
    appId: firebaseConfig.appId ? `${String(firebaseConfig.appId).slice(0, 10)}...` : "(missing)",
    origin: typeof window !== "undefined" ? window.location.origin : "(no-window)",
  });
}

export const hasConfig = !!firebaseConfig.apiKey && !!firebaseConfig.projectId;

export const app = hasConfig
  ? (getApps().length ? getApps()[0] : initializeApp(firebaseConfig))
  : null;

export const auth = app ? getAuth(app) : null;
export const db = app ? getFirestore(app) : null;

/**
 * Stellt sicher, dass Firebase bereit ist und die Config geladen wurde.
 */
export function assertFirebaseReady() {
  if (!hasConfig || !app || !db || !auth) {
    throw new Error(FIREBASE_SETUP_MESSAGE);
  }
}

/**
 * Stellt sicher, dass ein Auth-User existiert (Anonymous).
 * WICHTIG: In Firebase Console muss 'Authentication -> Anonymous' aktiviert sein.
 */
let authPending=null;
export async function ensureAnonAuth() {
 assertFirebaseReady();
 if(auth.currentUser)return auth.currentUser;
 if(!authPending)authPending=(async()=>{
   try{await auth.authStateReady();return auth.currentUser||(await signInAnonymously(auth)).user;}
   catch(err){console.warn("[Firebase] Anmeldung",err);throw new Error(friendlyError(err,"Die Online-Anmeldung ist fehlgeschlagen."));}
   finally{authPending=null;}
 })();
 return authPending;
}
