import React, { useEffect, useState } from 'react';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, AreaChart, Area,
} from 'recharts';
import { api } from '../api';
import { IconSandwich, IconCoin, IconStar, IconCup, IconChart, IconCalendar } from './Icons.jsx';

function rangoPorDefecto() {
  const hoy = new Date();
  const hace30 = new Date();
  hace30.setDate(hoy.getDate() - 30);
  return { desde: hace30.toISOString().slice(0, 10), hasta: hoy.toISOString().slice(0, 10) };
}

const tooltipStyle = {
  contentStyle: { borderRadius: 12, border: '1px solid #EADCC8', boxShadow: '0 8px 24px -12px rgba(42,26,18,.3)', fontFamily: 'Karla' },
  cursor: { fill: 'rgba(194,65,12,0.06)' },
};
const fechaCorta = (f) => String(f).slice(5, 10).split('-').reverse().join('/');

function Ranking({ titulo, Icon, filas, etiqueta }) {
  return (
    <div className="card">
      <h2><Icon size={22} /> {titulo}</h2>
      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>{etiqueta}</th><th>Cantidad</th><th>Ganancia</th></tr>
          </thead>
          <tbody>
            {filas.map((g, i) => (
              <tr key={g.nombre}>
                <td><span className="rank">{i + 1}</span>{g.nombre}</td>
                <td>{g.cantidad_total}</td>
                <td>${Number(g.ganancia_total).toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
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

  const filtros = (
    <div className="card">
      <div className="field-group" style={{ alignItems: 'flex-end', marginBottom: 0 }}>
        <div className="field">
          <label htmlFor="desde"><IconCalendar size={14} style={{ verticalAlign: -2 }} /> Desde</label>
          <input id="desde" className="input" type="date" value={rango.desde}
            onChange={(e) => setRango({ ...rango, desde: e.target.value })} />
        </div>
        <div className="field">
          <label htmlFor="hasta"><IconCalendar size={14} style={{ verticalAlign: -2 }} /> Hasta</label>
          <input id="hasta" className="input" type="date" value={rango.hasta}
            onChange={(e) => setRango({ ...rango, hasta: e.target.value })} />
        </div>
        {cargando && <span className="text-muted" style={{ paddingBottom: 10 }}>Actualizando…</span>}
      </div>
    </div>
  );

  if (cargando && !resumen) {
    return (
      <div className="card">
        <div className="skeleton" style={{ width: '35%' }} />
        <div className="skeleton" />
        <div className="skeleton" style={{ width: '65%' }} />
      </div>
    );
  }

  if (!resumen || resumen.por_dia.length === 0) {
    return (
      <div>
        {filtros}
        <div className="card">
          <div className="empty-state">
            <div className="empty-icon"><IconChart size={30} /></div>
            <span className="eyebrow">Sin datos en este rango</span>
            <p>Registra ventas o ajusta las fechas para ver el dashboard.</p>
          </div>
        </div>
      </div>
    );
  }

  const guisadoTop = resumen.ranking_guisados[0];
  const aguaTop = resumen.ranking_aguas[0];

  return (
    <div>
      {filtros}

      <div className="stat-row" style={{ marginTop: 16 }}>
        <div className="stat-box">
          <div className="stat-icon"><IconSandwich size={20} /></div>
          <span className="label">Tortas vendidas</span>
          <span className="value">{resumen.totales.tortas_vendidas}</span>
        </div>
        <div className="stat-box chile">
          <div className="stat-icon"><IconCoin size={20} /></div>
          <span className="label">Ganancia neta</span>
          <span className="value">${resumen.totales.ganancia_total.toFixed(2)}</span>
        </div>
        <div className="stat-box aguacate">
          <div className="stat-icon"><IconStar size={20} /></div>
          <span className="label">Guisado estrella</span>
          <span className="value small">{guisadoTop ? guisadoTop.nombre : '—'}</span>
        </div>
        <div className="stat-box masa">
          <div className="stat-icon"><IconCup size={20} /></div>
          <span className="label">Agua más pedida</span>
          <span className="value small">{aguaTop ? aguaTop.nombre : '—'}</span>
        </div>
      </div>

      <div className="grid-2" style={{ marginTop: 0 }}>
        <div className="card">
          <h2>Tortas vendidas por día</h2>
          <div className="chart-wrap">
            <ResponsiveContainer>
              <BarChart data={resumen.por_dia} margin={{ left: -16, right: 8, top: 8 }}>
                <defs>
                  <linearGradient id="gBar" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#EA580C" />
                    <stop offset="100%" stopColor="#9A3412" />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#EADCC8" vertical={false} />
                <XAxis dataKey="fecha" tickFormatter={fechaCorta} tick={{ fontSize: 12, fill: '#6B5546' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#6B5546' }} allowDecimals={false} axisLine={false} tickLine={false} />
                <Tooltip {...tooltipStyle} labelFormatter={fechaCorta} />
                <Bar dataKey="tortas_vendidas" name="Tortas" fill="url(#gBar)" radius={[8, 8, 0, 0]} maxBarSize={36} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <h2>Ganancia neta por día</h2>
          <div className="chart-wrap">
            <ResponsiveContainer>
              <AreaChart data={resumen.por_dia} margin={{ left: -8, right: 8, top: 8 }}>
                <defs>
                  <linearGradient id="gArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#3F6B3A" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#3F6B3A" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#EADCC8" vertical={false} />
                <XAxis dataKey="fecha" tickFormatter={fechaCorta} tick={{ fontSize: 12, fill: '#6B5546' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#6B5546' }} axisLine={false} tickLine={false} />
                <Tooltip {...tooltipStyle} labelFormatter={fechaCorta} formatter={(v) => `$${Number(v).toFixed(2)}`} />
                <Area type="monotone" dataKey="ganancia" name="Ganancia" stroke="#3F6B3A" strokeWidth={2.5} fill="url(#gArea)" dot={{ r: 3, fill: '#3F6B3A' }} activeDot={{ r: 6 }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid-2">
        <Ranking titulo="Guisados más vendidos" Icon={IconSandwich} filas={resumen.ranking_guisados} etiqueta="Guisado" />
        <Ranking titulo="Aguas más pedidas" Icon={IconCup} filas={resumen.ranking_aguas} etiqueta="Agua" />
      </div>
    </div>
  );
}
