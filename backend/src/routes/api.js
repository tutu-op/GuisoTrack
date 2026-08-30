const express = require('express');
const { pool } = require('../db');

const router = express.Router();

// ---------- Sucursales ----------

router.get('/sucursales', async (req, res, next) => {
  try {
    const { rows } = await pool.query('SELECT * FROM sucursales ORDER BY id');
    res.json(rows);
  } catch (err) { next(err); }
});

router.post('/sucursales', async (req, res, next) => {
  try {
    const { nombre } = req.body;
    if (!nombre || !nombre.trim()) {
      return res.status(400).json({ error: 'El nombre de la sucursal es requerido.' });
    }
    const { rows } = await pool.query(
      `INSERT INTO sucursales (nombre) VALUES ($1)
       ON CONFLICT (nombre) DO UPDATE SET nombre = EXCLUDED.nombre
       RETURNING *`,
      [nombre.trim()]
    );
    res.status(201).json(rows[0]);
  } catch (err) { next(err); }
});

// ---------- Catálogo (guisados y aguas conocidos, para autocompletar) ----------

router.get('/catalogo', async (req, res, next) => {
  try {
    const guisados = await pool.query('SELECT * FROM guisados ORDER BY nombre');
    const aguas = await pool.query('SELECT * FROM aguas ORDER BY nombre');
    res.json({ guisados: guisados.rows, aguas: aguas.rows });
  } catch (err) { next(err); }
});

// Busca por nombre (case-insensitive) o crea si no existe. Devuelve el id.
async function upsertCatalogo(tabla, nombre, client) {
  const nombreLimpio = nombre.trim();
  const existe = await client.query(
    `SELECT id FROM ${tabla} WHERE LOWER(nombre) = LOWER($1)`,
    [nombreLimpio]
  );
  if (existe.rows.length > 0) return existe.rows[0].id;
  const creado = await client.query(
    `INSERT INTO ${tabla} (nombre) VALUES ($1) RETURNING id`,
    [nombreLimpio]
  );
  return creado.rows[0].id;
}

// ---------- Ventas ----------

