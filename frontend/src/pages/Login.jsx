import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const DEMO = [
  { etiqueta: 'Admin', email: 'admin@cuidahogar.test' },
  { etiqueta: 'Enfermera', email: 'ana@cuidahogar.test' },
  { etiqueta: 'Familiar', email: 'carla@cuidahogar.test' },
];

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  if (user) return <Navigate to="/" replace />;   // ya tiene sesión

  async function enviar(e) {
    e.preventDefault();                             // evita recargar la página
    setError('');
    setEnviando(true);
    try {
      await login(email, password);
      navigate('/');
    } catch (err) {
      setError(err.errors?.email?.[0] ?? err.message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <main className="login">
      <form className="login-card" onSubmit={enviar}>
        <div className="marca">
          <span className="marca-icono">🏠</span>
          <h1>CuidaHogar</h1>
          <p>Gestión de cuidado para hogares de adultos mayores</p>
        </div>

        <label>
          Correo electrónico
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)}
                 autoComplete="username" required />
        </label>

        <label>
          Contraseña
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)}
                 autoComplete="current-password" required />
        </label>

        {error && <p className="error" role="alert">{error}</p>}

        <button type="submit" className="btn-primario" disabled={enviando}>
          {enviando ? 'Ingresando…' : 'Ingresar'}
        </button>

        <div className="demo">
          <span>Acceso de demostración:</span>
          {DEMO.map((d) => (
            <button type="button" key={d.email} className="btn-chip"
                    onClick={() => { setEmail(d.email); setPassword('password'); }}>
              {d.etiqueta}
            </button>
          ))}
        </div>
      </form>
    </main>
  );
}