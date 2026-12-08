// Único lugar de la app que habla con Laravel.
const API_URL = import.meta.env.VITE_API_URL;

export async function api(ruta, { method = 'GET', body } = {}) {
  const token = localStorage.getItem('token');

  const respuesta = await fetch(`${API_URL}${ruta}`, {
    method,
    headers: {
      Accept: 'application/json',
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  const datos = await respuesta.json().catch(() => null);

  // Token vencido o inválido → cerrar sesión en toda la app
  if (respuesta.status === 401 && ruta !== '/login') {
    localStorage.removeItem('token');
    window.dispatchEvent(new Event('auth:logout'));
  }

  if (!respuesta.ok) {
    const error = new Error(datos?.message ?? 'No se pudo conectar con el servidor');
    error.status = respuesta.status;
    error.errors = datos?.errors ?? {};      // errores de validación (422)
    throw error;
  }

  return datos;
}
