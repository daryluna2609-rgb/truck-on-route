# Contract: funciones callables (panel admin → backend)

Todas requieren usuario autenticado con custom claim `admin: true`; si no, responden
`permission-denied`. Errores: `HttpsError` con `code` estándar y `message` en español apto para
mostrarse.

| Función | Entrada | Salida | Errores |
|---|---|---|---|
| `registerTruck` | `{ name, plate }` | `{ truckId, deviceToken }` (token se muestra una vez) | `invalid-argument` |
| `regenerateDeviceToken` | `{ truckId }` | `{ deviceToken }` (invalida el anterior) | `not-found` |
| `startTrip` | `{ truckId }` | `{ tripId }` | `not-found`, `failed-precondition` (camión sin ruta, ruta inactiva o ya hay recorrido activo) |
| `endTrip` | `{ tripId }` | `{ ok: true }` | `not-found`, `failed-precondition` (ya finalizado) |
| `setAdminRole` | `{ email, admin: boolean }` | `{ ok: true }` | `not-found`, `invalid-argument` (no puede quitarse el rol a sí mismo) |

Rutas, colonias y asignación camión↔ruta se editan directo en Firestore desde el panel; las
reglas de seguridad exigen el claim `admin` (ver `firestore.rules`).

## Función programada

- `closeStaleTrips` — cada 60 min; finaliza con `endedReason: "auto"` los recorridos activos
  cuya última ubicación (o inicio, si no hay ubicaciones) tenga más de 12 h.
