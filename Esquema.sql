-- Truck on Rute — esquema completo (DDL) de la base de datos MySQL 8
-- Une database/mysql/schema.sql (tablas del dominio) y database/mysql/web.sql (cuentas, dispositivos y push).

-- Truck on Rute — base de datos relacional (MySQL 8).
-- La escriben solo las Cloud Functions, que replican aquí lo que ocurre en Firestore.
-- Los IDs son los mismos que los documentos de Firestore. Ubicaciones y avisos no llevan llave
-- foránea a recorridos: los triggers son asíncronos y pueden llegar en otro orden.

CREATE DATABASE IF NOT EXISTS truck_on_rute
  CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
USE truck_on_rute;

CREATE TABLE IF NOT EXISTS colonias (
  id          VARCHAR(64)  NOT NULL PRIMARY KEY,
  nombre      VARCHAR(80)  NOT NULL,
  lat         DECIMAL(9,6) NOT NULL,
  lng         DECIMAL(9,6) NOT NULL,
  activa      BOOLEAN      NOT NULL DEFAULT TRUE,
  actualizado DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)
);

CREATE TABLE IF NOT EXISTS rutas (
  id           VARCHAR(64) NOT NULL PRIMARY KEY,
  nombre       VARCHAR(80) NOT NULL,
  dias         VARCHAR(20) NOT NULL COMMENT 'Días ISO separados por coma: 1=lunes … 7=domingo',
  hora_inicio  TIME        NOT NULL,
  trazo        JSON        NOT NULL COMMENT 'Arreglo de {lat,lng}',
  camion_id    VARCHAR(64) NULL,
  activa       BOOLEAN     NOT NULL DEFAULT TRUE,
  actualizado  DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)
);

-- Colonias que cubre cada ruta, en el orden del recorrido.
CREATE TABLE IF NOT EXISTS ruta_colonias (
  ruta_id    VARCHAR(64)      NOT NULL,
  colonia_id VARCHAR(64)      NOT NULL,
  orden      TINYINT UNSIGNED NOT NULL,
  PRIMARY KEY (ruta_id, colonia_id),
  CONSTRAINT fk_rc_ruta FOREIGN KEY (ruta_id) REFERENCES rutas(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS camiones (
  id                VARCHAR(64) NOT NULL PRIMARY KEY,
  nombre            VARCHAR(40) NOT NULL,
  placas            VARCHAR(40) NOT NULL,
  ruta_id           VARCHAR(64) NULL,
  recorrido_activo  VARCHAR(64) NULL,
  ultima_ubicacion  DATETIME(3) NULL,
  activo            BOOLEAN     NOT NULL DEFAULT TRUE,
  actualizado       DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)
);

CREATE TABLE IF NOT EXISTS recorridos (
  id              VARCHAR(64) NOT NULL PRIMARY KEY,
  ruta_id         VARCHAR(64) NOT NULL,
  camion_id       VARCHAR(64) NOT NULL,
  ruta_nombre     VARCHAR(80) NOT NULL,
  camion_nombre   VARCHAR(40) NOT NULL,
  estado          ENUM('active','finished') NOT NULL,
  inicio          DATETIME(3) NULL,
  fin             DATETIME(3) NULL,
  motivo_fin      ENUM('manual','auto') NULL,
  INDEX idx_recorridos_ruta (ruta_id, inicio),
  INDEX idx_recorridos_camion (camion_id, inicio)
);

CREATE TABLE IF NOT EXISTS ubicaciones (
  id            VARCHAR(64)  NOT NULL PRIMARY KEY,
  recorrido_id  VARCHAR(64)  NOT NULL,
  lat           DECIMAL(9,6) NOT NULL,
  lng           DECIMAL(9,6) NOT NULL,
  registrada    DATETIME(3)  NOT NULL COMMENT 'Hora reportada por el GPS (UTC)',
  INDEX idx_ubicaciones_recorrido (recorrido_id, registrada)
);

-- Un aviso por recorrido y usuario (FR-015): la llave primaria lo refuerza también aquí.
CREATE TABLE IF NOT EXISTS avisos_enviados (
  recorrido_id VARCHAR(64) NOT NULL,
  usuario_id   VARCHAR(128) NOT NULL,
  colonia_id   VARCHAR(64) NOT NULL,
  enviado      DATETIME(3) NOT NULL,
  PRIMARY KEY (recorrido_id, usuario_id)
);

-- Principio V: solo preferencias; ni correo ni contraseña se guardan aquí.
CREATE TABLE IF NOT EXISTS usuarios (
  id                     VARCHAR(128) NOT NULL PRIMARY KEY,
  colonia_id             VARCHAR(64)  NULL,
  notificaciones_activas BOOLEAN      NOT NULL DEFAULT TRUE,
  creado                 DATETIME(3)  NULL,
  INDEX idx_usuarios_colonia (colonia_id)
);


-- Tablas extra para la página web conectada directo a MySQL (web/).
-- Las cuentas viven aparte de `usuarios` para que esa tabla siga guardando solo preferencias.
USE truck_on_rute;

CREATE TABLE IF NOT EXISTS cuentas (
  id      VARCHAR(128) NOT NULL PRIMARY KEY COMMENT 'Mismo id que usuarios.id',
  correo  VARCHAR(254) NOT NULL UNIQUE,
  hash    VARCHAR(200) NOT NULL COMMENT 'scrypt: sal:hash en hex, nunca la contraseña',
  rol     ENUM('ciudadano','admin') NOT NULL DEFAULT 'ciudadano',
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
