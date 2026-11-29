<!--
Sync Impact Report
- Version change: 2.0.0 → 3.0.0 (MAJOR: se redefine el backend y la autenticación)
- Principios modificados:
  - I. "Autorización validada en el backend" — se retira Firebase Authentication; sesiones
    firmadas por el servidor propio, rol leído de MySQL en cada petición.
  - III. "Lógica crítica en el backend" — Cloud Functions + Cloud Messaging → servidor propio +
    Expo Push; unicidad de avisos garantizada por llave primaria en MySQL.
  - V. "Privacidad por diseño" — contraseñas con hash scrypt y sal en MySQL (antes: solo en
    Firebase Authentication).
  - VII. "Pruebas de la lógica de negocio" — se agregan los permisos del servidor y la lógica
    compartida en un solo lugar.
  - II, IV y VI: sin cambios de fondo (VI agrega la carpeta del servidor).
- Secciones modificadas: "Stack tecnológico y restricciones" — backend = servidor Node.js
  (Express) + MySQL 8; Firebase deja de ser parte del stack; se elimina la restricción
  "no montar servidores propios".
- Secciones agregadas/eliminadas: ninguna.
- Plantillas dependientes: sin cambios (leen la constitución en tiempo de ejecución).
- Seguimiento (TODO):
  - spec.md, plan.md, research.md, data-model.md, contracts/ y tasks.md de
    001-rutas-camion-tiempo-real siguen describiendo Firebase; actualizarlos.
  - reglas.md (reglas 3 y 5) contradice esta versión; actualizarlo o marcarlo como histórico.
  - Decidir qué hacer con functions/, admin/, firestore.rules y firebase.json (retirar o
    archivar) y mover la lógica compartida (ETA, proximidad, payload) fuera de functions/.
  - web/ no tiene pruebas de permisos (requiereAdmin, sesiones) ni de la ingesta GPS.
  - TODO(HOSTING): elegir el hospedaje de producción del servidor y de MySQL dentro del
    presupuesto del acta.
- Fuente: decisión del equipo (2026-10-23) de usar servidor propio + MySQL como arquitectura
  oficial, en sustitución de Firebase.
-->

# Truck on Rute Constitution

Aplicación móvil para que los habitantes de Huauchinango, Puebla, consulten las rutas de
recolección de basura, vean el camión recolector en tiempo real y reciban un aviso cuando esté
cerca de su zona. Incluye un panel web de administración y consume la ubicación enviada por
dispositivos GPS instalados en los camiones.

## Core Principles

### I. Autorización validada en el backend

- Registro e inicio de sesión MUST ser con correo y contraseña, gestionados por el servidor
  propio. La sesión es un token firmado por el servidor (cookie en el panel web, encabezado
  `Authorization: Bearer` en la app móvil) con fecha de vencimiento.
- Existen exactamente dos roles: **ciudadano** y **administrador**. El conductor NO usa la app;
  su ubicación llega únicamente desde el hardware GPS, que se autentica con un token propio
  por camión, guardado solo como hash.
- El rol MUST leerse de MySQL en cada petición; nunca se confía en un rol enviado por el
  cliente ni guardado dentro del token.
- Toda ruta de administración del servidor MUST validar el rol de administrador. Ocultar
  botones en la UI NO cuenta como control de acceso.
- Toda ruta de la API MUST exigir sesión salvo las de registro, inicio de sesión y la ingesta
  del GPS (que exige su token de camión).
- La base MySQL solo es accesible desde el servidor; la app, el panel web y el GPS nunca
  reciben sus credenciales. El usuario de MySQL de la aplicación tiene solo permisos de datos
  (SELECT, INSERT, UPDATE, DELETE), sin permisos de esquema.

**Razón**: el cliente es manipulable; solo el backend puede garantizar que un ciudadano no
modifique rutas, camiones ni datos de otros usuarios.

### II. Ubicación veraz, nunca engañosa

- La ubicación del camión MUST actualizarse periódicamente solo durante un recorrido activo.
- Si no hay datos recientes (sin señal GPS/GSM o sin internet), la app y el panel MUST indicar
  claramente que la ubicación no está actualizada y mostrar la hora de la última
  actualización.
- La app MUST NOT presentar una posición antigua o interpolada como si fuera actual.
- El mapa MUST mostrar siempre la ubicación del camión (o su estado "no actualizada"), la ruta
  y la zona del usuario.

**Razón**: una posición falsa hace que el ciudadano saque la basura a destiempo; es peor que
admitir que no hay datos.

### III. Lógica crítica en el backend

- El cálculo del ETA, la detección de proximidad y el envío de avisos MUST ejecutarse en el
  servidor, nunca en el teléfono.
- Cada aviso de proximidad MUST enviarse una sola vez por recorrido y por usuario. MySQL lo
  garantiza con una llave única `(recorrido, usuario)` en el registro de avisos enviados; el
  aviso se registra antes de intentar el envío.
- Los avisos se envían por Expo Push. Si el envío falla, el aviso MUST quedar en MySQL para que
  la app lo muestre al consultar con la app abierta.
- La app móvil solo consume y presenta datos; no decide cuándo notificar.

**Razón**: centralizar la lógica evita duplicados, funciona aunque la app esté cerrada y
mantiene un único punto verificable y probado.

### IV. Usabilidad accesible en español

- Toda la interfaz MUST estar en español, con textos legibles, buen contraste y botones grandes.
- Consultar las rutas y la ubicación del camión MUST tomar como máximo 3 pasos desde la
  pantalla principal de la app.
