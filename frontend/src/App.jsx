import React, { useEffect, useState, useCallback } from 'react';
import { api } from './api';
import VentaForm from './components/VentaForm.jsx';
import VentaRapida from './components/VentaRapida.jsx';
import Dashboard from './components/Dashboard.jsx';
import Historial from './components/Historial.jsx';
import Toast from './components/Toast.jsx';

export default function App() {
  const [sucursales, setSucursales] = useState([]);
  const [sucursalId, setSucursalId] = useState(null);
  const [tab, setTab] = useState('vender');
  const [toast, setToast] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    api.getSucursales()
      .then((data) => {
        setSucursales(data);
        if (data.length > 0) setSucursalId(data[0].id);
      })
      .catch((err) => showToast(err.message, 'error'));
  }, []);

  const showToast = useCallback((message, type = 'ok') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  }, []);

  const handleVentaGuardada = () => {
    showToast('Día configurado. Ya puedes ir a "Vender" a marcar cada venta.');
    setRefreshKey((k) => k + 1);
    setTab('vender');
  };

  const handleNuevaSucursal = async () => {
    const nombre = window.prompt('Nombre de la nueva sucursal:');
    if (!nombre || !nombre.trim()) return;
    try {
      const creada = await api.crearSucursal(nombre.trim());
      const data = await api.getSucursales();
      setSucursales(data);
      setSucursalId(creada.id);
      showToast(`Sucursal "${creada.nombre}" agregada.`);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="app-shell">
      <header className="app-header">
        <div>
          <span className="eyebrow">GuisoTrack</span>
          <h1>Control de ventas</h1>
        </div>
        <div className="sucursal-picker">
          <label htmlFor="sucursal">Sucursal:</label>
          <select
            id="sucursal"
            value={sucursalId || ''}
            onChange={(e) => setSucursalId(Number(e.target.value))}
          >
            {sucursales.map((s) => (
              <option key={s.id} value={s.id}>{s.nombre}</option>
            ))}
          </select>
          <button className="btn btn-ghost btn-sm" onClick={handleNuevaSucursal}>
            + Sucursal
          </button>
        </div>
      </header>

      <nav className="tabs">
        <button className={tab === 'vender' ? 'active' : ''} onClick={() => setTab('vender')}>
          Vender
        </button>
        <button className={tab === 'registrar' ? 'active' : ''} onClick={() => setTab('registrar')}>
          Preparar día
        </button>
        <button className={tab === 'dashboard' ? 'active' : ''} onClick={() => setTab('dashboard')}>
          Dashboard
        </button>
        <button className={tab === 'historial' ? 'active' : ''} onClick={() => setTab('historial')}>
          Historial
        </button>
      </nav>

      {!sucursalId && (
        <div className="empty-state">
          <span className="eyebrow">Cargando…</span>
          <p>Conectando con la base de datos.</p>
        </div>
      )}

      {sucursalId && tab === 'vender' && (
        <VentaRapida sucursalId={sucursalId} onVenta={() => setRefreshKey((k) => k + 1)} onError={(m) => showToast(m, 'error')} />
      )}
      {sucursalId && tab === 'registrar' && (
        <VentaForm sucursalId={sucursalId} onGuardado={handleVentaGuardada} onError={(m) => showToast(m, 'error')} />
      )}
      {sucursalId && tab === 'dashboard' && (
        <Dashboard sucursalId={sucursalId} refreshKey={refreshKey} onError={(m) => showToast(m, 'error')} />
      )}
      {sucursalId && tab === 'historial' && (
        <Historial sucursalId={sucursalId} refreshKey={refreshKey} onChange={() => setRefreshKey((k) => k + 1)} onError={(m) => showToast(m, 'error')} />
      )}

      {toast && <Toast message={toast.message} type={toast.type} />}
    </div>
  );
}
