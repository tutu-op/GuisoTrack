import React, { useEffect, useState } from 'react';
import { api } from '../api';

function gananciaDia(dia) {
  const suma = (arr) => arr.reduce((acc, f) => acc + (f.cantidad * f.precio_venta - f.costo_produccion), 0);
  const costoPanTotal = tortasDia(dia) * Number(dia.costo_pan_unitario || 0);
  return suma(dia.guisados) + suma(dia.aguas) - costoPanTotal;
}

function tortasDia(dia) {
  return dia.guisados.reduce((acc, g) => acc + g.cantidad, 0);
}

export default function Historial({ sucursalId, refreshKey, onChange, onError }) {
  const [ventas, setVentas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [abierto, setAbierto] = useState(null);

  useEffect(() => {
    if (!sucursalId) return;
    setCargando(true);
    api.getVentas({ sucursal_id: sucursalId })
      .then(setVentas)
      .catch((err) => onError(err.message))
      .finally(() => setCargando(false));
  }, [sucursalId, refreshKey]);

  const borrar = async (id) => {
    if (!window.confirm('¿Borrar el registro de este día? Esta acción no se puede deshacer.')) return;
    try {
      await api.borrarVenta(id);
      onChange();
    } catch (err) {
      onError(err.message);
    }
  };

  if (cargando) return <div className="card"><p className="text-muted">Cargando historial…</p></div>;

  if (ventas.length === 0) {
    return (
      <div className="card">
        <div className="empty-state">
          <span className="eyebrow">Todavía no hay registros</span>
          <p>Los días que registres van a aparecer aquí.</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      {ventas.map((dia) => (
        <div className="card" key={dia.id}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }}
            onClick={() => setAbierto(abierto === dia.id ? null : dia.id)}>
            <div>
              <strong>{dia.fecha}</strong>
              <span className="text-muted" style={{ marginLeft: 10 }}>
                {tortasDia(dia)} tortas · ganancia ${gananciaDia(dia).toFixed(2)}
              </span>
            </div>
            <button className="btn btn-ghost btn-sm" onClick={(e) => { e.stopPropagation(); borrar(dia.id); }}>
              Borrar
            </button>
          </div>

          {abierto === dia.id && (
            <div className="ticket" style={{ marginTop: 14 }}>
              <div className="ticket-title">Detalle — {dia.fecha}</div>
              {dia.guisados.map((g, i) => (
                <div className="ticket-line" key={`g${i}`}>
                  <span>{g.cantidad} × {g.nombre}</span>
                  <span>${(g.cantidad * g.precio_venta).toFixed(2)}</span>
                </div>
              ))}
              {dia.aguas.map((a, i) => (
                <div className="ticket-line" key={`a${i}`}>
                  <span>{a.cantidad} × Agua de {a.nombre}</span>
                  <span>${(a.cantidad * a.precio_venta).toFixed(2)}</span>
                </div>
              ))}
              {Number(dia.costo_pan_unitario) > 0 && (
                <div className="ticket-line">
                  <span>Pan ({tortasDia(dia)} × ${Number(dia.costo_pan_unitario).toFixed(2)})</span>
                  <span>−${(tortasDia(dia) * Number(dia.costo_pan_unitario)).toFixed(2)}</span>
                </div>
              )}
              <div className="ticket-line total">
                <span>Ganancia neta del día</span>
                <span>${gananciaDia(dia).toFixed(2)}</span>
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
