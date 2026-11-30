import { connectFirestoreEmulator, getFirestore } from "firebase/firestore";
import { app, useFirebaseEmulators } from "../firebase.js";

export const db = getFirestore(app);

if (useFirebaseEmulators) {
  connectFirestoreEmulator(db, "127.0.0.1", 8080);
}
