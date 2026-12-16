import React, { useEffect, useMemo, useState } from 'react';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell,
} from 'recharts';
import { api } from '../api';
import { IconCoin, IconSandwich, IconCup, IconStar, IconAlert, IconChart, IconCalendar } from './Icons.jsx';

// Análisis calculado en el navegador a partir de /api/ventas (solo lectura).
// Reglas de costo: guisados = costo total de la olla del día; aguas = costo por bote.

const DIAS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const money = (n) => `$${Math.round(n).toLocaleString('es-MX')}`;
const money2 = (n) => `$${Number(n).toFixed(2)}`;
const clave = (s) => String(s).trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const bonito = (s) => s.charAt(0).toUpperCase() + s.slice(1);

const tooltipStyle = {
  contentStyle: { borderRadius: 12, border: '1px solid #EADCC8', fontFamily: 'Karla' },
  cursor: { fill: 'rgba(194,65,12,0.06)' },
};

// Detecta nombres casi iguales (p. ej. "papa chorizo" / "papas con chorizo").
function parecidos(a, b) {
  const t = (s) => s.split(/\s+/).filter((w) => !['con', 'de', 'en', 'a', 'la', 'el'].includes(w)).map((w) => w.replace(/s$/, ''));
  const A = t(a).join(' '); const B = t(b).join(' ');
  return A === B || (A.length > 3 && B.length > 3 && (A.includes(B) || B.includes(A)));
}

