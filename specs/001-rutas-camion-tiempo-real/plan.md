# Implementation Plan: Truck on Rute — rutas y camión recolector en tiempo real

**Branch**: `001-rutas-camion-tiempo-real` | **Date**: 2026-10-22 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/001-rutas-camion-tiempo-real/spec.md`

## Summary

App móvil (Android e iOS) para que ciudadanos con sesión consulten rutas, vean el camión en
tiempo real con ETA a su colonia y reciban un aviso único por recorrido; panel web para
administradores; backend 100 % Firebase. Los dispositivos GPS envían su ubicación a una Cloud
Function HTTPS autenticada por token de dispositivo; esa función guarda la ubicación, recalcula
ETA por colonia y decide los avisos (FCM). La app solo lee Firestore en tiempo real.

## Technical Context

**Language/Version**: TypeScript 5.x (estricto) en los tres proyectos; Node.js 22 en Functions

**Primary Dependencies**: Expo SDK 58 + expo-dev-client, Expo Router (sobre React Navigation),
React Native Firebase (app, auth, firestore, messaging), react-native-maps; React + Vite +
Firebase JS SDK + Leaflet en el panel; firebase-functions v2 + firebase-admin + mysql2

**Storage**: Cloud Firestore (tiempo real) + MySQL 8 (registro relacional, replicado desde Cloud
Functions; ver [data-model.md](data-model.md) y research R11)

**Testing**: Vitest (lógica pura en los tres proyectos); `@firebase/rules-unit-testing` con el
emulador para las reglas

**Target Platform**: Android 8+ (prioridad) e iOS 15+; panel en navegadores modernos de
escritorio; Cloud Functions 2ª gen.

**Project Type**: mobile-app + web admin + serverless backend

**Performance Goals**: posición visible con < 1 min de antigüedad; aviso antes del paso del
camión en ≥ 95 % de los recorridos

**Constraints**: dentro de cuotas gratuitas de Firebase/mapas para el piloto; sin servidores
propios; interfaz en español; funciona sin permiso de ubicación; última información visible sin
internet

**Scale/Scope**: piloto de ~3–5 rutas, ≤ 5 camiones, cientos de ciudadanos; ~10 pantallas
móviles y ~6 vistas de administración

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principio | Cómo se cumple | Estado |
|---|---|---|
| I. Autorización en backend | Custom claim `admin`; `firestore.rules` deniega por defecto; callables verifican claim; ingesta con token por dispositivo | ✅ |
| II. Ubicación veraz | `trip.lastLocation.recordedAt` + regla de 2 min en la app; sin recorrido activo se dice explícitamente | ✅ |
| III. Lógica crítica en backend | ETA, proximidad y "un aviso por recorrido" en `ingestLocation` (Functions) | ✅ |
| IV. Usabilidad en español | Inicio → Rutas → Detalle/mapa (3 pasos); mapeo central de errores a mensajes en español; caché offline de Firestore | ✅ |
| V. Privacidad | Ubicación del teléfono no se pide (la zona es una colonia elegida); passwords solo en Firebase Auth; `users/{uid}` solo del dueño | ✅ |
| VI. Simplicidad | Tres proyectos sin monorepo; carpetas por funcionalidad; dependencias justificadas en research.md | ✅ |
| VII. Pruebas | Vitest para geo/ETA/proximidad/payload/permisos/frescura; pruebas de reglas | ✅ |
| Stack | TS, Expo, React, Firebase + MySQL solo desde Functions (constitución v2.0.0), mapas gratuitos | ✅ |

**Re-check post-diseño**: sin violaciones. Nota: la sesión obligatoria (clarificación) no
contradice el Principio V, que solo exige funcionar sin *permiso de ubicación*.

## Project Structure

### Documentation (this feature)

```text
specs/001-rutas-camion-tiempo-real/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── ingest-location.md
│   ├── callable-functions.md
│   └── push-notification.md
└── tasks.md
```

### Source Code (repository root)

```text
database/mysql/             # schema.sql, usuario-app.sql, consultas-ejemplo.sql
firebase.json               # emuladores, reglas, índices, functions
firestore.rules
firestore.indexes.json

functions/                  # backend (Cloud Functions)
├── src/
│   ├── index.ts            # exporta funciones
│   ├── types.ts
│   ├── auth/               # assertAdmin, setAdminRole
│   ├── rutas/              # geo.ts, eta.ts (puro)
│   ├── recorridos/         # startTrip, endTrip, closeStaleTrips
│   ├── camiones/           # registerTruck, deviceToken
│   ├── ubicacion/          # ingestLocation, payload.ts (puro)
│   ├── notificaciones/     # proximity.ts (puro), sendProximity.ts
│   └── mysql/              # mapeo.ts (puro), conexion.ts, sincronizar.ts (triggers)
├── test/                   # *.test.ts (Vitest) + rules/*.test.ts (emulador)
└── scripts/                # seed.ts, simulate.ts, set-admin.ts, mysql.ts

mobile/                     # app ciudadano (Expo)
├── app.json, app.config.ts
├── index.ts                # registra avisos en segundo plano + expo-router
└── src/
    ├── app/                # rutas de Expo Router (archivos delgados)
    ├── auth/               # pantallas login/registro, AuthContext
    ├── inicio/             # pantalla principal
    ├── rutas/              # lista y detalle
    ├── mapa/               # mapa en vivo, freshness.ts (puro)
    ├── notificaciones/     # colonia, activar avisos, FCM
    ├── historial/
    └── comun/              # errores.ts (puro), conexión, UI base, tema

admin/                      # panel web (Vite + React)
└── src/
    ├── auth/
    ├── rutas/              # CRUD rutas + editor de trazo (Leaflet)
    ├── colonias/
    ├── camiones/
    ├── recorridos/
    └── comun/
```

**Structure Decision**: tres proyectos independientes en la raíz (ver research R10), cada uno
organizado por funcionalidad según el Principio VI.

## Complexity Tracking

Sin violaciones que justificar.
