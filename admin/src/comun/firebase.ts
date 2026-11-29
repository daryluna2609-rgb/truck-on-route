import { initializeApp } from "firebase/app";
import { connectAuthEmulator, getAuth } from "firebase/auth";
import { connectFirestoreEmulator, getFirestore } from "firebase/firestore";
import { connectFunctionsEmulator, getFunctions, httpsCallable } from "firebase/functions";

const env = import.meta.env;

const app = initializeApp({
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID ?? "demo-truck-on-rute",
  appId: env.VITE_FIREBASE_APP_ID,
});

export const auth = getAuth(app);
export const db = getFirestore(app);
const functions = getFunctions(app, "us-central1");

if (env.VITE_USE_EMULATORS === "1") {
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  connectFirestoreEmulator(db, "127.0.0.1", 8080);
  connectFunctionsEmulator(functions, "127.0.0.1", 5001);
}

// Contrato: specs/001-rutas-camion-tiempo-real/contracts/callable-functions.md
export const callables = {
  registerTruck: httpsCallable<{ name: string; plate: string }, { truckId: string; deviceToken: string }>(
    functions,
    "registerTruck",
  ),
  regenerateDeviceToken: httpsCallable<{ truckId: string }, { deviceToken: string }>(
    functions,
    "regenerateDeviceToken",
  ),
  startTrip: httpsCallable<{ truckId: string }, { tripId: string }>(functions, "startTrip"),
  endTrip: httpsCallable<{ tripId: string }, { ok: true }>(functions, "endTrip"),
  setAdminRole: httpsCallable<{ email: string; admin: boolean }, { ok: true }>(functions, "setAdminRole"),
};