function analizar(ventas) {
  const dias = ventas.map((v) => {
    const fecha = String(v.fecha).slice(0, 10);
    const dow = new Date(`${fecha}T12:00:00`).getDay();
    const pan = Number(v.costo_pan_unitario || 0);
    const tortas = v.guisados.reduce((a, g) => a + g.cantidad, 0);
    const aguas = v.aguas.reduce((a, x) => a + x.cantidad, 0);
    const ingG = v.guisados.reduce((a, g) => a + g.cantidad * Number(g.precio_venta), 0);
    const ingA = v.aguas.reduce((a, x) => a + x.cantidad * Number(x.precio_venta), 0);
    const cosG = v.guisados.reduce((a, g) => a + Number(g.costo_produccion), 0);
    const cosA = v.aguas.reduce((a, x) => a + x.cantidad * Number(x.costo_produccion), 0);
    const costoPan = tortas * pan;
    return {
      fecha, dow, pan, tortas, aguas, nGuis: v.guisados.length,
      ingG, ingreso: ingG + ingA, costo: cosG + cosA, costoPan,
      ganancia: ingG + ingA - cosG - cosA - costoPan,
    };
  }).filter((d) => d.tortas + d.aguas > 0);

  const n = dias.length || 1;
  const sum = (k) => dias.reduce((a, d) => a + d[k], 0);
  const tot = { tortas: sum('tortas'), aguas: sum('aguas'), ingG: sum('ingG'), ingreso: sum('ingreso'), costo: sum('costo'), costoPan: sum('costoPan'), ganancia: sum('ganancia') };
  const precioTortaProm = tot.tortas ? tot.ingG / tot.tortas : 35;

  const porDow = [1, 2, 3, 4, 5, 6, 0].map((i) => {
    const ds = dias.filter((d) => d.dow === i);
    return ds.length ? { dia: DIAS[i], n: ds.length, tortas: ds.reduce((a, d) => a + d.tortas, 0) / ds.length, ganancia: ds.reduce((a, d) => a + d.ganancia, 0) / ds.length } : null;
  }).filter(Boolean);

  const porVariedad = Object.values(dias.reduce((acc, d) => {
    const k = d.nGuis; acc[k] = acc[k] || { guisados: k, n: 0, tortas: 0, ganancia: 0 };
    acc[k].n += 1; acc[k].tortas += d.tortas; acc[k].ganancia += d.ganancia; return acc;
  }, {})).map((x) => ({ ...x, tortas: x.tortas / x.n, ganancia: x.ganancia / x.n })).sort((a, b) => a.guisados - b.guisados);

  const G = {}; const A = {}; const nombres = { g: {}, a: {} }; const preciosRaros = [];
  const precioMasComun = (lista) => {
    const c = {}; lista.forEach((p) => { c[p] = (c[p] || 0) + 1; });
    return Number(Object.entries(c).sort((a, b) => b[1] - a[1])[0]?.[0] || 0);
  };
  const preciosAgua = ventas.flatMap((v) => v.aguas.map((x) => Number(x.precio_venta)));
  const precioAguaNormal = precioMasComun(preciosAgua);

  ventas.forEach((v) => {
    const pan = Number(v.costo_pan_unitario || 0);
    const fecha = String(v.fecha).slice(0, 10);
    v.guisados.forEach((g) => {
      const k = clave(g.nombre); nombres.g[k] = true;
      const x = G[k] = G[k] || { nombre: bonito(k), dias: 0, cant: 0, ganancia: 0, ceros: 0 };
      x.dias += 1; x.cant += g.cantidad; if (g.cantidad === 0) x.ceros += 1;
      x.ganancia += g.cantidad * (Number(g.precio_venta) - pan) - Number(g.costo_produccion);
    });
    v.aguas.forEach((a) => {
      const k = clave(a.nombre); nombres.a[k] = true;
      const x = A[k] = A[k] || { nombre: bonito(k), dias: 0, cant: 0, ganancia: 0 };
      x.dias += 1; x.cant += a.cantidad;
      x.ganancia += a.cantidad * (Number(a.precio_venta) - Number(a.costo_produccion));
      if (a.cantidad > 0 && Number(a.precio_venta) !== precioAguaNormal) preciosRaros.push(`${fecha}: ${a.nombre} a ${money2(a.precio_venta)}`);
    });
  });
  const fin = (o) => Object.values(o).map((x) => ({ ...x, porDia: x.cant / x.dias, porUnidad: x.cant ? x.ganancia / x.cant : 0 })).sort((a, b) => b.ganancia - a.ganancia);
  const guisados = fin(G); const aguas = fin(A);

  const dupes = [];
  ['g', 'a'].forEach((t) => {
    const ks = Object.keys(nombres[t]);
    ks.forEach((a, i) => ks.slice(i + 1).forEach((b) => { if (parecidos(a, b)) dupes.push(`"${bonito(a)}" y "${bonito(b)}"`); }));
  });
  const panCero = dias.filter((d) => d.pan === 0 && d.tortas > 0).map((d) => d.fecha);

  // Semanas (lunes como inicio)
  const semanas = {};
  dias.forEach((d) => {
    const f = new Date(`${d.fecha}T12:00:00`); const lunes = new Date(f); lunes.setDate(f.getDate() - ((f.getDay() + 6) % 7));
    const k = lunes.toISOString().slice(0, 10);
    semanas[k] = semanas[k] || { semana: k.slice(5).split('-').reverse().join('/'), n: 0, tortas: 0, ganancia: 0 };
    semanas[k].n += 1; semanas[k].tortas += d.tortas; semanas[k].ganancia += d.ganancia;
  });
  const porSemana = Object.keys(semanas).sort().map((k) => ({ ...semanas[k], tortasDia: semanas[k].tortas / semanas[k].n }));

  return { dias, n, tot, precioTortaProm, porDow, porVariedad, guisados, aguas, dupes, preciosRaros, panCero, porSemana };
}

