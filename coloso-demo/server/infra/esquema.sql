-- COLOSO · esquema de la base de datos. Se ejecuta al arrancar y no borra nada.

-- Estado de la operación: un documento con órdenes, cortes, inventario y precios. «rev» sube con cada cambio.
CREATE TABLE IF NOT EXISTS estado (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  rev BIGINT NOT NULL,
  datos TEXT NOT NULL,
  actualizado TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Historial: quién hizo cada cambio, cuándo y con qué datos. Solo se agrega.
CREATE TABLE IF NOT EXISTS movimientos (
  id BIGSERIAL PRIMARY KEY,
  accion_id TEXT NOT NULL UNIQUE,
  rev BIGINT NOT NULL,
  usuario_id TEXT NOT NULL,
  area TEXT NOT NULL,
  tipo TEXT NOT NULL,
  datos JSONB NOT NULL,
  creado TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS movimientos_usuario ON movimientos (usuario_id, creado);

-- Pedido a medio escribir: cada usuario tiene el suyo.
CREATE TABLE IF NOT EXISTS borradores (
  usuario_id TEXT PRIMARY KEY,
  datos TEXT NOT NULL,
  actualizado TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Copia diaria del estado, tomada antes del primer cambio del día. Se guardan 30.
CREATE TABLE IF NOT EXISTS copias (
  dia DATE PRIMARY KEY,
  rev BIGINT NOT NULL,
  datos TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS cuentas (
  usuario_id TEXT PRIMARY KEY,
  clave TEXT NOT NULL,
  activa BOOLEAN NOT NULL DEFAULT true,
  cambiar BOOLEAN NOT NULL DEFAULT true,
  actualizada TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sesiones (
  huella TEXT PRIMARY KEY,
  usuario_id TEXT NOT NULL REFERENCES cuentas (usuario_id) ON DELETE CASCADE,
  vence TIMESTAMPTZ NOT NULL,
  creada TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Llave de autorización de Martha, cifrada en un solo sentido.
CREATE TABLE IF NOT EXISTS secretos (
  nombre TEXT PRIMARY KEY,
  clave TEXT NOT NULL
);
