# Data Model: Truck on Rute (Cloud Firestore + MySQL)

Coordenadas: `{ lat: number, lng: number }` (WGS84). Fechas: `Timestamp` de Firestore.

## users/{uid}

| Campo | Tipo | Reglas |
|---|---|---|
| coloniaId | string \| null | debe existir en `colonias` |
| notificationsEnabled | boolean | default `true` |
| fcmTokens | string[] | tokens del dispositivo; máximo 5 |
| createdAt | Timestamp | |

- Solo el dueño (`request.auth.uid == uid`) lee/escribe. El rol NO se guarda aquí (custom claim).

## colonias/{coloniaId}

| Campo | Tipo | Reglas |
|---|---|---|
| name | string | 2–80 caracteres, único (case-insensitive) |
| location | {lat,lng} | punto de referencia; dentro del área del municipio |
| active | boolean | |

## routes/{routeId}

| Campo | Tipo | Reglas |
|---|---|---|
| name | string | 2–80 caracteres |
| coloniaIds | string[] | ordenadas según el recorrido; 1–30 |
| path | {lat,lng}[] | trazo; mínimo 2 puntos |
| schedule | { days: number[], startTime: "HH:mm" } | days 1=lun…7=dom |
| truckId | string \| null | camión asignado |
| active | boolean | desactivar en vez de borrar |
| updatedAt | Timestamp | |

## trucks/{truckId}

| Campo | Tipo | Reglas |
|---|---|---|
| name | string | número económico, ej. "Camión 3" |
| plate | string | placas |
| routeId | string \| null | |
| activeTripId | string \| null | lo escriben solo las funciones |
| lastSeenAt | Timestamp \| null | última ubicación recibida |
| active | boolean | |

## deviceTokens/{sha256(token)}  *(solo backend)*

| Campo | Tipo |
|---|---|
| truckId | string |
| createdAt | Timestamp |

Ninguna regla permite lectura/escritura desde clientes.

## trips/{tripId}

| Campo | Tipo | Reglas |
|---|---|---|
| routeId, truckId | string | |
| routeName, truckName | string | copia para el historial |
| status | "active" \| "finished" | |
| startedAt | Timestamp | |
| endedAt | Timestamp \| null | |
| endedReason | "manual" \| "auto" \| null | |
| lastLocation | {lat,lng,recordedAt} \| null | |
| etas | map coloniaId → { minutes: number, passed: boolean, meters: number } | lo calcula el backend; `meters` = distancia en línea recta |

Solo escriben las funciones. Lectura: usuarios autenticados.

**Transiciones**: `(none) → active` (startTrip; falla si el camión ya tiene `activeTripId`)
→ `finished` (endTrip manual, o automático tras 12 h sin ubicaciones).

### trips/{tripId}/locations/{autoId}

`{ lat, lng, recordedAt, receivedAt }` — historial del recorrido; lectura solo admin;
retención ≥ 90 días.

### trips/{tripId}/notified/{uid}  *(solo backend)*

`{ sentAt, coloniaId }` — su existencia impide un segundo aviso (FR-015).

## Índices

- `trips`: `status ASC, endedAt DESC` (historial); `routeId ASC, status ASC` (recorrido activo de
  una ruta).
- `users`: `coloniaId ASC, notificationsEnabled ASC` (destinatarios de avisos).

## MySQL (`truck_on_rute`)

Réplica relacional para registro e informes; esquema en `database/mysql/schema.sql`. La escriben
solo las Cloud Functions mediante triggers de Firestore (`functions/src/mysql/`); los IDs son los
de Firestore.

| Tabla | Origen en Firestore | Notas |
|---|---|---|
| colonias | `colonias/{id}` | |
| rutas | `routes/{id}` | `dias` "1,3,5", `trazo` JSON |
| ruta_colonias | `routes.coloniaIds` | `orden` = posición en el recorrido |
| camiones | `trucks/{id}` | |
| recorridos | `trips/{id}` | |
| ubicaciones | `trips/{id}/locations/{id}` | `INSERT IGNORE` (idempotente) |
| avisos_enviados | `trips/{id}/notified/{uid}` | PK (recorrido, usuario) |
| usuarios | `users/{uid}` | solo preferencias; sin correo ni tokens |

Ubicaciones y avisos no tienen llave foránea a recorridos porque los triggers son asíncronos y
pueden llegar en otro orden.