function recomendaciones(r) {
  const recs = [];
  const conDatos = r.guisados.filter((g) => g.dias >= 5);
  const estrella = conDatos[0];
  if (estrella) recs.push(`${estrella.nombre} es tu guisado estrella: ${money(estrella.ganancia)} de ganancia en ${estrella.dias} días (${estrella.porDia.toFixed(1)} tortas/día). Que nunca falte.`);
  const mejorUnidad = [...conDatos].sort((a, b) => b.porUnidad - a.porUnidad)[0];
  if (mejorUnidad && estrella && mejorUnidad.nombre !== estrella.nombre) {
    const pctDias = Math.round((100 * mejorUnidad.dias) / r.n);
    recs.push(`${mejorUnidad.nombre} es el que más deja por torta (${money2(mejorUnidad.porUnidad)}) y solo lo pusiste el ${pctDias}% de los días. Ponlo más seguido.`);
  }
  const malos = r.guisados.filter((g) => g.porUnidad < 13 && g.cant > 0);
  if (malos.length) recs.push(`Revisa precio o costo de: ${malos.map((g) => `${g.nombre} (${money2(g.porUnidad)}/torta)`).join(', ')}. Te dejan poco o pierdes.`);
  const v = r.porVariedad.filter((x) => x.n >= 3);
  if (v.length >= 2) {
    const a = v[v.length - 2]; const b = v[v.length - 1];
    if (b.ganancia > a.ganancia) recs.push(`Los días con ${b.guisados} guisados ganas ${money(b.ganancia - a.ganancia)} más que con ${a.guisados} (≈ ${money((b.ganancia - a.ganancia) * 20)} al mes).`);
  }
  if (r.porDow.length >= 2) {
    const s = [...r.porDow].sort((a, b) => b.ganancia - a.ganancia);
    const mejor = s[0]; const peor = s[s.length - 1];
    recs.push(`${mejor.dia} es tu mejor día (${money(mejor.ganancia)}) y ${peor.dia} el más flojo (${money(peor.ganancia)}). Prepara según el día para no desperdiciar.`);
  }
  const pctPan = r.tot.ingreso ? (100 * r.tot.costoPan) / r.tot.ingreso : 0;
  if (pctPan > 10) recs.push(`El pan se lleva el ${pctPan.toFixed(0)}% de tus ventas. Bajarlo $1 por pieza te ahorraría ≈ ${money((r.tot.tortas / r.n) * 20)} al mes.`);
  const flojas = r.aguas.filter((a) => a.dias >= 3 && a.porDia < 2);
  if (flojas.length) recs.push(`Casi no se venden: ${flojas.map((a) => a.nombre).join(', ')} (menos de 2 al día). Considera quitarlas.`);
  return recs;
}

function Kpi({ cls = '', Icon, label, value, sub }) {
  return (
    <div className={`stat-box ${cls}`}>
      <div className="stat-icon"><Icon size={20} /></div>
      <span className="label">{label}</span>
      <span className="value">{value}</span>
      {sub && <span style={{ fontSize: '0.85rem', opacity: 0.85 }}>{sub}</span>}
    </div>
  );
}

function Simulador({ r }) {
  const tortasDia = r.tot.tortas / r.n;
  const [subida, setSubida] = useState(3);
  const [perdida, setPerdida] = useState(0);
  const precioActual = r.precioTortaProm || 35;
  const gananciaPorTorta = r.tot.tortas ? (r.guisados.reduce((a, g) => a + g.ganancia, 0) / r.tot.tortas) : 0;
  const nuevasTortas = tortasDia * (1 - perdida / 100);
  const antes = tortasDia * gananciaPorTorta;
  const despues = nuevasTortas * (gananciaPorTorta + subida);
  const dif = despues - antes;
  return (
    <div className="card">
      <h2><IconCoin size={22} /> Simulador de precio de la torta</h2>
      <div className="field-group">
        <div className="field">
          <label htmlFor="sim-subida">Subir precio</label>
          <input id="sim-subida" className="input" type="number" min="0" step="1" value={subida} onChange={(e) => setSubida(Number(e.target.value) || 0)} />
        </div>
        <div className="field">
          <label htmlFor="sim-perdida">% de tortas que dejarías de vender</label>
          <input id="sim-perdida" className="input" type="number" min="0" max="100" step="1" value={perdida} onChange={(e) => setPerdida(Number(e.target.value) || 0)} />
        </div>
      </div>
      <div className="ticket" style={{ marginTop: 12 }}>
        <div className="ticket-line"><span>Precio</span><span>{money2(precioActual)} → {money2(precioActual + subida)}</span></div>
        <div className="ticket-line"><span>Tortas por día</span><span>{tortasDia.toFixed(1)} → {nuevasTortas.toFixed(1)}</span></div>
        <div className="ticket-line"><span>Ganancia de tortas por día</span><span>{money(antes)} → {money(despues)}</span></div>
        <div className={`ticket-line total ${dif < 0 ? 'neg' : ''}`} style={dif < 0 ? { color: 'var(--color-danger)' } : undefined}>
          <span>Diferencia al mes (20 días)</span><span>{dif >= 0 ? '+' : '−'}{money(Math.abs(dif * 20))}</span>
        </div>
      </div>
      <p className="text-muted" style={{ marginTop: 10 }}>
        Punto de equilibrio: con +${subida} podrías vender hasta {subida > 0 && gananciaPorTorta + subida > 0 ? (100 * subida / (gananciaPorTorta + subida)).toFixed(0) : 0}% menos tortas y ganar lo mismo.
      </p>
    </div>
  );
}

