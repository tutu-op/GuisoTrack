-- Esquema de base de datos: control de ventas de tortas de guisado
-- Diseñado desde el inicio para soportar múltiples sucursales.

CREATE TABLE IF NOT EXISTS sucursales (
  id SERIAL PRIMARY KEY,
  nombre TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS guisados (
  id SERIAL PRIMARY KEY,
  nombre TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS aguas (
  id SERIAL PRIMARY KEY,
  nombre TEXT NOT NULL UNIQUE
);

-- Un registro por sucursal y día
CREATE TABLE IF NOT EXISTS ventas_dia (
  id SERIAL PRIMARY KEY,
  sucursal_id INTEGER NOT NULL REFERENCES sucursales(id),
  fecha DATE NOT NULL,
  UNIQUE (sucursal_id, fecha)
);

-- El costo del pan varía seguido y aplica por igual a toda torta sin importar
-- el guisado, así que se captura una sola vez por día en vez de repetirlo.
ALTER TABLE ventas_dia ADD COLUMN IF NOT EXISTS costo_pan_unitario NUMERIC(10,2) NOT NULL DEFAULT 0;

-- Guisados vendidos ese día (cantidad variable por día, sin límite fijo)
CREATE TABLE IF NOT EXISTS venta_guisado (
  id SERIAL PRIMARY KEY,
  venta_dia_id INTEGER NOT NULL REFERENCES ventas_dia(id) ON DELETE CASCADE,
  guisado_id INTEGER NOT NULL REFERENCES guisados(id),
  cantidad INTEGER NOT NULL DEFAULT 0,
  precio_venta NUMERIC(10,2) NOT NULL DEFAULT 0,
  costo_produccion NUMERIC(10,2) NOT NULL DEFAULT 0
);

-- Aguas vendidas ese día
CREATE TABLE IF NOT EXISTS venta_agua (
  id SERIAL PRIMARY KEY,
  venta_dia_id INTEGER NOT NULL REFERENCES ventas_dia(id) ON DELETE CASCADE,
  agua_id INTEGER NOT NULL REFERENCES aguas(id),
  cantidad INTEGER NOT NULL DEFAULT 0,
  precio_venta NUMERIC(10,2) NOT NULL DEFAULT 0,
  costo_produccion NUMERIC(10,2) NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_venta_guisado_dia ON venta_guisado(venta_dia_id);
CREATE INDEX IF NOT EXISTS idx_venta_agua_dia ON venta_agua(venta_dia_id);
CREATE INDEX IF NOT EXISTS idx_ventas_dia_fecha ON ventas_dia(fecha);

-- Datos iniciales
INSERT INTO sucursales (nombre) VALUES ('Sucursal principal')
  ON CONFLICT (nombre) DO NOTHING;

INSERT INTO aguas (nombre) VALUES
  ('Taro'), ('Jazmín'), ('Horchata'), ('Horchata fresa')
  ON CONFLICT (nombre) DO NOTHING;
