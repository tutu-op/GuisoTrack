import React, { useEffect, useState, useCallback } from 'react';
import { api } from './api';
import VentaForm from './components/VentaForm.jsx';
import VentaRapida from './components/VentaRapida.jsx';
import Dashboard from './components/Dashboard.jsx';
import Analisis from './components/Analisis.jsx';
import Historial from './components/Historial.jsx';
import Toast from './components/Toast.jsx';
import { IconTap, IconClipboard, IconChart, IconBulb, IconHistory, IconStore, IconPlus, IconSandwich } from './components/Icons.jsx';

const TABS = [
  { id: 'vender', label: 'Vender', Icon: IconTap },
  { id: 'registrar', label: 'Preparar día', Icon: IconClipboard },
  { id: 'dashboard', label: 'Dashboard', Icon: IconChart },
  { id: 'analisis', label: 'Análisis', Icon: IconBulb },
  { id: 'historial', label: 'Historial', Icon: IconHistory },
];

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
        <div className="brand">
          <div className="brand-mark"><IconSandwich size={26} /></div>
          <div>
            <span className="eyebrow">GuisoTrack</span>
            <h1>Control de ventas</h1>
          </div>
        </div>
        <div className="sucursal-picker">
          <IconStore size={18} />
          <label htmlFor="sucursal" className="sr-only" style={{ position: 'absolute', left: -9999 }}>Sucursal</label>
          <select
            id="sucursal"
            value={sucursalId || ''}
            onChange={(e) => setSucursalId(Number(e.target.value))}
          >
            {sucursales.map((s) => (
              <option key={s.id} value={s.id}>{s.nombre}</option>
            ))}
          </select>
          <button className="btn btn-ghost btn-sm" onClick={handleNuevaSucursal} aria-label="Agregar sucursal">
            <IconPlus size={16} /> Sucursal
          </button>
        </div>
      </header>

      <nav className="tabs" aria-label="Secciones">
        {TABS.map(({ id, label, Icon }) => (
          <button
            key={id}
            className={tab === id ? 'active' : ''}
            aria-current={tab === id ? 'page' : undefined}
            onClick={() => setTab(id)}
          >
            <Icon size={20} />
            <span>{label}</span>
          </button>
        ))}
      </nav>

      {!sucursalId && (
        <div className="card">
          <div className="skeleton" style={{ width: '40%' }} />
          <div className="skeleton" />
          <div className="skeleton" style={{ width: '70%' }} />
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
      {sucursalId && tab === 'analisis' && (
        <Analisis sucursalId={sucursalId} refreshKey={refreshKey} onError={(m) => showToast(m, 'error')} />
      )}
      {sucursalId && tab === 'historial' && (
        <Historial sucursalId={sucursalId} refreshKey={refreshKey} onChange={() => setRefreshKey((k) => k + 1)} onError={(m) => showToast(m, 'error')} />
      )}

      {toast && <Toast message={toast.message} type={toast.type} />}
    </div>
  );
}