- Nunca se muestran errores técnicos (códigos, stack traces, mensajes de la base de datos) al
  usuario. El servidor responde mensajes claros en español y deja el detalle técnico solo en
  su registro.
- Sin internet, la app MUST indicarlo y mostrar la última información de rutas disponible.

**Razón**: el público es la población general del municipio, con distintos niveles de
experiencia tecnológica y conectividad variable.

### V. Privacidad por diseño

- El permiso de ubicación del usuario MUST solicitarse solo cuando se necesite, explicando
  antes para qué se usa. El permiso de notificaciones se pide solo al activar los avisos.
- Si el usuario niega un permiso, la app MUST seguir funcionando para la consulta de rutas.
- Las contraseñas MUST guardarse solo como hash con sal (scrypt o un algoritmo equivalente);
  nunca en texto plano ni en registros.
- Un usuario MUST NOT poder leer datos personales de otros usuarios; cada consulta del servidor
  filtra por la sesión.
- Toda consulta SQL MUST usar parámetros; nunca se arma SQL concatenando datos del cliente.

**Razón**: la confianza ciudadana depende de pedir lo mínimo y proteger lo que se recopila.

### VI. Simplicidad y estructura por funcionalidad

- El código MUST organizarse por funcionalidad: `auth`, `rutas`, `mapa`, `notificaciones`,
  `admin` (en la app) y por área de la API en el servidor (`auth`, `ciudadano`, `admin`,
  `gps`).
- La lógica de negocio compartida (ETA, proximidad, validación de datos del GPS) MUST existir
  en un solo lugar y reutilizarse; no se duplica entre proyectos.
- Se prefieren funciones y componentes pequeños con una sola responsabilidad.
- NO se agregan librerías para lo que se resuelve con pocas líneas de código; toda dependencia
  nueva debe justificarse en el plan.
- El alcance inicial MUST limitarse a las rutas seleccionadas para el proyecto, no a todas las
  del municipio.

**Razón**: un equipo pequeño con presupuesto limitado necesita código fácil de entender y
mantener.

### VII. Pruebas de la lógica de negocio

- La lógica de negocio MUST tener tests unitarios con Jest o Vitest, en especial: cálculo del
  ETA, detección de proximidad (incluida la regla de un aviso por recorrido y usuario),
  validación del payload del GPS y reglas de permisos/roles del servidor.
- No se exige cobertura mínima global, pero un cambio a esa lógica sin tests NO se acepta.

**Razón**: son las piezas cuyo fallo afecta directamente al ciudadano y a la seguridad.

## Stack tecnológico y restricciones

- **Plataformas**: app móvil para ciudadanos (Android como prioridad) y panel de
  administración web. El panel web es solo para administradores; los ciudadanos usan la app.
- **Lenguaje**: TypeScript en la app móvil y el servidor. El panel web puede usar JavaScript
  sin paso de compilación mientras se mantenga simple.
- **App móvil**: React Native con Expo. Los avisos con la app cerrada requieren un build
  propio (development build o EAS); en Expo Go solo funcionan los avisos con la app abierta.
- **Backend**: un servidor Node.js con Express, conectado a **MySQL 8**.
  - MySQL es la única base de datos del sistema: cuentas, colonias, rutas, camiones,
    recorridos, ubicaciones, avisos y tokens de push.
  - El mismo servidor sirve el panel web, la API de la app móvil y la ingesta del GPS.
  - Credenciales y secreto de sesiones se configuran por variables de entorno o archivos
    locales fuera del repositorio; nunca se suben al repositorio.
  - Firebase NO forma parte del stack. Cualquier servicio externo nuevo debe justificarse en
    el plan.
- **Avisos**: Expo Push (gratuito).
- **Mapas**: un servicio con cuota gratuita o de bajo costo, dentro del presupuesto del
  proyecto: OpenStreetMap/Leaflet en el panel y también en la app (en un WebView con
  react-native-webview), para no depender de una API key de Google Maps.
- **Dispositivo GPS**: ESP32 + NEO-6M + módulo GSM/4G. Su firmware queda fuera del alcance
  de este software; el servidor solo consume los datos que envía.
- **Hospedaje**: el servidor y MySQL de producción MUST correr en un hospedaje de bajo costo
  cuyo precio quepa en el presupuesto del acta. TODO(HOSTING): proveedor por definir.
- **Costos**: toda decisión técnica MUST mantener los costos dentro del presupuesto estimado
  en el acta del proyecto.

## Flujo de desarrollo y calidad

- Cada funcionalidad sigue el flujo Spec Kit: especificación → plan → tareas → implementación.
- El "Constitution Check" de cada plan MUST verificar explícitamente los principios I–VII y el
  stack anterior; cualquier desviación se documenta y justifica en "Complexity Tracking".
- Antes de dar por terminada una funcionalidad: los tests de la lógica de negocio pasan, los
  permisos del servidor se revisaron para el rol afectado y los mensajes al usuario están en
  español y sin detalles técnicos.

## Governance

- Esta constitución prevalece sobre cualquier otra práctica o guía del proyecto, incluido
  `reglas.md`.
- Las enmiendas se hacen con `/speckit-constitution`, documentando el cambio en el Sync Impact
  Report y actualizando la versión.
- Versionado semántico: MAJOR para eliminar o redefinir principios de forma incompatible;
  MINOR para agregar principios o secciones o ampliar materialmente una guía; PATCH para
  aclaraciones y correcciones de redacción.
- Toda revisión de planes y de código MUST verificar el cumplimiento; la complejidad adicional
  debe justificarse.

**Version**: 3.0.0 | **Ratified**: 2026-10-22 | **Last Amended**: 2026-10-23
