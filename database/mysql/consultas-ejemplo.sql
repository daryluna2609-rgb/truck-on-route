-- Consultas de ejemplo para informes.
USE truck_on_rute;

-- Recorridos por ruta en los últimos 30 días, con duración promedio en minutos.
SELECT ruta_nombre,
       COUNT(*)                                          AS recorridos,
       ROUND(AVG(TIMESTAMPDIFF(MINUTE, inicio, fin)), 0) AS duracion_promedio_min
FROM recorridos
WHERE estado = 'finished' AND inicio >= NOW() - INTERVAL 30 DAY
GROUP BY ruta_nombre
ORDER BY recorridos DESC;

-- Recorridos cerrados automáticamente (posible olvido de finalizar o falla del GPS).
SELECT id, ruta_nombre, camion_nombre, inicio, fin
FROM recorridos
WHERE motivo_fin = 'auto'
ORDER BY inicio DESC;

-- Avisos enviados por colonia.
SELECT c.nombre AS colonia, COUNT(*) AS avisos
FROM avisos_enviados a
JOIN colonias c ON c.id = a.colonia_id
GROUP BY c.nombre
ORDER BY avisos DESC;

-- Usuarios suscritos a avisos por colonia.
SELECT c.nombre AS colonia, COUNT(u.id) AS usuarios_con_avisos
FROM colonias c
LEFT JOIN usuarios u ON u.colonia_id = c.id AND u.notificaciones_activas
GROUP BY c.nombre;
