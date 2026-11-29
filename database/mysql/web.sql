-- Tablas extra para la página web conectada directo a MySQL (web/).
-- Las cuentas viven aparte de `usuarios` para que esa tabla siga guardando solo preferencias.
USE truck_on_rute;

CREATE TABLE IF NOT EXISTS cuentas (
  id      VARCHAR(128) NOT NULL PRIMARY KEY COMMENT 'Mismo id que usuarios.id',
  correo  VARCHAR(254) NOT NULL UNIQUE,
  hash    VARCHAR(200) NOT NULL COMMENT 'scrypt: sal:hash en hex, nunca la contraseña',
  rol     ENUM('ciudadano','admin') NOT NULL DEFAULT 'ciudadano',
  nombre   VARCHAR(100) NULL COMMENT 'Perfil: lo escribe el propio usuario',
  telefono VARCHAR(20)  NULL COMMENT 'Perfil: 10 dígitos, opcional',
  creado  DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
);

-- Token del dispositivo GPS de cada camión; se guarda solo su SHA-256.
CREATE TABLE IF NOT EXISTS dispositivos (
  camion_id  VARCHAR(64) NOT NULL PRIMARY KEY,
  token_hash CHAR(64)    NOT NULL UNIQUE
);

-- Tokens de notificación (Expo Push) de los teléfonos de cada ciudadano.
CREATE TABLE IF NOT EXISTS push_tokens (
  token      VARCHAR(255) NOT NULL PRIMARY KEY,
  usuario_id VARCHAR(128) NOT NULL,
  creado     DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  INDEX idx_push_usuario (usuario_id)
);
