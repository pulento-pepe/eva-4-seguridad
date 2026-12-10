-- ============================================================
--  TI3062-05 · Tienda Aurora
--  Esquema de base de datos MariaDB 10.11
--  Base: ti3062_05   Usuario de aplicación: tienda05@10.0.5.181
--
--  Ejecutar como root en bd-05:
--    sudo mariadb < schema.sql
--
--  El usuario de aplicación NO se crea aquí con contraseña real:
--  usar el bloque final reemplazando <CLAVE_SEGURA> y ejecutarlo
--  por separado para no dejar la clave en el repositorio.
-- ============================================================

CREATE DATABASE IF NOT EXISTS ti3062_05
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE ti3062_05;

-- ------------------------------------------------------------
-- Catálogo
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS categorias (
  id          TINYINT UNSIGNED NOT NULL AUTO_INCREMENT,
  nombre      VARCHAR(60)  NOT NULL,
  descripcion VARCHAR(180) NOT NULL DEFAULT '',
  activa      BOOLEAN      NOT NULL DEFAULT TRUE,
  PRIMARY KEY (id),
  UNIQUE KEY uq_categorias_nombre (nombre)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS productos (
  id           SMALLINT UNSIGNED NOT NULL AUTO_INCREMENT,
  categoria_id TINYINT UNSIGNED  NOT NULL,
  nombre       VARCHAR(90)  NOT NULL,
  descripcion  VARCHAR(240) NOT NULL DEFAULT '',
  precio       DECIMAL(10,2) NOT NULL,
  stock        SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  activo       BOOLEAN      NOT NULL DEFAULT TRUE,
  creado_en    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_productos_categoria (categoria_id),
  CONSTRAINT fk_productos_categoria FOREIGN KEY (categoria_id)
    REFERENCES categorias (id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT chk_productos_precio CHECK (precio >= 0)
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- Clientes y pedidos
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS clientes (
  id        INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nombre    VARCHAR(80)  NOT NULL,
  email     VARCHAR(120) NOT NULL,
  telefono  VARCHAR(20)  NOT NULL DEFAULT '',
  creado_en DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_clientes_email (email)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS pedidos (
  id              BIGINT UNSIGNED  NOT NULL AUTO_INCREMENT,
  cliente_id      INT UNSIGNED     NOT NULL,
  producto_id     SMALLINT UNSIGNED NOT NULL,
  cantidad        SMALLINT UNSIGNED NOT NULL,
  precio_unitario DECIMAL(10,2)    NOT NULL,
  total           DECIMAL(12,2)    NOT NULL,
  estado          ENUM('pendiente','pagado','enviado','entregado','cancelado')
                  NOT NULL DEFAULT 'pendiente',
  observacion     VARCHAR(240)     NOT NULL DEFAULT '',
  creado_en       DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en  DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP
                  ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_pedidos_cliente (cliente_id),
  KEY idx_pedidos_producto (producto_id),
  KEY idx_pedidos_estado (estado),
  KEY idx_pedidos_fecha (creado_en),
  CONSTRAINT fk_pedidos_cliente FOREIGN KEY (cliente_id)
    REFERENCES clientes (id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_pedidos_producto FOREIGN KEY (producto_id)
    REFERENCES productos (id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT chk_pedidos_cantidad CHECK (cantidad > 0),
  CONSTRAINT chk_pedidos_precio CHECK (precio_unitario >= 0),
  CONSTRAINT chk_pedidos_total CHECK (total >= 0)
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- Vista de apoyo para métricas (solo lectura)
-- ------------------------------------------------------------
CREATE OR REPLACE VIEW v_ventas_por_producto AS
SELECT
  p.id                AS producto_id,
  p.nombre            AS producto,
  c.nombre            AS categoria,
  COUNT(pd.id)        AS pedidos,
  COALESCE(SUM(pd.cantidad), 0) AS unidades,
  COALESCE(SUM(pd.total), 0)    AS venta_total
FROM productos p
JOIN categorias c ON c.id = p.categoria_id
LEFT JOIN pedidos pd
  ON pd.producto_id = p.id
 AND pd.estado <> 'cancelado'
GROUP BY p.id, p.nombre, c.nombre;

-- ------------------------------------------------------------
-- Catálogo inicial (datos del negocio, no de demostración)
-- ------------------------------------------------------------
INSERT INTO categorias (id, nombre, descripcion) VALUES
  (1, 'Textiles',    'Tejidos a telar y lana de oveja de la Región de Coquimbo'),
  (2, 'Cerámica',    'Piezas modeladas y esmaltadas a mano'),
  (3, 'Madera',      'Utensilios y tablas talladas en madera nativa'),
  (4, 'Joyería',     'Orfebrería en plata y cobre con piedras locales')
ON DUPLICATE KEY UPDATE descripcion = VALUES(descripcion);

INSERT INTO productos (id, categoria_id, nombre, descripcion, precio, stock) VALUES
  (1, 1, 'Manta de telar aurora',   'Manta 1,5 x 2 m en lana natural teñida con cochinilla', 48990, 12),
  (2, 1, 'Chal de lana merino',     'Chal liviano tejido a mano con terminación en flecos',   24990, 20),
  (3, 2, 'Juego de tazas del valle','Cuatro tazas de gres esmaltadas en tonos arena',         18990, 18),
  (4, 2, 'Jarrón greda costera',    'Jarrón de 30 cm modelado a torno y cocido a 1.100 °C',   32990,  8),
  (5, 3, 'Tabla de servir nogal',   'Tabla de 45 x 25 cm con aceite de linaza alimentario',   27990, 15),
  (6, 3, 'Cucharas de laurel',      'Set de tres cucharas talladas y lijadas a mano',          9990, 30),
  (7, 4, 'Aros de plata y lapislázuli', 'Aros de plata 950 con piedra de lapislázuli',         21990, 25),
  (8, 4, 'Pulsera de cobre martillado', 'Pulsera ajustable de cobre con acabado mate',          14990, 22)
ON DUPLICATE KEY UPDATE
  nombre = VALUES(nombre), precio = VALUES(precio), stock = VALUES(stock);

-- Clientes y pedidos de ejemplo: permiten validar el listado y las métricas
-- apenas se despliega la aplicación. Pueden eliminarse en producción.
INSERT INTO clientes (id, nombre, email, telefono) VALUES
  (1, 'María Fernanda Rojas', 'maria.rojas@example.cl', '+56 9 6123 4501'),
  (2, 'Diego Álvarez',        'diego.alvarez@example.cl', '+56 9 7345 8820'),
  (3, 'Camila Torres',        'camila.torres@example.cl', '+56 9 8890 1276')
ON DUPLICATE KEY UPDATE nombre = VALUES(nombre);

INSERT INTO pedidos (cliente_id, producto_id, cantidad, precio_unitario, total, estado, observacion, creado_en) VALUES
  (1, 1, 1, 48990, 48990, 'pagado',    'Regalo de aniversario, envolver', NOW() - INTERVAL 6 DAY),
  (2, 3, 2, 18990, 37980, 'enviado',   'Entrega en La Serena centro',     NOW() - INTERVAL 4 DAY),
  (3, 7, 1, 21990, 21990, 'entregado', 'Incluir boleta electrónica',      NOW() - INTERVAL 2 DAY),
  (1, 5, 1, 27990, 27990, 'pendiente', 'Retiro en taller',                NOW() - INTERVAL 1 DAY),
  (2, 6, 3,  9990, 29970, 'pendiente', 'Sin observaciones',               NOW());

-- ------------------------------------------------------------
-- Usuario de aplicación con mínimo privilegio
-- Ejecutar por separado, reemplazando <CLAVE_SEGURA>.
-- Host exacto 10.0.5.181 (web-05). Sin ALL y sin '%'.
-- ------------------------------------------------------------
-- CREATE USER IF NOT EXISTS 'tienda05'@'10.0.5.181' IDENTIFIED BY '<CLAVE_SEGURA>';
-- GRANT SELECT, INSERT, UPDATE, DELETE ON ti3062_05.* TO 'tienda05'@'10.0.5.181';
-- FLUSH PRIVILEGES;
--
-- Verificación esperada:
--   SHOW GRANTS FOR 'tienda05'@'10.0.5.181';
--   +-------------------------------------------------------------------------+
--   | GRANT USAGE ON *.* TO `tienda05`@`10.0.5.181` ...                        |
--   | GRANT SELECT, INSERT, UPDATE, DELETE ON `ti3062_05`.* TO ...            |
--   +-------------------------------------------------------------------------+
