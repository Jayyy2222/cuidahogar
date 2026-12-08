import { useAuth } from '../context/AuthContext';

const ROLES = { admin: 'Administrador', nurse: 'Enfermería', family: 'Familiar' };

export default function Inicio() {
  const { user, logout } = useAuth();

  return (
    <main className="contenedor">
      <header className="barra">
        <strong>🏠 CuidaHogar</strong>
        <button className="btn-secundario" onClick={logout}>Cerrar sesión</button>
      </header>

      <section className="tarjeta">
        <h2>Hola, {user.name} 👋</h2>
        <p>Rol: <span className="etiqueta">{ROLES[user.role]}</span></p>

        {user.role === 'family' && (
          <>
            <h3>Tus familiares</h3>
            <ul>
              {user.residents.map((r) => (
                <li key={r.id}>{r.first_name} {r.last_name} · Hab. {r.room}</li>
              ))}
            </ul>
          </>
        )}
      </section>
    </main>
  );
}