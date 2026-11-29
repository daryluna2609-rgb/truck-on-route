-- Usuario de MySQL con permisos mínimos para las Cloud Functions.
-- Ejecutar como root DESPUÉS de schema.sql, cambiando la contraseña:
--   mysql -u root -p < database/mysql/usuario-app.sql
CREATE USER IF NOT EXISTS 'truck_app'@'%' IDENTIFIED BY 'CAMBIA_ESTA_CONTRASENA';
GRANT SELECT, INSERT, UPDATE, DELETE ON truck_on_rute.* TO 'truck_app'@'%';
FLUSH PRIVILEGES;