function Tabla({ titulo, Icon, filas, unidad }) {
  return (
    <div className="card">
      <h2><Icon size={22} /> {titulo}</h2>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Nombre</th><th>Días</th><th>{unidad}/día</th><th>Gana c/u</th><th>Ganancia</th></tr></thead>
          <tbody>
            {filas.map((g, i) => (
              <tr key={g.nombre}>
                <td><span className="rank">{i + 1}</span>{g.nombre}{g.porUnidad < 13 && unidad === 'Tortas' && <span className="chip" style={{ marginLeft: 8 }}>revisar</span>}</td>
                <td>{g.dias}</td>
                <td>{g.porDia.toFixed(1)}</td>
                <td style={g.porUnidad < 0 ? { color: 'var(--color-danger)' } : undefined}>{money2(g.porUnidad)}</td>
                <td>{money(g.ganancia)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function hace(diasAtras) {
  const d = new Date(); d.setDate(d.getDate() - diasAtras); return d.toISOString().slice(0, 10);
}

export default function Analisis({ sucursalId, refreshKey, onError }) {
  const [ventas, setVentas] = useState(null);
  const [rango, setRango] = useState({ desde: hace(365), hasta: hace(0) });

  useEffect(() => {
    if (!sucursalId) return;
    setVentas(null);
    api.getVentas({ sucursal_id: sucursalId, ...rango })
      .then(setVentas)
      .catch((err) => { onError(err.message); setVentas([]); });
  }, [sucursalId, rango, refreshKey]);

  const r = useMemo(() => (ventas ? analizar(ventas) : null), [ventas]);
  const recs = useMemo(() => (r && r.dias.length ? recomendaciones(r) : []), [r]);

  const filtros = (
    <div className="card">
      <div className="field-group" style={{ alignItems: 'flex-end', marginBottom: 0 }}>
        <div className="field">
          <label htmlFor="a-desde"><IconCalendar size={14} style={{ verticalAlign: -2 }} /> Desde</label>
          <input id="a-desde" className="input" type="date" value={rango.desde} onChange={(e) => setRango({ ...rango, desde: e.target.value })} />
        </div>
        <div className="field">
          <label htmlFor="a-hasta"><IconCalendar size={14} style={{ verticalAlign: -2 }} /> Hasta</label>
          <input id="a-hasta" className="input" type="date" value={rango.hasta} onChange={(e) => setRango({ ...rango, hasta: e.target.value })} />
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {[['30 días', 30], ['90 días', 90], ['Todo', 365 * 5]].map(([t, d]) => (
            <button key={t} type="button" className="btn btn-ghost btn-sm" onClick={() => setRango({ desde: hace(d), hasta: hace(0) })}>{t}</button>
          ))}
        </div>
      </div>
    </div>
  );

  if (!r) {
    return (<div>{filtros}<div className="card"><div className="skeleton" style={{ width: '35%' }} /><div className="skeleton" /><div className="skeleton" style={{ width: '65%' }} /></div></div>);
  }

  if (!r.dias.length) {
    return (
      <div>{filtros}
        <div className="card"><div className="empty-state">
          <div className="empty-icon"><IconChart size={30} /></div>
          <span className="eyebrow">Sin ventas en este rango</span>
          <p>Ajusta las fechas para ver el análisis.</p>
        </div></div>
      </div>
    );
  }

  const { tot, n } = r;
  const margen = tot.ingreso ? (100 * tot.ganancia) / tot.ingreso : 0;
  const maxDow = Math.max(...r.porDow.map((d) => d.ganancia));
  const avisos = [
    ...r.dupes.map((d) => `Nombres que parecen el mismo producto: ${d}. Usa siempre el mismo nombre.`),
    ...(r.preciosRaros.length ? [`Precios de agua fuera de lo normal (${r.preciosRaros.length}): ${r.preciosRaros.slice(0, 4).join(' · ')}${r.preciosRaros.length > 4 ? '…' : ''}`] : []),
    ...(r.panCero.length ? [`Días con costo de pan en $0: ${r.panCero.join(', ')}`] : []),
  ];

  return (
    <div>
      {filtros}

      <div className="stat-row" style={{ marginTop: 16 }}>
        <Kpi cls="chile" Icon={IconCoin} label="Ganancia" value={money(tot.ganancia)} sub={`${money(tot.ganancia / n)} por día · ${n} días`} />
        <Kpi Icon={IconSandwich} label="Tortas por día" value={(tot.tortas / n).toFixed(1)} sub={`${tot.tortas.toLocaleString('es-MX')} en total`} />
        <Kpi cls="aguacate" Icon={IconStar} label="Margen" value={`${margen.toFixed(0)}%`} sub={`Ventas ${money(tot.ingreso)}`} />
        <Kpi cls="masa" Icon={IconCup} label="Aguas por torta" value={(tot.aguas / Math.max(tot.tortas, 1)).toFixed(2)} sub={`Pan: ${tot.ingreso ? (100 * tot.costoPan / tot.ingreso).toFixed(0) : 0}% de ventas`} />
      </div>

      <div className="card" style={{ borderColor: '#F3B58D' }}>
        <h2><IconStar size={22} /> Recomendaciones para ganar más</h2>
        <ol style={{ margin: 0, paddingLeft: 22, display: 'grid', gap: 10 }}>
          {recs.map((t) => <li key={t}>{t}</li>)}
        </ol>
      </div>

      <div className="grid-2">
        <div className="card">
          <h2>Ganancia promedio por día de la semana</h2>
          <div className="chart-wrap">
            <ResponsiveContainer>
              <BarChart data={r.porDow} margin={{ left: -8, right: 8, top: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EADCC8" vertical={false} />
                <XAxis dataKey="dia" tick={{ fontSize: 12, fill: '#6B5546' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#6B5546' }} axisLine={false} tickLine={false} />
                <Tooltip {...tooltipStyle} formatter={(v, k) => (k === 'Ganancia' ? money(v) : Number(v).toFixed(1))} />
                <Bar dataKey="ganancia" name="Ganancia" radius={[8, 8, 0, 0]} maxBarSize={44}>
                  {r.porDow.map((d) => <Cell key={d.dia} fill={d.ganancia === maxDow ? '#C2410C' : '#E7C9A9'} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <h2>Tortas por día, semana a semana</h2>
          <div className="chart-wrap">
            <ResponsiveContainer>
              <BarChart data={r.porSemana} margin={{ left: -16, right: 8, top: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EADCC8" vertical={false} />
                <XAxis dataKey="semana" tick={{ fontSize: 11, fill: '#6B5546' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#6B5546' }} axisLine={false} tickLine={false} />
                <Tooltip {...tooltipStyle} labelFormatter={(l) => `Semana del ${l}`} formatter={(v) => Number(v).toFixed(1)} />
                <Bar dataKey="tortasDia" name="Tortas/día" fill="#3F6B3A" radius={[8, 8, 0, 0]} maxBarSize={30} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid-2">
        <Tabla titulo="Rentabilidad de guisados" Icon={IconSandwich} filas={r.guisados} unidad="Tortas" />
        <Tabla titulo="Rentabilidad de aguas" Icon={IconCup} filas={r.aguas} unidad="Botes" />
      </div>

      <div className="grid-2">
        <div className="card">
          <h2>¿Cuántos guisados conviene poner?</h2>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Guisados en el día</th><th>Días</th><th>Tortas prom.</th><th>Ganancia prom.</th></tr></thead>
              <tbody>
                {r.porVariedad.map((v) => (
                  <tr key={v.guisados}><td>{v.guisados}</td><td>{v.n}</td><td>{v.tortas.toFixed(1)}</td><td>{money(v.ganancia)}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-muted" style={{ marginTop: 10 }}>Fíjate en las filas con más días; las de 1–2 días no son confiables.</p>
        </div>
        <Simulador r={r} />
      </div>

      {avisos.length > 0 && (
        <div className="card" style={{ marginTop: 16 }}>
          <h2><IconAlert size={22} /> Datos por revisar</h2>
          <ul style={{ margin: 0, paddingLeft: 22, display: 'grid', gap: 8 }} className="text-muted">
            {avisos.map((t) => <li key={t}>{t}</li>)}
          </ul>
        </div>
      )}
    </div>
  );
}