// Registrar (o sobrescribir) la venta de un día completo para una sucursal.
router.post('/ventas', async (req, res, next) => {
  const { sucursal_id, fecha, guisados = [], aguas = [], costo_pan_unitario = 0 } = req.body;

  if (!sucursal_id || !fecha) {
    return res.status(400).json({ error: 'sucursal_id y fecha son requeridos.' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Un solo registro por sucursal+fecha: si ya existe, se reemplaza su detalle.
    const ventaDia = await client.query(
      `INSERT INTO ventas_dia (sucursal_id, fecha, costo_pan_unitario) VALUES ($1, $2, $3)
       ON CONFLICT (sucursal_id, fecha) DO UPDATE SET costo_pan_unitario = EXCLUDED.costo_pan_unitario
       RETURNING id`,
      [sucursal_id, fecha, costo_pan_unitario || 0]
    );
    const ventaDiaId = ventaDia.rows[0].id;

    await client.query('DELETE FROM venta_guisado WHERE venta_dia_id = $1', [ventaDiaId]);
    await client.query('DELETE FROM venta_agua WHERE venta_dia_id = $1', [ventaDiaId]);

    for (const g of guisados) {
      if (!g.nombre || !g.nombre.trim()) continue;
      const guisadoId = await upsertCatalogo('guisados', g.nombre, client);
      await client.query(
        `INSERT INTO venta_guisado (venta_dia_id, guisado_id, cantidad, precio_venta, costo_produccion)
         VALUES ($1, $2, $3, $4, $5)`,
        [ventaDiaId, guisadoId, g.cantidad || 0, g.precio_venta || 0, g.costo_produccion || 0]
      );
    }

    for (const a of aguas) {
      if (!a.nombre || !a.nombre.trim()) continue;
      const aguaId = await upsertCatalogo('aguas', a.nombre, client);
      await client.query(
        `INSERT INTO venta_agua (venta_dia_id, agua_id, cantidad, precio_venta, costo_produccion)
         VALUES ($1, $2, $3, $4, $5)`,
        [ventaDiaId, aguaId, a.cantidad || 0, a.precio_venta || 0, a.costo_produccion || 0]
      );
    }

    await client.query('COMMIT');
    res.status(201).json({ id: ventaDiaId, fecha, sucursal_id });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
});

// Listado del histórico, con detalle anidado. Filtros opcionales: sucursal_id, desde, hasta.
router.get('/ventas', async (req, res, next) => {
  try {
    const { sucursal_id, desde, hasta } = req.query;
    const condiciones = [];
    const params = [];

    if (sucursal_id) {
      params.push(sucursal_id);
      condiciones.push(`vd.sucursal_id = $${params.length}`);
    }
    if (desde) {
      params.push(desde);
      condiciones.push(`vd.fecha >= $${params.length}`);
    }
    if (hasta) {
      params.push(hasta);
      condiciones.push(`vd.fecha <= $${params.length}`);
    }
    const where = condiciones.length ? `WHERE ${condiciones.join(' AND ')}` : '';

    const dias = await pool.query(
      `SELECT vd.id, vd.fecha, vd.sucursal_id, vd.costo_pan_unitario, s.nombre AS sucursal_nombre
       FROM ventas_dia vd
       JOIN sucursales s ON s.id = vd.sucursal_id
       ${where}
       ORDER BY vd.fecha DESC`,
      params
    );

    const resultado = [];
    for (const dia of dias.rows) {
      const guisados = await pool.query(
        `SELECT g.nombre, vg.cantidad, vg.precio_venta, vg.costo_produccion
         FROM venta_guisado vg JOIN guisados g ON g.id = vg.guisado_id
         WHERE vg.venta_dia_id = $1 ORDER BY g.nombre`,
        [dia.id]
      );
      const aguas = await pool.query(
        `SELECT a.nombre, va.cantidad, va.precio_venta, va.costo_produccion
         FROM venta_agua va JOIN aguas a ON a.id = va.agua_id
         WHERE va.venta_dia_id = $1 ORDER BY a.nombre`,
        [dia.id]
      );
      resultado.push({ ...dia, guisados: guisados.rows, aguas: aguas.rows });
    }

    res.json(resultado);
  } catch (err) { next(err); }
});

router.delete('/ventas/:id', async (req, res, next) => {
  try {
    await pool.query('DELETE FROM ventas_dia WHERE id = $1', [req.params.id]);
    res.status(204).end();
  } catch (err) { next(err); }
});

// Modo "venta rápida": suma o resta 1 (o el delta indicado) a un ítem del día,
// sin tener que reenviar todo el detalle del día. Pensado para usarse en el
// momento, tap por tap, mientras hay clientes.
router.patch('/ventas/item', async (req, res, next) => {
  const { sucursal_id, fecha, tipo, nombre, delta = 1 } = req.body;

  if (!sucursal_id || !fecha || !tipo || !nombre) {
    return res.status(400).json({ error: 'sucursal_id, fecha, tipo y nombre son requeridos.' });
  }
  if (!['guisado', 'agua'].includes(tipo)) {
    return res.status(400).json({ error: 'tipo debe ser "guisado" o "agua".' });
  }

  const tablaDetalle = tipo === 'guisado' ? 'venta_guisado' : 'venta_agua';
  const tablaCatalogo = tipo === 'guisado' ? 'guisados' : 'aguas';
  const columnaId = tipo === 'guisado' ? 'guisado_id' : 'agua_id';

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const diaRes = await client.query(
      'SELECT id FROM ventas_dia WHERE sucursal_id = $1 AND fecha = $2',
      [sucursal_id, fecha]
    );
    if (diaRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Todavía no hay un día configurado. Primero registra la venta base del día.' });
    }
    const ventaDiaId = diaRes.rows[0].id;

    const catalogoRes = await client.query(
      `SELECT id FROM ${tablaCatalogo} WHERE LOWER(nombre) = LOWER($1)`,
      [nombre]
    );
    if (catalogoRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: `"${nombre}" no está en el catálogo todavía.` });
    }
    const itemId = catalogoRes.rows[0].id;

    const filaRes = await client.query(
      `SELECT id, cantidad FROM ${tablaDetalle} WHERE venta_dia_id = $1 AND ${columnaId} = $2`,
      [ventaDiaId, itemId]
    );

    let filaActualizada;
    if (filaRes.rows.length === 0) {
      const nuevaCantidad = Math.max(0, delta);
      const insertado = await client.query(
        `INSERT INTO ${tablaDetalle} (venta_dia_id, ${columnaId}, cantidad, precio_venta, costo_produccion)
         VALUES ($1, $2, $3, 0, 0) RETURNING cantidad`,
        [ventaDiaId, itemId, nuevaCantidad]
      );
      filaActualizada = insertado.rows[0];
    } else {
      const nuevaCantidad = Math.max(0, filaRes.rows[0].cantidad + delta);
      const actualizado = await client.query(
        `UPDATE ${tablaDetalle} SET cantidad = $1 WHERE id = $2 RETURNING cantidad`,
        [nuevaCantidad, filaRes.rows[0].id]
      );
      filaActualizada = actualizado.rows[0];
    }

    await client.query('COMMIT');
    res.json({ nombre, cantidad: filaActualizada.cantidad });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
});

// ---------- Resumen / dashboard ----------

router.get('/resumen', async (req, res, next) => {
  try {
    const { sucursal_id, desde, hasta } = req.query;
    const condiciones = [];
    const params = [];

    if (sucursal_id) {
      params.push(sucursal_id);
      condiciones.push(`vd.sucursal_id = $${params.length}`);
    }
    if (desde) {
      params.push(desde);
      condiciones.push(`vd.fecha >= $${params.length}`);
    }
    if (hasta) {
      params.push(hasta);
      condiciones.push(`vd.fecha <= $${params.length}`);
    }
    const where = condiciones.length ? `WHERE ${condiciones.join(' AND ')}` : '';

    // Ventas por día (para gráfico de tendencia): tortas vendidas y ganancia neta.
    // El costo del pan se resta aparte porque aplica por pieza, sin importar el guisado.
    const porDia = await pool.query(
      `SELECT
         vd.fecha,
         vd.costo_pan_unitario,
         COALESCE(SUM(vg.cantidad), 0)::int AS tortas_vendidas,
         COALESCE(SUM(vg.cantidad * vg.precio_venta) - SUM(vg.costo_produccion), 0)::numeric AS ganancia_guisados_bruta,
         COALESCE((SELECT SUM(va.cantidad * va.precio_venta) - SUM(va.costo_produccion)
                   FROM venta_agua va WHERE va.venta_dia_id = vd.id), 0)::numeric AS ganancia_aguas
       FROM ventas_dia vd
       LEFT JOIN venta_guisado vg ON vg.venta_dia_id = vd.id
       ${where}
       GROUP BY vd.id, vd.fecha, vd.costo_pan_unitario
       ORDER BY vd.fecha ASC`,
      params
    );

    // Ranking de guisados: cantidad vendida y ganancia generada (ya con el costo del pan descontado,
    // para que la comparación entre guisados sea justa).
    const guisadosWhere = where.replace(/vd\./g, 'vd.');
    const rankingGuisados = await pool.query(
      `SELECT
         g.nombre,
         SUM(vg.cantidad)::int AS cantidad_total,
         SUM(vg.cantidad * (vg.precio_venta - vd.costo_pan_unitario) - vg.costo_produccion)::numeric AS ganancia_total
       FROM venta_guisado vg
       JOIN guisados g ON g.id = vg.guisado_id
       JOIN ventas_dia vd ON vd.id = vg.venta_dia_id
       ${guisadosWhere}
       GROUP BY g.nombre
       ORDER BY cantidad_total DESC`,
      params
    );

    const rankingAguas = await pool.query(
      `SELECT
         a.nombre,
         SUM(va.cantidad)::int AS cantidad_total,
         SUM(va.cantidad * va.precio_venta - va.costo_produccion)::numeric AS ganancia_total
       FROM venta_agua va
       JOIN aguas a ON a.id = va.agua_id
       JOIN ventas_dia vd ON vd.id = va.venta_dia_id
       ${guisadosWhere}
       GROUP BY a.nombre
       ORDER BY cantidad_total DESC`,
      params
    );

    const totales = porDia.rows.reduce(
      (acc, d) => {
        const costoPanDia = d.tortas_vendidas * Number(d.costo_pan_unitario);
        acc.tortas_vendidas += d.tortas_vendidas;
        acc.ganancia_total += Number(d.ganancia_guisados_bruta) - costoPanDia + Number(d.ganancia_aguas);
        return acc;
      },
      { tortas_vendidas: 0, ganancia_total: 0 }
    );

    res.json({
      por_dia: porDia.rows.map((d) => {
        const costoPanDia = d.tortas_vendidas * Number(d.costo_pan_unitario);
        return {
          fecha: d.fecha,
          tortas_vendidas: d.tortas_vendidas,
          ganancia: Number(d.ganancia_guisados_bruta) - costoPanDia + Number(d.ganancia_aguas),
        };
      }),
      ranking_guisados: rankingGuisados.rows,
      ranking_aguas: rankingAguas.rows,
      totales,
    });
  } catch (err) { next(err); }
});

module.exports = router;
