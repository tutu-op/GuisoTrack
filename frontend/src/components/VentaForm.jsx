import React, { useEffect, useState } from 'react';
import { api } from '../api';

const AGUAS_DEFAULT = ['Taro', 'Jazmín', 'Horchata', 'Horchata fresa'];

function hoyISO() {
  return new Date().toISOString().slice(0, 10);
}

function filaVacia(nombre = '') {
  return { nombre, cantidad: '', precio_venta: '', costo_produccion: '' };
}

export default function VentaForm({ sucursalId, onGuardado, onError }) {
  const [fecha, setFecha] = useState(hoyISO());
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

  const totalEstimado = () => {
    const sum = (lista) => lista.reduce((acc, f) => {
      const cant = Number(f.cantidad) || 0;
      const precio = Number(f.precio_venta) || 0;
      const costo = Number(f.costo_produccion) || 0;
      return acc + (cant * precio - costo);
    }, 0);
    return sum(guisados) + sum(aguas);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setGuardando(true);
    try {
      const limpiar = (lista) => lista
        .filter((f) => f.nombre.trim())
        .map((f) => ({
          nombre: f.nombre.trim(),
          cantidad: Number(f.cantidad) || 0,
          precio_venta: Number(f.precio_venta) || 0,
          costo_produccion: Number(f.costo_produccion) || 0,
        }));

      await api.guardarVenta({
        sucursal_id: sucursalId,
        fecha,
        guisados: limpiar(guisados),
        aguas: limpiar(aguas),
      });

      setGuisados([filaVacia(), filaVacia(), filaVacia()]);
      setAguas(AGUAS_DEFAULT.map((n) => filaVacia(n)));
      onGuardado();
    } catch (err) {
      onError(err.message);
    } finally {
      setGuardando(false);
    }
  };

  const renderFilas = (lista, setLista, datalistId) => (
    <>
      <div className="field-labels-row">
        <span>Nombre</span>
        <span>Cantidad vendida</span>
        <span>Precio venta (c/u)</span>
        <span>Costo producción (total)</span>
        <span></span>
      </div>
      {lista.map((fila, idx) => (
        <div className="form-row" key={idx}>
          <div>
            <span className="col-label">Nombre</span>
            <input
              list={datalistId}
              placeholder="Nombre"
              value={fila.nombre}
              onChange={(e) => actualizarFila(lista, setLista, idx, 'nombre', e.target.value)}
            />
          </div>
          <div>
            <span className="col-label">Cantidad</span>
            <input type="number" min="0" placeholder="0" value={fila.cantidad}
              onChange={(e) => actualizarFila(lista, setLista, idx, 'cantidad', e.target.value)} />
          </div>
          <div>
            <span className="col-label">Precio venta</span>
            <input type="number" min="0" step="0.5" placeholder="$0.00" value={fila.precio_venta}
              onChange={(e) => actualizarFila(lista, setLista, idx, 'precio_venta', e.target.value)} />
          </div>
          <div>
            <span className="col-label">Costo producción</span>
            <input type="number" min="0" step="0.5" placeholder="$0.00" value={fila.costo_produccion}
              onChange={(e) => actualizarFila(lista, setLista, idx, 'costo_produccion', e.target.value)} />
          </div>
          <div>
            {lista.length > 1 && (
              <button type="button" className="btn btn-danger btn-sm" onClick={() => quitarFila(setLista, idx)}>
                Quitar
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
        <p className="text-muted" style={{ marginTop: -6, marginBottom: 16 }}>
          Da de alta aquí los guisados y aguas de hoy con su precio y costo (una vez, en la mañana).
          Ya después, en la pestaña "Vender", solo le das tap a cada venta según va pasando.
        </p>
        <div style={{ marginBottom: 16 }}>
          <label className="text-muted" htmlFor="fecha">Fecha</label><br />
          <input
            id="fecha"
            type="date"
            value={fecha}
            onChange={(e) => setFecha(e.target.value)}
            style={{ border: '1px solid var(--color-line)', borderRadius: 6, padding: '8px 10px', marginTop: 4 }}
          />
        </div>

        <div className="section-title">Guisados</div>
        <datalist id="catalogo-guisados">
          {catalogoGuisados.map((n) => <option key={n} value={n} />)}
        </datalist>
        {renderFilas(guisados, setGuisados, 'catalogo-guisados')}
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => agregarFila(setGuisados)} style={{ marginTop: 8 }}>
          + Agregar guisado
        </button>

        <div className="section-title">Agua fresca</div>
        <p className="text-muted" style={{ marginTop: -4, marginBottom: 10 }}>
          Si un día no vendes alguna, déjala en 0 (o quítala con "Quitar" si ya no la manejas).
        </p>
        <datalist id="catalogo-aguas">
          {catalogoAguas.map((n) => <option key={n} value={n} />)}
        </datalist>
        {renderFilas(aguas, setAguas, 'catalogo-aguas')}
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => agregarFila(setAguas)} style={{ marginTop: 8 }}>
          + Agregar agua
        </button>

        <div style={{ marginTop: 20, display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
          <button type="submit" className="btn btn-primary" disabled={guardando}>
            {guardando ? 'Guardando…' : 'Guardar venta del día'}
          </button>
          <span className="text-muted">
            Ganancia estimada del día: <strong>${totalEstimado().toFixed(2)}</strong>
          </span>
        </div>
      </div>
    </form>
  );
}
