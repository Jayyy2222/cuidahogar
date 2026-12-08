import { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [cargando, setCargando] = useState(true);

  // Al abrir la app: si hay token guardado, preguntar "¿quién soy?"
  useEffect(() => {
    if (!localStorage.getItem('token')) {
      setCargando(false);
      return;
    }
    api('/me')
      .then(setUser)
      .catch(() => localStorage.removeItem('token'))
      .finally(() => setCargando(false));
  }, []);

  // Si client.js detecta un 401, cerrar la sesión aquí también
  useEffect(() => {
    const cerrar = () => setUser(null);
    window.addEventListener('auth:logout', cerrar);
    return () => window.removeEventListener('auth:logout', cerrar);
  }, []);

  async function login(email, password) {
    const datos = await api('/login', {
      method: 'POST',
      body: { email, password, device_name: 'web' },
    });
    localStorage.setItem('token', datos.token);
    const yo = await api('/me');           // incluye a sus residentes si es familiar
    setUser(yo);
    return yo;
  }

  async function logout() {
    try {
      await api('/logout', { method: 'POST' });
    } catch {
      /* aunque falle, cerramos sesión localmente */
    }
    localStorage.removeItem('token');
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, cargando, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);