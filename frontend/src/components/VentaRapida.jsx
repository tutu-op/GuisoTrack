import React, { useEffect, useState } from 'react';
import { api } from '../api';

function hoyISO() {
  return new Date().toISOString().slice(0, 10);
}

export default function VentaRapida({ sucursalId, onVenta, onError }) {
  const [dia, setDia] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [pendientes, setPendientes] = useState({}); // nombre -> true mientras se guarda el tap

  const fecha = hoyISO();

  const cargar = () => {
    setCargando(true);
    api.getVentas({ sucursal_id: sucursalId, desde: fecha, hasta: fecha })
      .then((rows) => setDia(rows[0] || null))
      .catch((err) => onError(err.message))
      .finally(() => setCargando(false));
  };

  useEffect(() => { if (sucursalId) cargar(); }, [sucursalId]);

  const tap = async (tipo, nombre, delta) => {
    const key = `${tipo}-${nombre}`;
    setPendientes((p) => ({ ...p, [key]: true }));

    // Actualización optimista: se ve el cambio de inmediato en pantalla.
    setDia((prev) => {
      if (!prev) return prev;
      const lista = tipo === 'guisado' ? 'guisados' : 'aguas';
      return {
        ...prev,
        [lista]: prev[lista].map((it) => it.nombre === nombre
          ? { ...it, cantidad: Math.max(0, it.cantidad + delta) }
          : it),
      };
    });

    try {
      await api.incrementarItem({ sucursal_id: sucursalId, fecha, tipo, nombre, delta });
      onVenta();
    } catch (err) {
      onError(err.message);
      cargar(); // si falló, recarga los datos reales para no dejar la pantalla desincronizada
    } finally {
      setPendientes((p) => ({ ...p, [key]: false }));
    }
  };

  if (cargando) return <div className="card"><p className="text-muted">Cargando…</p></div>;

  if (!dia) {
    return (
      <div className="card">
        <div className="empty-state">
          <span className="eyebrow">Todavía no configuras el día de hoy</span>
          <p>Ve a "Preparar día" y da de alta los guisados y aguas de hoy (con su precio y costo). Luego regresa aquí para ir marcando cada venta con un tap.</p>
        </div>
      </div>
    );
  }

  const tortasHoy = dia.guisados.reduce((a, g) => a + g.cantidad, 0);
  const aguasHoy = dia.aguas.reduce((a, g) => a + g.cantidad, 0);

  const renderBoton = (tipo, item) => {
    const key = `${tipo}-${item.nombre}`;
    const ocupado = !!pendientes[key];
    return (
      <div className="tap-card" key={item.nombre}>
        <div className="tap-nombre">{item.nombre}</div>
        <div className="tap-precio">${Number(item.precio_venta).toFixed(2)}</div>
        <div className="tap-controles">
          <button
            type="button"
            className="tap-btn tap-btn-menos"
            disabled={ocupado || item.cantidad === 0}
            onClick={() => tap(tipo, item.nombre, -1)}
            aria-label={`Quitar una venta de ${item.nombre}`}
          >
            −
          </button>
          <span className="tap-cantidad">{item.cantidad}</span>
          <button
            type="button"
            className="tap-btn tap-btn-mas"
            disabled={ocupado}
            onClick={() => tap(tipo, item.nombre, 1)}
            aria-label={`Agregar una venta de ${item.nombre}`}
          >
            +
          </button>
        </div>
      </div>
    );
  };

  return (
    <div>
      <div className="stat-row">
        <div className="stat-box chile">
          <span className="label">Tortas hoy</span>
          <span className="value">{tortasHoy}</span>
        </div>
        <div className="stat-box aguacate">
          <span className="label">Aguas hoy</span>
          <span className="value">{aguasHoy}</span>
        </div>
      </div>

      <div className="card">
        <h2>Guisados</h2>
        <div className="tap-grid">
          {dia.guisados.map((g) => renderBoton('guisado', g))}
        </div>
      </div>

      <div className="card">
        <h2>Agua fresca</h2>
        <div className="tap-grid">
          {dia.aguas.map((a) => renderBoton('agua', a))}
        </div>
      </div>
    </div>
  );
}
