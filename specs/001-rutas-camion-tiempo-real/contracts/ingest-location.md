# Contract: `ingestLocation` (dispositivo GPS → backend)

**Endpoint**: `POST https://<region>-<project>.cloudfunctions.net/ingestLocation`

**Headers**

- `Authorization: Bearer <deviceToken>` — token de 32 bytes en hex, entregado una sola vez al
  registrar el camión.
- `Content-Type: application/json`

**Body**

```json
{ "lat": 20.1753, "lng": -98.0525, "recordedAt": "2026-10-22T13:05:20Z" }
```

| Campo | Regla |
|---|---|
| lat | número, dentro del área de Huauchinango (lat 20.05–20.30) |
| lng | número, dentro del área (lng −98.20 a −97.90) |
| recordedAt | ISO-8601 UTC, opcional (default: hora de recepción); no más de 60 s en el futuro |

**Respuestas**

| Código | Cuándo | Body |
|---|---|---|
| 204 | ubicación guardada | — |
| 400 | JSON inválido / campos faltantes | `{ "error": "invalid_payload" }` |
| 401 | token ausente o desconocido | `{ "error": "unauthorized" }` |
| 405 | método distinto de POST | `{ "error": "method_not_allowed" }` |
| 409 | camión sin recorrido activo | `{ "error": "no_active_trip" }` |
| 422 | coordenadas fuera del área o fecha futura | `{ "error": "out_of_range" }` |

**Efectos (solo 204)**: crea `trips/{id}/locations/{auto}`, actualiza `trips/{id}.lastLocation`
y `etas`, `trucks/{id}.lastSeenAt`, y envía avisos de proximidad pendientes.

**Frecuencia esperada**: cada 15–30 s durante el recorrido. El dispositivo puede reintentar
ante 5xx; ante 4xx no debe reintentar el mismo payload.
