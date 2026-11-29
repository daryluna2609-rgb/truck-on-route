Construir "Truck on Rute", un sistema para que los habitantes de Huauchinango, Puebla, consulten las rutas de los camiones recolectores de basura, vean dónde está el camión en tiempo real y reciban un aviso cuando esté cerca de su zona. Resuelve el problema de que hoy los ciudadanos no saben a qué hora pasa el camión por su colonia.

## Roles
- Ciudadano: habitante que usa la app móvil para consultar rutas y recibir avisos.
- Administrador: personal técnico o supervisor municipal autorizado que gestiona rutas, camiones y recorridos desde un panel web.
- Conductor/Operador: personal de recolección. No usa la app; su camión transmite la ubicación con un dispositivo GPS durante el recorrido.

## Features principales

### 1. Registro e inicio de sesión (Ciudadano)
- Registrarse con correo electrónico y contraseña
- Iniciar y cerrar sesión
- Mensajes claros cuando los datos son incorrectos o el correo ya existe

### 2. Consultar rutas de recolección (Ciudadano)
- Ver la lista de rutas registradas, con sus colonias y horarios
- Ver el detalle de una ruta: recorrido en el mapa, horario, camión asignado
- El ciudadano puede consultar el 100% de las rutas registradas

### 3. Ver el camión en tiempo real (Ciudadano)
- Ver en un mapa la ubicación actual del camión durante un recorrido activo
- La ubicación se actualiza periódicamente sin que el usuario tenga que recargar
- Ver información básica de la ruta y del camión asignado
- Si no hay recorrido activo, indicarlo claramente
- Si la ubicación es antigua o no hay conexión, indicarlo y mostrar la hora de la última actualización

### 4. Tiempo estimado de llegada, ETA (Ciudadano)
- Ver el tiempo estimado en que el camión llegará a la zona del usuario
- El ETA se recalcula conforme el camión avanza

### 5. Notificaciones de proximidad (Ciudadano)
- Elegir la zona o colonia de la que se desea recibir avisos
- Recibir una notificación cuando el camión esté cerca de esa zona
- Un solo aviso por recorrido, sin repetirse
- Poder activar o desactivar las notificaciones

### 6. Historial de recorridos (Ciudadano)
- Consultar los recorridos y rutas realizados anteriormente
- Ver fecha, ruta y camión de cada recorrido

### 7. Administración (Administrador, panel web)
- Iniciar sesión como administrador autorizado
- Crear, editar y desactivar rutas, horarios y colonias
- Registrar camiones y asignarlos a rutas
- Iniciar y finalizar recorridos, y ver el estado operativo de los camiones
- Un ciudadano nunca debe poder acceder a estas funciones

### 8. Recepción de ubicación del camión (Sistema)
- Recibir periódicamente la ubicación enviada por el dispositivo GPS de cada camión durante un recorrido activo
- Rechazar datos que no provengan de un camión registrado
- Guardar las ubicaciones para formar el historial del recorrido

## Criterios de éxito
- El ciudadano consulta rutas y ubicación del camión en máximo 3 pasos desde la pantalla principal
- La información de las rutas se muestra de forma clara, sencilla y accesible
- La notificación de proximidad llega antes de que el camión pase por la zona del usuario
- La app funciona para consultar rutas aunque el usuario no otorgue permiso de ubicación

## Lo que NO se va a construir
- No habrá pedidos anticipados ni nada relacionado con cafeterías
- No habrá cobros, pagos ni suscripciones
- No habrá cobertura de todas las rutas del municipio, solo las seleccionadas para el proyecto
- No habrá app para el conductor; solo el dispositivo GPS
- No se diseña ni programa el firmware del dispositivo GPS dentro de este software
- No habrá optimización automática de rutas ni planificación de recorridos
- No habrá chat ni reportes ciudadanos sobre la recolección
- No habrá versión para iPhone en esta primera versión (a confirmar por el equipo)