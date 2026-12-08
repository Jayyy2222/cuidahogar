import { useEffect, useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';

const ROLES = { admin: 'Administrador', nurse: 'Enfermería', family: 'Familiar' };

const MENU = [
  { to: '/turno',       texto: 'Turno de hoy', icono: '💊', roles: ['admin', 'nurse'] },
  { to: '/residentes',  texto: 'Residentes',   icono: '👵', roles: ['admin', 'nurse'] },
  { to: '/mi-familiar', texto: 'Mi familiar',  icono: '🏠', roles: ['family'] },
  { to: '/alertas',     texto: 'Alertas',      icono: '🔔', roles: ['admin', 'nurse', 'family'], contador: true },
  { to: '/usuarios',    texto: 'Usuarios',     icono: '👥', roles: ['admin'] },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const [abiertas, setAbiertas] = useState(0);
  const opciones = MENU.filter((m) => m.roles.includes(user.role));

  // Contar alertas abiertas cada 30 s (y cuando alguien atiende una)
  useEffect(() => {
    const contar = () => api('/alerts?status=open').then((r) => setAbiertas(r.total)).catch(() => {});
    contar();
    const intervalo = setInterval(contar, 30_000);
    window.addEventListener('alertas:cambio', contar);
    return () => {
      clearInterval(intervalo);
      window.removeEventListener('alertas:cambio', contar);
    };
  }, []);

  return (
    <div className="app">
      <aside className="menu">
        <div className="menu-marca">🏠 CuidaHogar</div>

        <nav className="menu-nav">
          {opciones.map((o) => (
            <NavLink key={o.to} to={o.to} className="menu-item">
              <span aria-hidden="true">{o.icono}</span> {o.texto}
              {o.contador && abiertas > 0 && <span className="menu-contador">{abiertas}</span>}
            </NavLink>
          ))}
        </nav>

        <div className="menu-usuario">
          <strong>{user.name}</strong>
          <small>{ROLES[user.role]}</small>
          <button className="btn-secundario" onClick={logout}>Cerrar sesión</button>
        </div>
      </aside>

      <main className="contenido">
        <Outlet />
      </main>
    </div>
  );
}