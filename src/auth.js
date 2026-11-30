import {
  connectAuthEmulator,
  getAuth,
  onAuthStateChanged,
  signOut,
} from "firebase/auth";
import { app, useFirebaseEmulators } from "./firebase.js";

export const auth = getAuth(app);

if (useFirebaseEmulators) {
  connectAuthEmulator(auth, "http://127.0.0.1:9099");
}

export function observeAuth(callback) {
  return onAuthStateChanged(auth, callback);
}

export function endSession() {
  return signOut(auth);
}
