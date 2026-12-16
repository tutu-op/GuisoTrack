import React, { useEffect, useState } from 'react';
import { api } from '../api';
import { IconSandwich, IconCup, IconPlus, IconX, IconCheck } from './Icons.jsx';

const AGUAS_DEFAULT = ['Taro', 'Jazmín', 'Horchata', 'Horchata fresa'];

function hoyISO() {
  return new Date().toISOString().slice(0, 10);
}

function filaVacia(nombre = '') {
  return { nombre, precio_venta: '', costo_produccion: '' };
}

export default function VentaForm({ sucursalId, onGuardado, onError }) {
  const [fecha, setFecha] = useState(hoyISO());
  const [costoPan, setCostoPan] = useState('');
  const [guisados, setGuisados] = useState([filaVacia(), filaVacia(), filaVacia()]);
  const [aguas, setAguas] = useState(AGUAS_DEFAULT.map((n) => filaVacia(n)));
  const [catalogoGuisados, setCatalogoGuisados] = useState([]);
  const [catalogoAguas, setCatalogoAguas] = useState([]);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    api.getCatalogo()
      .then((c) => {
        setCatalogoGuisados(c.guisados.map((g) => g.nombre));
        setCatalogoAguas(c.aguas.map((a) => a.nombre));
      })
      .catch(() => {});
  }, []);

  const actualizarFila = (lista, setLista, idx, campo, valor) => {
    const copia = [...lista];
    copia[idx] = { ...copia[idx], [campo]: valor };
    setLista(copia);
  };

  const agregarFila = (setLista) => setLista((prev) => [...prev, filaVacia()]);
  const quitarFila = (setLista, idx) => setLista((prev) => prev.filter((_, i) => i !== idx));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setGuardando(true);
    try {
      const limpiar = (lista) => lista
        .filter((f) => f.nombre.trim())
        .map((f) => ({
          nombre: f.nombre.trim(),
          cantidad: 0,
          precio_venta: Number(f.precio_venta) || 0,
          costo_produccion: Number(f.costo_produccion) || 0,
        }));

      await api.guardarVenta({
        sucursal_id: sucursalId,
        fecha,
        costo_pan_unitario: Number(costoPan) || 0,
        guisados: limpiar(guisados),
        aguas: limpiar(aguas),
      });

      setGuisados([filaVacia(), filaVacia(), filaVacia()]);
      setAguas(AGUAS_DEFAULT.map((n) => filaVacia(n)));
      setCostoPan('');
      onGuardado();
    } catch (err) {
      onError(err.message);
    } finally {
      setGuardando(false);
    }
  };

  const renderFilas = (lista, setLista, datalistId, costoLabel = 'Costo producción (total)') => (
    <>
      <div className="field-labels-row">
        <span>Nombre</span>
        <span>Precio venta (c/u)</span>
        <span>{costoLabel}</span>
        <span></span>
      </div>
      {lista.map((fila, idx) => (
        <div className="form-row" key={idx}>
          <div>
            <span className="col-label">Nombre</span>
            <input
              list={datalistId}
              placeholder="Nombre"
              aria-label="Nombre"
              value={fila.nombre}
              onChange={(e) => actualizarFila(lista, setLista, idx, 'nombre', e.target.value)}
            />
          </div>
          <div>
            <span className="col-label">Precio venta</span>
            <input type="number" inputMode="decimal" min="0" step="0.01" placeholder="$0.00" aria-label="Precio de venta" value={fila.precio_venta}
              onChange={(e) => actualizarFila(lista, setLista, idx, 'precio_venta', e.target.value)} />
          </div>
          <div>
            <span className="col-label">{costoLabel}</span>
            <input type="number" inputMode="decimal" min="0" step="0.01" placeholder="$0.00" aria-label="Costo de producción" value={fila.costo_produccion}
              onChange={(e) => actualizarFila(lista, setLista, idx, 'costo_produccion', e.target.value)} />
          </div>
          <div>
            {lista.length > 1 && (
              <button type="button" className="btn btn-danger btn-icon" onClick={() => quitarFila(setLista, idx)} aria-label="Quitar fila" title="Quitar">
                <IconX size={18} />
              </button>
            )}
          </div>
        </div>
      ))}
    </>
  );

  return (
    <form onSubmit={handleSubmit}>
      <div className="card">
        <h2>Preparar el día</h2>
        <div className="field-group">
          <div className="field">
            <label htmlFor="fecha">Fecha</label>
            <input id="fecha" className="input" type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="costoPan">Costo del pan (por pieza)</label>
            <input
              id="costoPan"
              className="input"
              type="number"
              inputMode="decimal"
              min="0"
              step="0.01"
              placeholder="$0.00"
              value={costoPan}
              onChange={(e) => setCostoPan(e.target.value)}
              style={{ maxWidth: 180 }}
            />
          </div>
        </div>

        <div className="section-title"><IconSandwich size={20} /> Guisados</div>
        <datalist id="catalogo-guisados">
          {catalogoGuisados.map((n) => <option key={n} value={n} />)}
        </datalist>
        {renderFilas(guisados, setGuisados, 'catalogo-guisados')}
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => agregarFila(setGuisados)} style={{ marginTop: 4 }}>
          <IconPlus size={16} /> Agregar guisado
        </button>

        <div className="section-title"><IconCup size={20} /> Agua fresca</div>
        <datalist id="catalogo-aguas">
          {catalogoAguas.map((n) => <option key={n} value={n} />)}
        </datalist>
        {renderFilas(aguas, setAguas, 'catalogo-aguas', 'Costo por bote')}
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => agregarFila(setAguas)} style={{ marginTop: 4 }}>
          <IconPlus size={16} /> Agregar agua
        </button>

        <div style={{ marginTop: 28, paddingTop: 20, borderTop: '1px solid var(--color-line)' }}>
          <button type="submit" className="btn btn-primary btn-lg" disabled={guardando}>
            <IconCheck size={20} />
            {guardando ? 'Guardando…' : 'Guardar configuración del día'}
          </button>
        </div>
      </div>
    </form>
  );
}
