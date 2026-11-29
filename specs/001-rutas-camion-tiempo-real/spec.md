# Feature Specification: Truck on Rute — rutas y camión recolector en tiempo real

**Feature Branch**: `001-rutas-camion-tiempo-real`

**Created**: 2026-10-22

**Status**: Draft

**Input**: User description: "Construir 'Truck on Rute', un sistema para que los habitantes de
Huauchinango, Puebla, consulten las rutas de los camiones recolectores de basura, vean dónde está
el camión en tiempo real y reciban un aviso cuando esté cerca de su zona." (ver `spec-input.md`)

## Clarifications

### Session 2026-10-22

- Q: ¿El ciudadano necesita iniciar sesión para ver rutas y el camión en tiempo real? → A: Sí,
  la sesión es obligatoria para usar cualquier función de la app.
- Q: ¿Cómo define el ciudadano su zona para ETA y avisos? → A: Elige una colonia de una lista;
  se usa el punto de referencia de la colonia.
- Q: ¿Cuándo se dispara el aviso de proximidad? → A: Cuando el ETA es ≤ 5 min o la distancia
  es ≤ 500 m, lo que ocurra primero.
- Q: ¿La primera versión de la app móvil incluye iPhone? → A: Sí, Android y iPhone.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Consultar rutas y horarios (Priority: P1)

Un ciudadano abre la app, ve la lista de rutas de recolección con sus colonias y horarios, y
entra al detalle de una ruta para ver su recorrido en el mapa, el horario y el camión asignado.

