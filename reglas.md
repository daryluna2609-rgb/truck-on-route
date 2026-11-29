Este proyecto es "Truck on Rute", una aplicación móvil para que los habitantes de Huauchinango, Puebla, consulten las rutas de recolección de basura, vean el camión recolector en tiempo real y reciban una notificación cuando esté cerca de su zona. Incluye un panel web de administración y se alimenta de la ubicación enviada por dispositivos GPS instalados en los camiones.

Reglas del proyecto:

1. Plataformas: app móvil para ciudadanos (Android como prioridad) y panel de administración web. Los camiones envían su ubicación con un dispositivo GPS propio (ESP32 + NEO-6M + módulo GSM/4G); el software del dispositivo queda fuera de la app, que solo consume sus datos.

2. Lenguaje y herramientas: TypeScript en toda la app móvil, el panel web y el backend. App móvil con React Native (Expo). Panel web con React.

3. Backend: Firebase (Authentication, Firestore, Cloud Functions y Cloud Messaging para notificaciones) y una base de datos MySQL para el registro de los datos del sistema. Solo las Cloud Functions se conectan a MySQL; la app, el panel y el GPS nunca se conectan directamente. No montar otros servidores propios.

4. Mapas: usar un servicio de mapas con cuota gratuita o de bajo costo, respetando el presupuesto del proyecto. Mostrar siempre la ubicación del camión, la ruta y la zona del usuario.

5. Autenticación y roles: registro e inicio de sesión con correo y contraseña. Roles: ciudadano y administrador. El conductor no usa la app; su ubicación llega desde el hardware GPS. Las funciones de administración solo las puede usar un administrador autorizado, y esto debe validarse en el backend con reglas de seguridad, no solo ocultando botones.

6. Tiempo real: la ubicación del camión se actualiza periódicamente solo durante un recorrido activo. Si no hay datos recientes (sin señal o sin internet), la app debe indicar claramente que la ubicación no está actualizada y mostrar la hora de la última actualización, en lugar de mostrar una posición engañosa.

7. Notificaciones: se envían cuando el camión está cerca de la zona del usuario. Cada aviso se envía una sola vez por recorrido y por usuario. La lógica de proximidad vive en el backend, no en el teléfono.

8. Usabilidad: interfaz clara, sencilla y accesible, en español. Consultar las rutas y la ubicación del camión debe tomar máximo 3 pasos desde la pantalla principal. Textos legibles, buen contraste y botones grandes.

9. Privacidad: pedir el permiso de ubicación del usuario solo cuando se necesite, explicar para qué se usa, y que la app siga funcionando (consulta de rutas) si el usuario lo niega. No guardar contraseñas en texto plano ni exponer datos personales de otros usuarios.

10. Errores y conectividad: nunca mostrar errores técnicos al usuario. Mostrar mensajes claros en español que indiquen qué pasó y qué hacer. Si no hay internet, indicarlo y mostrar la última información disponible de rutas.

11. Código y estructura: mantener la estructura simple, organizada por funcionalidad (auth, rutas, mapa, notificaciones, admin). Preferir funciones y componentes pequeños. No agregar librerías para lo que se resuelve con pocas líneas de código.

12. Testing: tests unitarios con Jest o Vitest para la lógica de negocio, especialmente el cálculo del ETA, la detección de proximidad y las reglas de permisos. No se exige cobertura mínima, pero esa lógica debe tener tests.

13. Alcance inicial: solo las rutas seleccionadas para el proyecto, no todas las del municipio. Mantener los costos dentro del presupuesto estimado del acta.