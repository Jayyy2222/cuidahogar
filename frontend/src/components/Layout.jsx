import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ROLES = { admin: 'Administrador', nurse: 'Enfermería', family: 'Familiar' };

// Cada opción dice qué roles la ven
const MENU = [
  { to: '/turno',       texto: 'Turno de hoy', icono: '💊', roles: ['admin', 'nurse'] },
  { to: '/residentes',  texto: 'Residentes',   icono: '👵', roles: ['admin', 'nurse'] },
  { to: '/mi-familiar', texto: 'Mi familiar',  icono: '🏠', roles: ['family'] },
  { to: '/alertas',     texto: 'Alertas',      icono: '🔔', roles: ['admin', 'nurse', 'family'] },
  { to: '/usuarios',    texto: 'Usuarios',     icono: '👥', roles: ['admin'] },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const opciones = MENU.filter((m) => m.roles.includes(user.role));

  return (
    <div className="app">
      <aside className="menu">
        <div className="menu-marca">🏠 CuidaHogar</div>

        <nav className="menu-nav">
          {opciones.map((o) => (
            <NavLink key={o.to} to={o.to} className="menu-item">
              <span aria-hidden="true">{o.icono}</span> {o.texto}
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
        <Outlet />   {/* aquí se dibuja la página actual */}
      </main>
    </div>
  );
}