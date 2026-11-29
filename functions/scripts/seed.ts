// Siembra datos de ejemplo en los EMULADORES: npm run seed
// Requiere FIRESTORE_EMULATOR_HOST y FIREBASE_AUTH_EMULATOR_HOST para no tocar producción.
if (!process.env.FIRESTORE_EMULATOR_HOST || !process.env.FIREBASE_AUTH_EMULATOR_HOST) {
  console.error(
    "Este script solo corre contra los emuladores. Define FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 " +
      "y FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099.",
  );
  process.exit(1);
}
process.env.GCLOUD_PROJECT ??= "demo-truck-on-rute";

const { FieldValue } = await import("firebase-admin/firestore");
const { auth, db } = await import("../src/firebase.js");
const { emitirToken } = await import("../src/camiones/registerTruck.js");
const { COLONIAS_EJEMPLO, RUTA_EJEMPLO } = await import("./datosEjemplo.js");

const ADMIN = { email: "admin@truckonrute.test", password: "admin1234" };

const admin = await auth.getUserByEmail(ADMIN.email).catch(() => auth.createUser(ADMIN));
await auth.setCustomUserClaims(admin.uid, { admin: true });

const batch = db.batch();
for (const { id, ...c } of COLONIAS_EJEMPLO) {
  batch.set(db.doc(`colonias/${id}`), { ...c, active: true });
}
const { id: routeId, ...ruta } = RUTA_EJEMPLO;
batch.set(db.doc(`routes/${routeId}`), {
  ...ruta,
  truckId: "camion-1",
  active: true,
  updatedAt: FieldValue.serverTimestamp(),
});
batch.set(db.doc("trucks/camion-1"), {
  name: "Camión 1",
  plate: "ABC-123-A",
  routeId,
  activeTripId: null,
  lastSeenAt: null,
  active: true,
});
await batch.commit();

const token = await emitirToken("camion-1");
console.log(`Administrador: ${ADMIN.email} / ${ADMIN.password}`);
console.log(`Token del dispositivo de camion-1: ${token}`);
console.log(`Simular: npm run simulate -- ${token}`);
