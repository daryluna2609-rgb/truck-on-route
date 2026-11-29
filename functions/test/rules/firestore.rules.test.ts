// Requiere el emulador de Firestore: `npm run test:rules` (Firebase CLI + Java).
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
import { doc, getDoc, setDoc, updateDoc } from "firebase/firestore";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, beforeEach, describe, it } from "vitest";

let env: RulesTestEnvironment;

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: "demo-truck-on-rute",
    firestore: {
      rules: readFileSync(new URL("../../../firestore.rules", import.meta.url), "utf8"),
    },
  });
});

afterAll(() => env.cleanup());

beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, "routes/r1"), { name: "Centro", active: true });
    await setDoc(doc(db, "trucks/t1"), { name: "Camión 1", activeTripId: null });
    await setDoc(doc(db, "trips/trip1"), { status: "active" });
    await setDoc(doc(db, "trips/trip1/locations/l1"), { lat: 20.17, lng: -98.05 });
    await setDoc(doc(db, "trips/trip1/notified/ana"), { coloniaId: "c1" });
    await setDoc(doc(db, "users/beto"), { coloniaId: "c1", notificationsEnabled: true });
    await setDoc(doc(db, "deviceTokens/abc"), { truckId: "t1" });
  });
});

const ciudadano = () => env.authenticatedContext("ana").firestore();
const admin = () => env.authenticatedContext("admin1", { admin: true }).firestore();
const anonimo = () => env.unauthenticatedContext().firestore();

describe("ciudadano", () => {
  it("lee rutas y recorridos con sesión", async () => {
    await assertSucceeds(getDoc(doc(ciudadano(), "routes/r1")));
    await assertSucceeds(getDoc(doc(ciudadano(), "trips/trip1")));
  });

  it("no puede crear ni editar rutas, camiones o recorridos", async () => {
    await assertFails(setDoc(doc(ciudadano(), "routes/r2"), { name: "X" }));
    await assertFails(updateDoc(doc(ciudadano(), "trucks/t1"), { name: "Y" }));
    await assertFails(updateDoc(doc(ciudadano(), "trips/trip1"), { status: "finished" }));
  });

  it("administra su propio perfil pero no el de otros", async () => {
    await assertSucceeds(
      setDoc(doc(ciudadano(), "users/ana"), { coloniaId: "c1", notificationsEnabled: true, fcmTokens: [] }),
    );
    await assertFails(getDoc(doc(ciudadano(), "users/beto")));
    await assertFails(updateDoc(doc(ciudadano(), "users/beto"), { notificationsEnabled: false }));
  });

  it("no puede agregarse campos como un rol en su perfil", async () => {
    await assertFails(setDoc(doc(ciudadano(), "users/ana"), { coloniaId: "c1", admin: true }));
  });

  it("no lee ubicaciones históricas, avisos enviados ni tokens de dispositivo", async () => {
    await assertFails(getDoc(doc(ciudadano(), "trips/trip1/locations/l1")));
    await assertFails(getDoc(doc(ciudadano(), "trips/trip1/notified/ana")));
    await assertFails(getDoc(doc(ciudadano(), "deviceTokens/abc")));
  });
});

describe("sin sesión", () => {
  it("no lee nada", async () => {
    await assertFails(getDoc(doc(anonimo(), "routes/r1")));
    await assertFails(getDoc(doc(anonimo(), "trips/trip1")));
  });
});

describe("administrador", () => {
  it("crea y edita rutas y colonias", async () => {
    await assertSucceeds(setDoc(doc(admin(), "routes/r2"), { name: "Norte", active: true }));
    await assertSucceeds(setDoc(doc(admin(), "colonias/c9"), { name: "Nueva", active: true }));
  });

  it("asigna ruta a un camión pero no toca su recorrido activo", async () => {
    await assertSucceeds(updateDoc(doc(admin(), "trucks/t1"), { routeId: "r1" }));
    await assertFails(updateDoc(doc(admin(), "trucks/t1"), { activeTripId: "falso" }));
  });

  it("lee ubicaciones históricas pero no escribe recorridos ni tokens", async () => {
    await assertSucceeds(getDoc(doc(admin(), "trips/trip1/locations/l1")));
    await assertFails(updateDoc(doc(admin(), "trips/trip1"), { status: "finished" }));
    await assertFails(getDoc(doc(admin(), "deviceTokens/abc")));
  });
});
