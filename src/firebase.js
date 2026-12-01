import { initializeApp } from "firebase/app";

export const useFirebaseEmulators =
  import.meta.env.DEV && import.meta.env.MODE === "emulator";

export const googleSignInEnabled =
  useFirebaseEmulators ||
  import.meta.env.VITE_FIREBASE_GOOGLE_SIGN_IN === "true";

const webConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

const config = useFirebaseEmulators
  ? {
      apiKey: "demo-roletrail",
      authDomain: "localhost",
      projectId: "demo-roletrail",
      appId: "demo-roletrail",
    }
  : webConfig;

export const firebaseConfigured = Object.values(config).every(Boolean);

export const app = firebaseConfigured ? initializeApp(config) : null;
