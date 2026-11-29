# Contract: aviso de proximidad (FCM → app móvil)

```json
{
  "notification": {
    "title": "El camión está cerca",
    "body": "El camión de la ruta Centro llegará a Col. Centro en aprox. 4 min."
  },
  "data": { "type": "proximity", "tripId": "<id>", "routeId": "<id>" },
  "android": { "priority": "high" },
  "apns": { "payload": { "aps": { "sound": "default" } } }
}
```

- Se envía a todos los `fcmTokens` del usuario; tokens rechazados por FCM se eliminan del
  perfil.
- Al tocar el aviso, la app abre el mapa de `routeId`.
- Máximo un aviso por `(tripId, uid)`.
