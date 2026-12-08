import { useEffect, useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { Bell, Bot, ClipboardCheck, HeartHandshake, LogOut, UserCog, Users } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import Logo from './Logo';
import Reloj from './Reloj';
import SelectorTema from './SelectorTema';

const ROLES = { admin: 'Administración', nurse: 'Enfermería', family: 'Familiar' };

const MENU = [
  { to: '/turno', texto: 'Turno de hoy', Icono: ClipboardCheck, roles: ['admin', 'nurse'] },
  { to: '/residentes', texto: 'Residentes', Icono: Users, roles: ['admin', 'nurse'] },
  { to: '/mi-familiar', texto: 'Mi familiar', Icono: HeartHandshake, roles: ['family'] },
  { to: '/alertas', texto: 'Alertas', Icono: Bell, roles: ['admin', 'nurse', 'family'], contador: true },
  { to: '/dispositivos', texto: 'CuidaBots', Icono: Bot, roles: ['admin'] },
  { to: '/usuarios', texto: 'Usuarios', Icono: UserCog, roles: ['admin'] },
];

function saludo() {
  const h = new Date().getHours();
  return h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches';
}

export default function Layout() {
  const { user, logout } = useAuth();
  const [abiertas, setAbiertas] = useState(0);
  const opciones = MENU.filter((m) => m.roles.includes(user.role));
  const iniciales = user.name.replace(/^Lic\.\s*/, '').split(' ').map((p) => p[0]).slice(0, 2).join('');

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
        <Logo />

        <nav className="menu-nav">
          {opciones.map(({ to, texto, Icono, contador }) => (
            <NavLink key={to} to={to} className="menu-item">
              <Icono size={19} strokeWidth={1.9} />
              <span>{texto}</span>
              {contador && abiertas > 0 && <span className="menu-contador">{abiertas}</span>}
            </NavLink>
          ))}
        </nav>

        <div className="menu-usuario">
          <div className="avatar avatar-chico">{iniciales}</div>
          <div className="menu-usuario-datos">
            <strong>{user.name}</strong>
            <small>{ROLES[user.role]}</small>
          </div>
          <button className="btn-icono" onClick={logout} title="Cerrar sesión" aria-label="Cerrar sesión">
            <LogOut size={18} />
          </button>
        </div>
      </aside>

      <div className="principal">
        <header className="topbar">
          <div className="topbar-saludo">
            {saludo()}, {user.name.split(' ').slice(0, 2).join(' ')}
            <small>{ROLES[user.role]}</small>
          </div>
          <div className="topbar-derecha">
            <Reloj />
            <SelectorTema />
          </div>
        </header>

        <main className="contenido">
          <Outlet />
        </main>
      </div>
    </div>
  );
}