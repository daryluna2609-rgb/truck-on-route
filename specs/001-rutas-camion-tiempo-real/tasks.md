# Tasks: Truck on Rute — rutas y camión recolector en tiempo real

**Input**: Design documents from `/specs/001-rutas-camion-tiempo-real/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/

**Tests**: la constitución (Principio VII) exige tests de ETA, proximidad y permisos; se
incluyen para esa lógica.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: puede ejecutarse en paralelo (archivos distintos, sin dependencias)
- **[Story]**: historia de usuario (US1–US6)

---

## Phase 1: Setup

- [X] T001 Crear `firebase.json`, `.firebaserc.example` y `.gitignore` en la raíz
- [X] T002 [P] Inicializar `functions/` (TypeScript, firebase-functions v2, firebase-admin, Vitest) en `functions/package.json`, `functions/tsconfig.json`
- [X] T003 [P] Inicializar `mobile/` con Expo SDK 58 (plantilla TypeScript), expo-dev-client, React Native Firebase, Expo Router, react-native-maps, NetInfo, Vitest en `mobile/package.json`, `mobile/app.json`
- [X] T004 [P] Inicializar `admin/` con Vite + React + TypeScript, Firebase JS SDK, Leaflet, Vitest en `admin/package.json`

## Phase 2: Foundational

- [X] T005 Escribir `firestore.rules` (denegar por defecto; lectura autenticada de colonias/rutas/camiones/recorridos; escritura solo admin; `users/{uid}` solo dueño; `deviceTokens` y `notified` cerrados)
- [X] T006 [P] Escribir `firestore.indexes.json` según data-model.md
- [X] T007 [P] Tipos del modelo en `functions/src/types.ts`, `mobile/src/comun/types.ts`, `admin/src/comun/types.ts`
- [X] T008 [P] `assertAdmin` en `functions/src/auth/assertAdmin.ts` + test `functions/test/assertAdmin.test.ts`
- [X] T009 [P] Utilidades geo (haversine, proyección sobre polilínea, área del municipio) en `functions/src/rutas/geo.ts` + test `functions/test/geo.test.ts`
- [X] T010 [P] Mapeo de errores a mensajes en español en `mobile/src/comun/errores.ts` + test `mobile/src/comun/errores.test.ts`
- [X] T011 [P] Inicialización de Firebase y tema accesible (tamaños, contraste) en `mobile/src/comun/firebase.ts`, `mobile/src/comun/tema.ts`, componentes base en `mobile/src/comun/ui.tsx`
- [X] T012 [P] Indicador de conexión en `mobile/src/comun/useConexion.ts` y `mobile/src/comun/BannerSinConexion.tsx`
- [X] T013 [P] Inicialización de Firebase en el panel en `admin/src/comun/firebase.ts`
- [X] T014 Pruebas de reglas con emulador en `functions/test/rules/firestore.rules.test.ts` (se ejecutan con `npm run test:rules`; requieren Firebase CLI + Java)

**Checkpoint**: base lista.

---

## Phase 3: User Story 3 - Registro e inicio de sesión (P1)

**Goal**: el ciudadano se registra, inicia y cierra sesión; sin sesión no ve nada más.

**Independent Test**: registro → cerrar sesión → iniciar sesión; errores en español.

- [X] T015 [P] [US3] Validación de formulario (correo, contraseña ≥ 8) en `mobile/src/auth/validacion.ts` + test
- [X] T016 [US3] `AuthContext` (sesión persistente, crear `users/{uid}` al registrarse) en `mobile/src/auth/AuthContext.tsx`
- [X] T017 [P] [US3] Pantallas `mobile/src/auth/LoginScreen.tsx` y `mobile/src/auth/RegistroScreen.tsx`
- [X] T018 [US3] Navegación condicionada a sesión (Stack.Protected) en `mobile/src/app/_layout.tsx` y rutas en `mobile/src/app/`

## Phase 4: User Story 1 - Consultar rutas y horarios (P1) 🎯 MVP

**Goal**: lista de rutas activas y detalle con trazo, horario y camión.

**Independent Test**: con sesión, llegar al horario de una colonia en ≤ 3 pasos; sin internet
se ve la última información.

- [X] T019 [P] [US1] Formateo de horario ("Lun, Mié y Vie · 7:00") en `mobile/src/rutas/horario.ts` + test
- [X] T020 [P] [US1] Hooks de datos `useRutas`, `useRuta`, `useColonias`, `useCamion` en `mobile/src/rutas/datos.ts`
- [X] T021 [US1] Pantalla principal en `mobile/src/inicio/InicioScreen.tsx` (acceso a rutas, mi ruta, historial, ajustes)
- [X] T022 [US1] `mobile/src/rutas/RutasScreen.tsx` (lista con colonias y horario)
- [X] T023 [US1] `mobile/src/rutas/RutaDetalleScreen.tsx` (mapa con trazo, horario, camión, colonias)

## Phase 5: User Story 2 - Ver el camión en tiempo real (P1)

**Goal**: marcador del camión en vivo con estado de frescura.

**Independent Test**: simulador enviando ubicaciones → el marcador se mueve; al detenerlo, en
≤ 2 min aparece "Ubicación no actualizada".

- [X] T024 [P] [US2] Validación del payload en `functions/src/ubicacion/payload.ts` + test
- [X] T025 [P] [US2] Token de dispositivo (generar, hash) en `functions/src/camiones/deviceToken.ts` + test
- [X] T026 [US2] `ingestLocation` (HTTPS) en `functions/src/ubicacion/ingestLocation.ts` según contrato
- [X] T027 [P] [US2] Frescura de ubicación (`estadoUbicacion`) en `mobile/src/mapa/frescura.ts` + test
- [X] T028 [US2] Hook `useRecorridoActivo(routeId)` en `mobile/src/rutas/datos.ts` y `EstadoCamion` en `mobile/src/mapa/EstadoCamion.tsx`
- [X] T029 [US2] Mapa en vivo (camión, ruta, colonia del usuario, estado) en `mobile/src/mapa/MapaEnVivo.tsx` integrado en `RutaDetalleScreen`
- [X] T030 [US2] Simulador de dispositivo en `functions/scripts/simulate.ts`

## Phase 6: User Story 4 - Zona, ETA y aviso de proximidad (P2)

**Goal**: elegir colonia, ver ETA y recibir un único aviso por recorrido.

**Independent Test**: recorrido simulado → ETA baja → exactamente un aviso.

- [X] T031 [P] [US4] Cálculo de ETA por colonia en `functions/src/rutas/eta.ts` + test
- [X] T032 [P] [US4] Decisión de aviso (`debeAvisar`) en `functions/src/notificaciones/proximity.ts` + test
- [X] T033 [US4] Envío de avisos con unicidad por `notified/{uid}` en `functions/src/notificaciones/sendProximity.ts`; integrar ETA y avisos en `ingestLocation`
- [X] T034 [US4] Registro de token FCM y permiso de notificaciones en `mobile/src/notificaciones/push.ts`; avisos entrantes en `useAvisosEntrantes.ts` y `background.ts`
- [X] T035 [US4] `mobile/src/notificaciones/AjustesScreen.tsx` (elegir colonia, activar/desactivar avisos)
- [X] T036 [US4] Mostrar ETA de la colonia del usuario en `MapaEnVivo` y "Mi ruta" en inicio

## Phase 7: User Story 5 - Administración (P2)

**Goal**: panel web para rutas, colonias, camiones y recorridos, solo para admin.

**Independent Test**: admin crea ruta y camión, inicia recorrido; un ciudadano es rechazado.

- [X] T037 [P] [US5] Callables `registerTruck`, `regenerateDeviceToken` en `functions/src/camiones/registerTruck.ts`
- [X] T038 [P] [US5] Callables `startTrip`, `endTrip` y programada `closeStaleTrips` en `functions/src/recorridos/`
- [X] T039 [P] [US5] Callable `setAdminRole` en `functions/src/auth/setAdminRole.ts` y script `functions/scripts/set-admin.ts`
- [X] T040 [P] [US5] Validación de formularios admin en `admin/src/comun/validacion.ts` + test
- [X] T041 [US5] Login admin con verificación del claim en `admin/src/auth/`
- [X] T042 [P] [US5] CRUD de colonias en `admin/src/colonias/ColoniasPage.tsx`
- [X] T043 [P] [US5] CRUD de rutas con editor de trazo Leaflet en `admin/src/rutas/`
- [X] T044 [P] [US5] Camiones (registro, token, asignación) en `admin/src/camiones/CamionesPage.tsx`
- [X] T045 [US5] Recorridos y estado operativo en `admin/src/recorridos/RecorridosPage.tsx`
- [X] T046 [US5] Exportar funciones en `functions/src/index.ts`; script `functions/scripts/seed.ts`

## Phase 8: User Story 6 - Historial (P3)

- [X] T047 [US6] `mobile/src/historial/HistorialScreen.tsx` (recorridos finalizados, más reciente primero, estado vacío)

## Phase 8b: MySQL (enmienda de constitución v2.0.0)

**Goal**: replicar los datos del sistema en MySQL para registro e informes, conectando solo desde
Cloud Functions.

**Independent Test**: con los emuladores y MySQL local, iniciar un recorrido y simular el GPS;
`npm run db:check` muestra filas nuevas en `recorridos`, `ubicaciones` y `avisos_enviados`.

- [X] T051 [P] Esquema en `database/mysql/schema.sql`, usuario con permisos mínimos en `database/mysql/usuario-app.sql`, informes en `database/mysql/consultas-ejemplo.sql`
- [X] T052 [P] Mapeo puro Firestore → SQL en `functions/src/mysql/mapeo.ts` + test `functions/test/mysqlMapeo.test.ts`
- [X] T053 Pool `mysql2` con parámetros y secreto `MYSQL_PASSWORD` en `functions/src/mysql/conexion.ts`
- [X] T054 Triggers de réplica en `functions/src/mysql/sincronizar.ts`, exportados en `functions/src/index.ts`
- [X] T055 Script `functions/scripts/mysql.ts` (setup, check, backfill) y ejemplos `functions/.env.example`, `functions/.secret.local.example`

## Phase 9: Polish

- [X] T048 [P] README en la raíz con arquitectura y pasos de `quickstart.md`
- [X] T049 Ejecutar `npm test` y `tsc --noEmit` en los tres proyectos
- [X] T050 Revisar textos visibles: español, sin errores técnicos, ≤ 3 pasos a rutas y camión

---

## Dependencies & Execution Order

- Setup → Foundational → US3 → US1 → US2 → US4; US5 puede ir en paralelo a US1–US4 una vez
  terminada la base (los datos del piloto pueden sembrarse con `seed.ts`). US6 al final.
- `ingestLocation` (T026) se amplía en T033.

## Parallel Example

```text
T024 payload.ts | T025 deviceToken.ts | T027 frescura.ts   (US2, archivos distintos)
T031 eta.ts     | T032 proximity.ts                        (US4)
T042 | T043 | T044                                         (US5, páginas del panel)
```

## Implementation Strategy

1. MVP = Setup + Foundational + US3 + US1 (consultar rutas con sesión).
2. Agregar US2 (tiempo real) y validar con el simulador.
3. US4 (avisos), US5 (panel) y US6 (historial) de forma incremental.
