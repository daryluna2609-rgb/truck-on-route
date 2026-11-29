# Quickstart: validar Truck on Rute

## Requisitos

- Node.js 20+ y npm.
- Firebase CLI (`npm i -g firebase-tools`) y Java 17+ para los emuladores.
- Proyecto de Firebase en plan Blaze (necesario para Cloud Functions; cuotas gratuitas).
- Android Studio (emulador o teléfono) y, para iOS, macOS con Xcode.
- API key de Maps SDK for Android.

## 0. MySQL local

1. Copiar `functions/.env.example` → `functions/.env.local` y
   `functions/.secret.local.example` → `functions/.secret.local`; poner la contraseña de `root`
   (`MYSQL_ADMIN_PASSWORD`) y una contraseña nueva para el usuario de la app (`MYSQL_PASSWORD`).
2. `cd functions && npm run db:setup` — crea la base `truck_on_rute`, sus tablas y el usuario
   `truck_app` con permisos mínimos.
3. `npm run db:check` — esperado: "Conectado a MySQL 8.0.x…" y el conteo de cada tabla.

## 1. Pruebas de lógica de negocio (sin Firebase)

```bash
cd functions && npm install && npm test   # geo, ETA, proximidad, payload, permisos
cd ../mobile && npm install && npm test   # frescura de ubicación, mensajes de error, validación
cd ../admin && npm install && npm test    # validación de formularios
```

Esperado: todas las pruebas pasan.

## 2. Reglas de seguridad (emulador)

```bash
cd functions && npm run test:rules        # arranca el emulador de Firestore
```

Esperado: un ciudadano no puede escribir rutas/camiones/recorridos ni leer otros `users`;
un admin sí puede editar rutas; nadie lee `deviceTokens` ni `notified`.

## 3. Flujo extremo a extremo (emuladores)

1. `firebase emulators:start --project demo-truck-on-rute` en la raíz (las funciones leen
   `functions/.env.local` y `.secret.local`, así que replican a tu MySQL local).
2. `cd functions && npm run seed` — crea colonias, una ruta, un camión y un admin
   (`admin@truckonrute.test`) e imprime el token del dispositivo.
3. `cd admin && npm run dev` → entrar como admin → iniciar recorrido del camión.
4. `cd functions && npm run simulate -- <deviceToken>` — envía una ubicación cada 5 s a lo
   largo del trazo de la ruta.
5. `cd mobile && npx expo run:android` → registrarse, elegir colonia → abrir la ruta.

Esperado:
- El marcador del camión avanza sin recargar y el ETA disminuye.
- Al quedar ≤ 5 min o ≤ 500 m llega **un** aviso; no se repite.
- Al detener el simulador, tras 2 min aparece "Ubicación no actualizada" con la hora.
- Con el teléfono en modo avión, la lista de rutas sigue visible con aviso de sin conexión.
- `curl` a `ingestLocation` sin token → 401; con token y recorrido finalizado → 409.
- `npm run db:check` muestra filas nuevas en `recorridos`, `ubicaciones` y `avisos_enviados`;
  `database/mysql/consultas-ejemplo.sql` da los informes.
