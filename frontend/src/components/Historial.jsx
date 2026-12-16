import React, { useEffect, useState } from 'react';
import { api } from '../api';
import { IconTrash, IconChevron, IconHistory } from './Icons.jsx';

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

function gananciaDia(dia) {
  // Guisados: costo_produccion es el total de la olla del día.
  // Aguas: costo_produccion es por bote, así que se multiplica por la cantidad.
  const suma = (arr) => arr.reduce((acc, f) => acc + (f.cantidad * f.precio_venta - f.costo_produccion), 0);
  const sumaAguas = (arr) => arr.reduce((acc, f) => acc + f.cantidad * (f.precio_venta - f.costo_produccion), 0);
  const costoPanTotal = tortasDia(dia) * Number(dia.costo_pan_unitario || 0);
  return suma(dia.guisados) + sumaAguas(dia.aguas) - costoPanTotal;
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

  if (cargando) {
    return (
      <div className="card">
        <div className="skeleton" style={{ width: '30%' }} />
        <div className="skeleton" />
        <div className="skeleton" style={{ width: '60%' }} />
      </div>
    );
  }

  if (ventas.length === 0) {
    return (
      <div className="card">
        <div className="empty-state">
          <div className="empty-icon"><IconHistory size={30} /></div>
          <span className="eyebrow">Todavía no hay registros</span>
          <p>Los días que registres van a aparecer aquí.</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      {ventas.map((dia) => {
        const [, m, d] = String(dia.fecha).slice(0, 10).split('-');
        const ganancia = gananciaDia(dia);
        const open = abierto === dia.id;
        return (
          <div className="card" key={dia.id}>
            <div className="hist-row">
              <button
                type="button"
                className="hist-row"
                aria-expanded={open}
                onClick={() => setAbierto(open ? null : dia.id)}
              >
                <div className="hist-date">
                  <div className="hist-day"><b>{d}</b><small>{MESES[Number(m) - 1] || ''}</small></div>
                  <div>
                    <strong>{String(dia.fecha).slice(0, 10)}</strong>
                    <div className="hist-meta">
                      <span className="chip">{tortasDia(dia)} tortas</span>
                      <span className="chip green num">ganancia ${ganancia.toFixed(2)}</span>
                    </div>
                  </div>
                </div>
                <IconChevron className={`chev ${open ? 'open' : ''}`} />
              </button>
              <button
                className="btn btn-danger btn-icon"
                onClick={() => borrar(dia.id)}
                aria-label={`Borrar registro del ${dia.fecha}`}
                title="Borrar"
              >
                <IconTrash size={18} />
              </button>
            </div>

            {open && (
              <div className="ticket" style={{ marginTop: 16 }}>
                <div className="ticket-title">Detalle — {String(dia.fecha).slice(0, 10)}</div>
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
                  <div className="ticket-line neg">
                    <span>Pan ({tortasDia(dia)} × ${Number(dia.costo_pan_unitario).toFixed(2)})</span>
                    <span>−${(tortasDia(dia) * Number(dia.costo_pan_unitario)).toFixed(2)}</span>
                  </div>
                )}
                <div className="ticket-line total">
                  <span>Ganancia neta del día</span>
                  <span>${ganancia.toFixed(2)}</span>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
