# Research: Truck on Rute

Decisiones técnicas de la fase 0. El stack base (TypeScript, Expo, React, Firebase) lo fija la
constitución; aquí se resuelven las elecciones dentro de ese marco.

## R1. Base de datos: Cloud Firestore

- **Decision**: Firestore como única base de datos (rutas, colonias, camiones, recorridos,
  ubicaciones, usuarios).
- **Rationale**: listeners en tiempo real (`onSnapshot`), reglas de seguridad expresivas por
  documento, caché offline nativa en el SDK móvil y consultas para el historial. Una sola base
  simplifica reglas y código (Principio VI).
- **Costo**: cada actualización de ubicación genera 1 lectura por ciudadano que tenga el mapa
  abierto. Estimado piloto: 100 ciudadanos × 3 actualizaciones/min × 60 min × 2 recorridos/día
  ≈ 36 000 lecturas/día, dentro de la cuota gratuita (50 000/día). El dispositivo envía cada
  ~20 s.
- **Alternatives considered**: Realtime Database (más barato por actualizaciones frecuentes,
  pero reglas y consultas más pobres y dos bases que mantener). Se reconsidera solo si las
  lecturas superan la cuota.

## R2. SDK de Firebase en la app móvil: React Native Firebase + Expo dev build

- **Decision**: `@react-native-firebase/{app,auth,firestore,messaging}` con
  `expo-dev-client` y config plugins (no Expo Go).
- **Rationale**: FCM nativo en Android e iOS (Principio III, regla 3), persistencia offline de
  Firestore activada por defecto (regla 10: mostrar la última información sin internet) y
  sesión persistente de Auth.
- **Alternatives considered**: Firebase JS SDK (sin FCM nativo ni caché offline persistente en
  RN); Expo Push Service (agrega un intermediario fuera de Firebase).

## R3. Mapas

- **Decision**: app móvil con `react-native-maps` (Google Maps SDK en Android, Apple Maps en
  iOS); panel web con Leaflet + teselas de OpenStreetMap.
- **Rationale**: los SDK móviles de Google Maps y Apple Maps no cobran por mostrar mapas; OSM es
  gratuito con uso moderado (el panel solo lo usan administradores). Cumple la regla 4 de
  presupuesto. Solo se necesita una API key de Maps SDK for Android (sin costo).
- **Alternatives considered**: Mapbox (cuota gratuita, pero SDK nativo adicional y token);
  Google Maps JavaScript API en el panel (cobra por carga de mapa tras la cuota).

## R4. Recepción de ubicación del GPS

- **Decision**: Cloud Function HTTPS `ingestLocation` (POST JSON) autenticada con un token por
  dispositivo (`Authorization: Bearer <token>`). Solo se guarda el hash SHA-256 del token.
- **Rationale**: un ESP32 con módulo GSM puede hacer POST HTTPS con un encabezado fijo; manejar
  Firebase Auth en el firmware es complejo. El token se genera al registrar el camión y se
  muestra una sola vez al administrador. Ver [contracts/ingest-location.md](contracts/ingest-location.md).
- **Validaciones**: token válido → camión registrado → recorrido activo del camión →
  coordenadas dentro del área de Huauchinango → hora no futura. Cualquier fallo: 401/409/422
  sin escribir datos (FR-024).
- **Alternatives considered**: MQTT (requiere servidor propio, prohibido); escritura directa
  del dispositivo a Firestore (requiere credenciales Firebase en el firmware).

## R5. ETA y proximidad (en el backend)

- **Decision**: en cada ubicación recibida, la función proyecta el camión y cada colonia de la
  ruta sobre el trazo de la ruta; distancia restante sobre el trazo ÷ velocidad promedio
  (15 km/h por defecto, configurable) = ETA. Si la colonia ya quedó atrás en el trazo, se marca
  `passed`. El resultado se guarda en `trips/{id}.etas` y la app solo lo muestra.
- **Aviso**: se dispara si `etaMin ≤ 5` o distancia en línea recta `≤ 500 m`, y la colonia no
  está `passed`. La unicidad (FR-015) se garantiza creando `trips/{id}/notified/{uid}` con
  `create()` (falla si ya existe) antes de enviar el mensaje FCM.
