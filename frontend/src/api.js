const BASE = '/api';

async function request(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Error ${res.status}`);
  }
  if (res.status === 204) return null;
  return res.json();
}

export const api = {
  getSucursales: () => request('/sucursales'),
  crearSucursal: (nombre) => request('/sucursales', { method: 'POST', body: JSON.stringify({ nombre }) }),
  getCatalogo: () => request('/catalogo'),
  getVentas: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/ventas${qs ? `?${qs}` : ''}`);
  },
  guardarVenta: (venta) => request('/ventas', { method: 'POST', body: JSON.stringify(venta) }),
  incrementarItem: (payload) => request('/ventas/item', { method: 'PATCH', body: JSON.stringify(payload) }),
  borrarVenta: (id) => request(`/ventas/${id}`, { method: 'DELETE' }),
  getResumen: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/resumen${qs ? `?${qs}` : ''}`);
  },
};
