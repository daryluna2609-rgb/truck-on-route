# Truck on Rute

Sistema para que los habitantes de Huauchinango, Puebla, consulten las rutas del camión de la
basura, vean el camión en tiempo real y reciban un aviso cuando esté cerca de su colonia.

- Especificación, plan y tareas: [`specs/001-rutas-camion-tiempo-real/`](specs/001-rutas-camion-tiempo-real/)
- Reglas del proyecto: [`.specify/memory/constitution.md`](.specify/memory/constitution.md) (v2.0.0)

## Arquitectura

```text
 GPS (ESP32+GSM) ──POST /ingestLocation──►  Cloud Functions  ──triggers──►  MySQL 8
                                             │  ETA, avisos (FCM)            (registro e informes)
                                             ▼
 App móvil (Expo) ◄──tiempo real──  Cloud Firestore  ◄──reglas──  Panel web (React)
```

| Carpeta | Qué es |
|---|---|
| `mobile/` | App del ciudadano: Expo SDK 58, Expo Router, mapa Leaflet/OpenStreetMap en un WebView (sin API key); usa la API de `web/` (MySQL) y avisos con Expo Push |
| `web/` | Servidor Express + panel web del administrador; también es la API de la app móvil (MySQL) |
| `admin/` | Panel de administración: Vite + React, Firebase JS SDK, Leaflet/OpenStreetMap |
| `functions/` | Backend: ingesta GPS, ETA, avisos, recorridos, roles y réplica a MySQL |
| `database/mysql/` | Esquema MySQL, usuario de la app y consultas de ejemplo |
| `firestore.rules` | Seguridad: lectura con sesión, escritura solo admin, perfiles privados |

Solo las Cloud Functions se conectan a MySQL; la app, el panel y el GPS nunca reciben sus
credenciales.

## Puesta en marcha (desarrollo)

Requisitos: Node 20+, MySQL 8, Firebase CLI (`npm i -g firebase-tools`) y Java 17+ para los
emuladores, Android Studio para la app.

```bash
# 1. MySQL local
cd functions
cp .env.example .env.local
cp .secret.local.example .secret.local   # poner MYSQL_ADMIN_PASSWORD (root) y MYSQL_PASSWORD (nueva)
npm install
npm run db:setup                         # crea base, tablas y usuario truck_app
npm run db:check                         # prueba la conexión

# 2. Emuladores de Firebase (desde la raíz)
firebase emulators:start --project demo-truck-on-rute

# 3. Datos de ejemplo (otra terminal)
cd functions
FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099 npm run seed
npm run db:backfill                      # (opcional) copia a MySQL lo que ya existía

# 4. Panel web
cd admin && cp .env.example .env.local && npm install && npm run dev
#    entrar con admin@truckonrute.test / admin1234 e iniciar el recorrido del Camión 1

# 5. Simular el GPS del camión
cd functions && npm run simulate -- <token impreso por seed>

```

La app móvil (`mobile/`) ya no usa Firebase: habla con el servidor `web/` (ver la sección
siguiente).

Los datos de `functions/scripts/datosEjemplo.ts` son de ejemplo: hay que reemplazarlos por las
rutas y colonias reales del piloto.

## Página web conectada directo a MySQL (`web/`)

Panel web del administrador y API de la app del ciudadano que **no necesita Firebase**: un servidor
Express lee y escribe en MySQL. Es una excepción a la regla 3 elegida para poder usar el sistema
sin emuladores. Los avisos al vecino salen por Expo Push hacia la app móvil.

```bash
cd web
npm install
npm run db:setup     # tablas (schema.sql + web.sql), usuario truck_app y datos de ejemplo
npm start            # http://localhost:3000
npm run simular      # (otra terminal) GPS del Camión 1; antes inicia su recorrido en Admin → Recorridos
```

Usa `functions/.env.local` y `functions/.secret.local` (o `web/.env`, ver `web/.env.example`).
Panel web (solo administradores): `admin@truckonrute.test / admin1234`. App móvil: `vecino@truckonrute.test / vecino1234`.
El GPS real envía `POST /api/gps/ubicacion` con `Authorization: Bearer <token del camión>`.

### App móvil contra este servidor

```bash
cd mobile
cp .env.example .env.local   # opcional: EXPO_PUBLIC_API_URL
npm install
npx expo run:android         # development build (los avisos push no funcionan en Expo Go)
```

Sin `EXPO_PUBLIC_API_URL`, la app busca el servidor en el puerto 3000 de la PC que corre Expo:
el teléfono debe estar en la misma red Wi-Fi. Los avisos llegan por Expo Push y además quedan en
MySQL, así que la app los muestra aunque la notificación no llegue.

## Pruebas

```bash
cd functions && npm test         # geo, ETA, proximidad, payload, permisos, mapeo a MySQL
cd functions && npm run test:rules   # reglas de Firestore (emulador)
cd mobile && npm test            # frescura de ubicación, horarios, errores, validación
cd admin && npm test             # validación de formularios, estado operativo, errores
```

## Producción

1. Proyecto de Firebase en plan Blaze; `cp .firebaserc.example .firebaserc` con su id.
2. Apps Android/iOS en Firebase: `mobile/google-services.json` y `mobile/GoogleService-Info.plist`
   (no se suben al repositorio). Para iOS, subir la llave APNs a Cloud Messaging.
3. MySQL administrado (p. ej. Cloud SQL for MySQL): ejecutar `database/mysql/schema.sql` y
   `usuario-app.sql`; configurar `functions/.env.<id-del-proyecto>` (`MYSQL_SOCKET` para Cloud
   SQL) y `firebase functions:secrets:set MYSQL_PASSWORD`.
4. `firebase deploy --only firestore,functions`.
5. Primer administrador: registrarse en la app y ejecutar
   `GOOGLE_APPLICATION_CREDENTIALS=service-account.json npm run set-admin -- correo@dominio`
   (los siguientes se agregan desde el panel).
6. Cada camión se registra en el panel; el token que se muestra una vez se configura en su
   dispositivo GPS (contrato en `specs/.../contracts/ingest-location.md`).
7. Builds de la app con EAS: `npx eas-cli@latest build --platform all`.