**Why this priority**: resuelve el problema central ("no sé a qué hora pasa el camión por mi
colonia") aun sin tiempo real, y funciona sin permiso de ubicación. Requiere sesión iniciada
(US3).

**Independent Test**: con rutas cargadas y sesión iniciada, un ciudadano encuentra la ruta de su colonia y ve su
horario y recorrido en máximo 3 pasos desde la pantalla principal.

**Acceptance Scenarios**:

1. **Given** existen rutas activas registradas, **When** el ciudadano abre la sección de rutas,
   **Then** ve todas las rutas activas con nombre, colonias que cubre y horario.
2. **Given** la lista de rutas, **When** el ciudadano elige una ruta, **Then** ve el recorrido
   dibujado en el mapa, los días y horario, y el camión asignado.
3. **Given** el ciudadano negó el permiso de ubicación, **When** consulta rutas, **Then** puede
   ver la lista y el detalle sin restricciones.
4. **Given** no hay internet, **When** el ciudadano abre las rutas, **Then** la app indica que
   está sin conexión y muestra la última información de rutas descargada.

---

### User Story 2 - Ver el camión en tiempo real (Priority: P1)

Durante un recorrido activo, el ciudadano ve en el mapa dónde está el camión de su ruta; la
posición se actualiza sola. Si la ubicación es antigua o no hay conexión, se le avisa y se
muestra la hora de la última actualización.

**Why this priority**: es el diferenciador del sistema y lo que permite saber si el camión ya
viene.

**Independent Test**: con un recorrido activo y un dispositivo GPS (o simulador) enviando
ubicaciones, el ciudadano ve el marcador del camión moverse sin recargar; al detener el envío,
la app marca la ubicación como no actualizada.

**Acceptance Scenarios**:

1. **Given** un recorrido activo con ubicaciones recientes, **When** el ciudadano abre el mapa
   de la ruta, **Then** ve la posición del camión, la ruta y (si la eligió) su zona.
2. **Given** el camión envía una nueva ubicación, **When** el ciudadano tiene el mapa abierto,
   **Then** el marcador se actualiza sin que el usuario haga nada.
3. **Given** la última ubicación tiene más de 2 minutos, **When** el ciudadano ve el mapa,
   **Then** la app indica "Ubicación no actualizada" y la hora de la última actualización.
4. **Given** la ruta no tiene recorrido activo, **When** el ciudadano abre el mapa, **Then** se
   indica claramente que el camión no está en recorrido y se muestra el próximo horario.

---

### User Story 3 - Registro e inicio de sesión (Priority: P1)

El ciudadano crea una cuenta con correo y contraseña, inicia y cierra sesión. Recibe mensajes
claros si los datos son incorrectos o el correo ya está registrado.

**Why this priority**: la sesión es obligatoria para usar la app; es la puerta de entrada a
todas las demás historias.

**Independent Test**: un usuario nuevo se registra, cierra sesión y vuelve a entrar; intentos
con datos inválidos muestran mensajes en español sin detalles técnicos.

**Acceptance Scenarios**:

1. **Given** un correo no registrado y una contraseña válida, **When** el ciudadano se
   registra, **Then** su cuenta se crea con rol ciudadano y queda con sesión iniciada.
2. **Given** un correo ya registrado, **When** intenta registrarse, **Then** ve "Este correo ya
   está registrado. Inicia sesión o usa otro correo."
3. **Given** credenciales incorrectas, **When** intenta iniciar sesión, **Then** ve un mensaje
   claro sin revelar si el correo existe.
4. **Given** una sesión iniciada, **When** cierra sesión, **Then** vuelve a la pantalla de
   inicio de sesión y sus datos personales dejan de mostrarse.
5. **Given** un usuario sin sesión, **When** abre la app, **Then** ve la pantalla de inicio de
   sesión/registro y no puede consultar rutas hasta entrar.
6. **Given** un usuario que ya inició sesión antes, **When** vuelve a abrir la app, **Then** la
   sesión se conserva y entra directo a la pantalla principal.

---

### User Story 4 - Zona, ETA y aviso de proximidad (Priority: P2)

El ciudadano elige la colonia de la que quiere avisos, ve el tiempo estimado de llegada del
camión a su zona y recibe una sola notificación por recorrido cuando el camión está cerca.
Puede activar o desactivar los avisos.

**Why this priority**: elimina la necesidad de estar mirando el mapa; depende de US2 y US3.

**Independent Test**: con una zona elegida y un recorrido simulado que se acerca, el ciudadano
ve el ETA disminuir y recibe exactamente un aviso antes de que el camión llegue.

**Acceptance Scenarios**:

1. **Given** un ciudadano con sesión, **When** elige su colonia, **Then** queda guardada y se
   usa para ETA y avisos.
2. **Given** un recorrido activo en la ruta de su colonia, **When** ve el mapa, **Then** ve un
   ETA ("Llega en aprox. 12 min") que se recalcula al avanzar el camión.
3. **Given** avisos activados, **When** el camión entra al radio de proximidad de su colonia,
   **Then** recibe una notificación una sola vez en ese recorrido.
4. **Given** ya recibió el aviso, **When** el camión sigue cerca o vuelve a entrar al radio,
   **Then** no recibe otro aviso en ese mismo recorrido.
5. **Given** avisos desactivados, **When** el camión se acerca, **Then** no recibe aviso.

---

### User Story 5 - Administración de rutas, camiones y recorridos (Priority: P2)

Un administrador autorizado entra al panel web para crear, editar y desactivar rutas, horarios
y colonias; registrar camiones y asignarlos a rutas; iniciar y finalizar recorridos y ver el
estado operativo de los camiones.

**Why this priority**: es como se cargan y mantienen los datos que consumen los ciudadanos;
para un piloto, los datos iniciales pueden precargarse.

**Independent Test**: un administrador crea una ruta con colonias y horario, registra un camión,
lo asigna e inicia un recorrido; la ruta aparece en la app del ciudadano. Una cuenta de
ciudadano no puede ejecutar ninguna de estas acciones, ni siquiera llamando directamente al
backend.

**Acceptance Scenarios**:

1. **Given** un administrador con sesión, **When** crea una ruta con nombre, colonias, recorrido
   y horario, **Then** la ruta aparece en la lista del ciudadano.
2. **Given** una ruta activa, **When** el administrador la desactiva, **Then** deja de mostrarse
   a los ciudadanos sin borrar su historial.
3. **Given** un camión registrado y asignado, **When** el administrador inicia un recorrido,
   **Then** el sistema acepta ubicaciones de ese camión y los ciudadanos lo ven en tiempo real.
4. **Given** un recorrido activo, **When** el administrador lo finaliza, **Then** se deja de
   mostrar el camión en tiempo real y el recorrido pasa al historial.
5. **Given** una cuenta con rol ciudadano, **When** intenta acceder al panel o modificar datos
   de administración, **Then** el sistema lo rechaza.

---

### User Story 6 - Historial de recorridos (Priority: P3)

El ciudadano consulta los recorridos realizados anteriormente, con fecha, ruta y camión.

**Why this priority**: información de valor secundario para el ciudadano.

**Independent Test**: tras finalizar recorridos, el ciudadano ve la lista con fecha, ruta y
camión de cada uno.

**Acceptance Scenarios**:

1. **Given** recorridos finalizados, **When** el ciudadano abre el historial, **Then** ve los
   recorridos ordenados del más reciente al más antiguo con fecha, ruta, camión y horas de
   inicio y fin.
2. **Given** no hay recorridos previos, **When** abre el historial, **Then** ve un mensaje
   claro indicando que aún no hay recorridos.

---

### Edge Cases

- Un dispositivo GPS no registrado (o de un camión sin recorrido activo) envía ubicaciones: se
  rechazan y no aparecen en la app.
- Un dispositivo envía coordenadas inválidas (fuera de rango o lejos del municipio): se
  descartan.
- El camión pierde señal a mitad del recorrido: la app muestra "Ubicación no actualizada" con la
  hora de la última posición; cuando vuelve la señal, se reanuda.
- El administrador olvida finalizar un recorrido: se cierra automáticamente tras 12 horas sin
  actividad. [Ver Assumptions]
- Se intenta iniciar un segundo recorrido para un camión que ya tiene uno activo: se rechaza.
- El ciudadano cambia de colonia durante un recorrido: el aviso se evalúa con la nueva colonia,
  respetando un aviso por recorrido y usuario.
- El ciudadano niega el permiso de notificaciones del teléfono: se le explica que no recibirá
  avisos y el resto de la app funciona.
- Una ruta se edita mientras tiene un recorrido activo: los cambios se aplican al siguiente
  recorrido.

## Requirements *(mandatory)*

### Functional Requirements

**Cuentas y roles**

- **FR-001**: El sistema MUST permitir a los ciudadanos registrarse con correo y contraseña
  (mínimo 8 caracteres).
- **FR-002**: El sistema MUST permitir iniciar y cerrar sesión, y mostrar mensajes claros en
  español cuando los datos sean incorrectos o el correo ya exista.
- **FR-002a**: Todas las funciones de la app móvil (rutas, mapa, ETA, avisos, historial) MUST
  requerir sesión iniciada; los datos de rutas y ubicaciones MUST ser legibles solo por
  usuarios autenticados. La sesión se conserva entre aperturas de la app hasta que el usuario
  la cierra.
- **FR-003**: Toda cuenta registrada desde la app MUST tener rol ciudadano; el rol
  administrador solo lo otorga otro administrador o el responsable técnico del proyecto.
- **FR-004**: El sistema MUST rechazar en el backend cualquier operación de administración
  realizada por una cuenta sin rol administrador.
- **FR-005**: Un ciudadano MUST NOT poder ver datos personales (correo, zona) de otros usuarios.

**Rutas**

- **FR-006**: Los ciudadanos MUST poder ver la lista de todas las rutas activas con nombre,
  colonias y horario (días y hora aproximada de inicio).
- **FR-007**: Los ciudadanos MUST poder ver el detalle de una ruta: recorrido en el mapa,
  horario, colonias y camión asignado.
- **FR-008**: La consulta de rutas MUST funcionar sin permiso de ubicación y, sin internet, con
  la última información descargada, indicando que no hay conexión.

**Tiempo real**

- **FR-009**: El sistema MUST mostrar la ubicación del camión en el mapa durante un recorrido
  activo, actualizándose automáticamente.
- **FR-010**: Si la última ubicación tiene más de 2 minutos o el teléfono no tiene conexión, la
  app MUST indicar que la ubicación no está actualizada y mostrar la hora de la última
  actualización.
- **FR-011**: Si no hay recorrido activo en la ruta, la app MUST indicarlo y mostrar el próximo
  horario.

**ETA y avisos**

- **FR-012**: Los ciudadanos MUST poder elegir una colonia de la lista de colonias cubiertas
  por las rutas; su punto de referencia se usa para ETA y avisos.
- **FR-013**: El sistema MUST mostrar el tiempo estimado de llegada del camión a la colonia del
  ciudadano y recalcularlo con cada nueva ubicación.
- **FR-014**: El sistema MUST enviar una notificación cuando el ETA del camión a la colonia
  elegida sea ≤ 5 minutos o su distancia sea ≤ 500 m, lo que ocurra primero, antes de que pase
  por ella.
- **FR-015**: Cada aviso MUST enviarse como máximo una vez por recorrido y por usuario.
- **FR-016**: Los ciudadanos MUST poder activar y desactivar los avisos.
- **FR-017**: La decisión de enviar avisos MUST tomarse en el sistema central, no en el teléfono.

**Historial**

- **FR-018**: Los ciudadanos MUST poder consultar los recorridos finalizados con fecha, ruta,
  camión y horas de inicio y fin.

**Administración**

- **FR-019**: Los administradores MUST poder crear, editar y desactivar rutas, incluyendo
  nombre, colonias, recorrido y horario.
- **FR-020**: Los administradores MUST poder registrar camiones (identificador, placas,
  dispositivo GPS) y asignarlos a rutas.
- **FR-021**: Los administradores MUST poder iniciar y finalizar recorridos; un camión MUST NOT
  tener más de un recorrido activo a la vez.
- **FR-022**: Los administradores MUST poder ver el estado operativo de cada camión (en
  recorrido, sin señal, inactivo) y la hora de su última ubicación.

**Recepción de ubicación**

- **FR-023**: El sistema MUST recibir periódicamente la ubicación enviada por el dispositivo GPS
  de cada camión durante un recorrido activo.
- **FR-024**: El sistema MUST rechazar ubicaciones de dispositivos no registrados o sin
  credencial válida, y de camiones sin recorrido activo.
- **FR-025**: El sistema MUST guardar las ubicaciones recibidas para formar el historial del
  recorrido.

**Errores**

- **FR-026**: La app MUST NOT mostrar errores técnicos; todo error se presenta como un mensaje
  en español que dice qué pasó y qué hacer.

### Key Entities

- **Usuario**: persona con cuenta; correo, rol (ciudadano/administrador), colonia elegida,
  avisos activados.
- **Colonia**: zona del municipio; nombre y punto de referencia en el mapa.
- **Ruta**: nombre, colonias que cubre (en orden), trazo del recorrido, horario (días y hora),
  camión asignado, activa/inactiva.
- **Camión**: identificador, placas, dispositivo GPS asociado, ruta asignada, estado operativo.
- **Recorrido**: ejecución de una ruta por un camión; inicio, fin, estado (activo/finalizado),
  última ubicación conocida.
- **Ubicación**: posición reportada por el dispositivo de un camión durante un recorrido;
  coordenadas y hora.
- **Aviso enviado**: registro de que un usuario ya fue notificado en un recorrido.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: El ciudadano llega a la ruta de su colonia y a la ubicación del camión en máximo
  3 pasos desde la pantalla principal.
- **SC-002**: El 100% de las rutas activas registradas son consultables por el ciudadano.
- **SC-003**: En al menos el 95% de los recorridos de prueba, el aviso de proximidad llega antes
  de que el camión pase por la colonia del usuario.
- **SC-004**: Ningún usuario recibe más de un aviso por recorrido.
- **SC-005**: La posición del camión que ve el ciudadano refleja una ubicación con menos de
  1 minuto de antigüedad cuando hay señal; cuando no, el estado "no actualizada" aparece en
  menos de 2 minutos.
- **SC-006**: La consulta de rutas funciona para el 100% de los usuarios que niegan el permiso
  de ubicación.
- **SC-007**: El 0% de las operaciones de administración intentadas con cuenta de ciudadano
  tienen éxito.
- **SC-008**: Al menos el 80% de los ciudadanos de prueba encuentra el horario de su colonia en
  su primer intento sin ayuda.

## Assumptions

- Alcance: solo las rutas seleccionadas para el proyecto en Huauchinango, no todo el municipio.
- Plataforma móvil: Android y iPhone desde la primera versión (Android sigue siendo la
  prioridad de pruebas).
- El dispositivo GPS envía su ubicación cada 15–30 segundos durante el recorrido; su firmware
  está fuera de alcance y solo se consumen sus datos.
- Cada dispositivo GPS se identifica con una credencial propia asignada al registrar el camión.
- Una ubicación se considera antigua después de 2 minutos sin datos nuevos.
- El ETA se calcula con la distancia restante sobre el recorrido y una velocidad promedio del
  camión; es aproximado y se presenta como tal.
- Un recorrido activo sin ubicaciones durante 12 horas se finaliza automáticamente.
- Las ubicaciones del historial se conservan al menos 90 días.
- Fuera de alcance: pedidos, pagos, app de conductor, firmware del GPS, optimización de rutas,
  chat y reportes ciudadanos.
