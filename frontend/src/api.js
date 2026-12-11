const base = import.meta.env.VITE_API_URL || '/api';

function getToken() {
  return localStorage.getItem('token');
}

async function request(path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(base + path, { ...options, headers });
  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const error = new Error(data.error || `Error ${res.status}`);
    error.status = res.status;
    throw error;
  }
  return data;
}

export const api = {
  login: (email, password) =>
    request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),

  productos: () => request('/productos'),
  producto: (id) => request(`/productos/${id}`),
  actualizarPrecio: (id, precio) =>
    request(`/productos/${id}/precio`, { method: 'PUT', body: JSON.stringify({ precio }) }),
  variacion: (anterior, nuevo) =>
    request(`/productos/variacion?anterior=${anterior}&nuevo=${nuevo}`),
  eliminarProducto: (id) => request(`/productos/${id}`, { method: 'DELETE' }),

  subastas: () => request('/subastas'),
  subasta: (id) => request(`/subastas/${id}`),
  ofertar: (id, monto, comentario) =>
    request(`/subastas/${id}/ofertas`, {
      method: 'POST',
      body: JSON.stringify({ monto, comentario }),
    }),
  cerrarVencidas: () => request('/subastas/cerrar-vencidas', { method: 'POST' }),

  transacciones: () => request('/transacciones'),

  specs: (id) => request(`/specs/${id}`),
  crearSpecs: (id, data) =>
    request(`/specs/${id}`, { method: 'POST', body: JSON.stringify(data) }),
  actualizarSpecs: (id, data) =>
    request(`/specs/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  eliminarSpecs: (id) => request(`/specs/${id}`, { method: 'DELETE' }),
  pushArray: (id, campo, valor) =>
    request(`/specs/${id}/${campo}`, { method: 'POST', body: JSON.stringify({ valor }) }),
  pullArray: (id, campo, valor) =>
    request(`/specs/${id}/${campo}`, { method: 'DELETE', body: JSON.stringify({ valor }) }),
};