- **Rationale**: lógica central, idempotente y testeable como funciones puras (Principios III
  y VII). La app no duplica el cálculo.
- **Alternatives considered**: APIs de rutas (Directions/Distance Matrix) para ETA: costo por
  llamada y sin beneficio en un recorrido fijo.

## R6. Roles

- **Decision**: custom claim `admin: true` en Firebase Auth. Reglas de Firestore y funciones
  callables verifican `request.auth.token.admin`. El primer administrador se crea con un script
  (`functions/scripts/set-admin.ts`) usando credenciales de servicio; después, un admin puede
  promover a otro con la función `setAdminRole`.
- **Rationale**: el claim viaja en el token y no puede ser modificado por el cliente
  (Principio I). Las cuentas creadas en la app nunca tienen el claim.

## R7. Recorridos

- **Decision**: iniciar/finalizar recorridos mediante funciones callables (`startTrip`,
  `endTrip`) con transacción que garantiza un solo recorrido activo por camión (FR-021). Una
  función programada cada hora finaliza recorridos sin ubicaciones en 12 h.
- **Rationale**: la regla de unicidad necesita transacción; las reglas de seguridad no pueden
  expresarla de forma confiable.

## R8. Estado "ubicación no actualizada"

- **Decision**: la app compara `trip.lastLocation.recordedAt` con la hora actual cada 15 s;
  más de 2 min ⇒ "Ubicación no actualizada · última: 10:42". Sin conexión (NetInfo) se muestra
  igual con aviso de sin internet.
- **Rationale**: es una regla de presentación pura y testeable (Principio II).

## R9. Pruebas

- **Decision**: Vitest en `functions/`, `mobile/` y `admin/` para lógica pura (geo, ETA,
  proximidad, validación del payload, freshness, mapeo de errores, validación de formularios).
  Reglas de seguridad con `@firebase/rules-unit-testing` contra el emulador de Firestore
  (requiere Java + Firebase CLI).
- **Rationale**: la constitución pide Jest o Vitest para la lógica de negocio; Vitest funciona
  igual en los tres proyectos sin configuración de React Native.

## R11. MySQL (enmienda de constitución v2.0.0)

- **Decision**: MySQL 8 como base relacional del sistema, alimentada por triggers de Firestore
  (`onDocumentWritten` / `onDocumentCreated`) en Cloud Functions con `mysql2`. Firestore sigue
  siendo la fuente que leen la app y el panel en tiempo real.
- **Rationale**: el equipo pidió conectar el sistema a MySQL. Replicar desde el backend da
  consultas SQL e informes sin perder lo que exige la constitución: tiempo real, caché offline
  y reglas de seguridad por documento. Los clientes nunca reciben credenciales de MySQL.
- **Idempotencia**: upserts (`ON DUPLICATE KEY UPDATE`) e `INSERT IGNORE`; los triggers usan
  `retry: true`, así que un fallo temporal de MySQL no pierde datos.
- **Hospedaje**: desarrollo con el MySQL local; producción con Cloud SQL for MySQL (instancia
  más pequeña, ~US$10/mes) u otro MySQL accesible desde Cloud Functions. La contraseña es un
  secreto de Firebase (`MYSQL_PASSWORD`).
- **Alternatives considered**: reemplazar Firestore por MySQL (requiere API propia, rehacer
  reglas, tiempo real y caché offline); exportaciones periódicas por lotes (datos atrasados).

## R10. Estructura del repositorio

- **Decision**: tres proyectos independientes en la raíz (`mobile/`, `admin/`, `functions/`),
  cada uno con su `package.json`, organizados por funcionalidad. Sin monorepo con workspaces.
- **Rationale**: Metro (Expo) y workspaces generan fricción; como ETA y proximidad viven solo en
  el backend, no hay código compartido que justifique un paquete común. Los tipos del modelo
  de datos se duplican de forma mínima (un archivo `types.ts` por proyecto).
