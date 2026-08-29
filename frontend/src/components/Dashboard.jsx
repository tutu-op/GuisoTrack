import React, { useEffect, useState } from 'react';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, LineChart, Line,
} from 'recharts';
import { api } from '../api';

function rangoPorDefecto() {
  const hoy = new Date();
  const hace30 = new Date();
  hace30.setDate(hoy.getDate() - 30);
  return { desde: hace30.toISOString().slice(0, 10), hasta: hoy.toISOString().slice(0, 10) };
}

export default function Dashboard({ sucursalId, refreshKey, onError }) {
  const [rango, setRango] = useState(rangoPorDefecto());
  const [resumen, setResumen] = useState(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    if (!sucursalId) return;
    setCargando(true);
    api.getResumen({ sucursal_id: sucursalId, ...rango })
      .then(setResumen)
      .catch((err) => onError(err.message))
      .finally(() => setCargando(false));
  }, [sucursalId, rango, refreshKey]);

  if (cargando && !resumen) {
    return <div className="card"><p className="text-muted">Cargando resumen…</p></div>;
  }

  if (!resumen || resumen.por_dia.length === 0) {
    return (
      <div className="card">
        <div className="empty-state">
          <span className="eyebrow">Sin datos todavía</span>
          <p>Registra tu primera venta en la pestaña "Registrar venta" para ver el dashboard.</p>
        </div>
      </div>
    );
  }

  const guisadoTop = resumen.ranking_guisados[0];
  const aguaTop = resumen.ranking_aguas[0];

  return (
    <div>
      <div className="card" style={{ display: 'flex', gap: 16, alignItems: 'flex-end', flexWrap: 'wrap' }}>
        <div>
          <label className="text-muted" htmlFor="desde">Desde</label><br />
          <input id="desde" type="date" value={rango.desde}
            onChange={(e) => setRango({ ...rango, desde: e.target.value })}
            style={{ border: '1px solid var(--color-line)', borderRadius: 6, padding: '7px 10px' }} />
        </div>
        <div>
          <label className="text-muted" htmlFor="hasta">Hasta</label><br />
          <input id="hasta" type="date" value={rango.hasta}
            onChange={(e) => setRango({ ...rango, hasta: e.target.value })}
            style={{ border: '1px solid var(--color-line)', borderRadius: 6, padding: '7px 10px' }} />
        </div>
      </div>

      <div className="stat-row" style={{ marginTop: 16 }}>
        <div className="stat-box">
          <span className="label">Tortas vendidas</span>
          <span className="value">{resumen.totales.tortas_vendidas}</span>
        </div>
        <div className="stat-box chile">
          <span className="label">Ganancia neta</span>
          <span className="value">${resumen.totales.ganancia_total.toFixed(2)}</span>
        </div>
        <div className="stat-box aguacate">
          <span className="label">Guisado estrella</span>
          <span className="value" style={{ fontSize: '1.2rem' }}>{guisadoTop ? guisadoTop.nombre : '—'}</span>
        </div>
        <div className="stat-box" style={{ background: 'var(--color-masa)' }}>
          <span className="label">Agua más pedida</span>
          <span className="value" style={{ fontSize: '1.2rem' }}>{aguaTop ? aguaTop.nombre : '—'}</span>
        </div>
      </div>

      <div className="card">
        <h2>Tortas vendidas por día</h2>
        <div className="chart-wrap">
          <ResponsiveContainer>
            <BarChart data={resumen.por_dia}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-line)" />
              <XAxis dataKey="fecha" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="tortas_vendidas" name="Tortas" fill="var(--color-chile)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="card">
        <h2>Ganancia neta por día</h2>
        <div className="chart-wrap">
          <ResponsiveContainer>
            <LineChart data={resumen.por_dia}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-line)" />
              <XAxis dataKey="fecha" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip formatter={(v) => `$${Number(v).toFixed(2)}`} />
              <Line type="monotone" dataKey="ganancia" name="Ganancia" stroke="var(--color-aguacate)" strokeWidth={2} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <h2>Guisados más vendidos</h2>
          <table>
            <thead>
              <tr><th>Guisado</th><th>Cantidad</th><th>Ganancia</th></tr>
            </thead>
            <tbody>
              {resumen.ranking_guisados.map((g) => (
                <tr key={g.nombre}>
                  <td>{g.nombre}</td>
                  <td>{g.cantidad_total}</td>
                  <td>${Number(g.ganancia_total).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="card">
          <h2>Aguas más pedidas</h2>
          <table>
            <thead>
              <tr><th>Agua</th><th>Cantidad</th><th>Ganancia</th></tr>
            </thead>
            <tbody>
              {resumen.ranking_aguas.map((a) => (
                <tr key={a.nombre}>
                  <td>{a.nombre}</td>
                  <td>{a.cantidad_total}</td>
                  <td>${Number(a.ganancia_total).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
