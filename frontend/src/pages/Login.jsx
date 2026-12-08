import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Activity, ClipboardCheck, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Logo from '../components/Logo';
import Reloj from '../components/Reloj';
import SelectorTema from '../components/SelectorTema';

const DEMO = [
  { etiqueta: 'Administración', email: 'admin@cuidahogar.test' },
  { etiqueta: 'Enfermería', email: 'ana@cuidahogar.test' },
  { etiqueta: 'Familiar', email: 'carla@cuidahogar.test' },
];

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  if (user) return <Navigate to="/" replace />;

  async function enviar(e) {
    e.preventDefault();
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
      <section className="login-lado">
        <Logo grande />
        <div>
          <h1>El cuidado de cada residente, registrado y a tiempo.</h1>
          <p>Medicación, signos vitales y alertas del hogar en un solo lugar, con la familia siempre informada.</p>
          <ul className="login-puntos">
            <li><ClipboardCheck size={20} /> Turnos de medicación al día</li>
            <li><Activity size={20} /> Signos vitales con alertas automáticas</li>
            <li><Users size={20} /> Acceso para familiares</li>
          </ul>
        </div>
        <Reloj />
      </section>

      <section className="login-zona">
        <SelectorTema />
        <form className="login-card" onSubmit={enviar}>
          <h2>Iniciar sesión</h2>
          <p>Ingresa con la cuenta que te asignó el hogar.</p>

          <label>
            Correo electrónico
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" required />
          </label>
          <label>
            Contraseña
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
          </label>

          {error && <p className="error" role="alert">{error}</p>}

          <button type="submit" className="btn-primario btn-grande" disabled={enviando}>
            {enviando ? 'Ingresando…' : 'Ingresar'}
          </button>

          <div className="demo">
            <span>Demostración:</span>
            {DEMO.map((d) => (
              <button type="button" key={d.email} className="btn-chip"
                      onClick={() => { setEmail(d.email); setPassword('password'); }}>
                {d.etiqueta}
              </button>
            ))}
          </div>
        </form>
      </section>
    </main>
  );
}