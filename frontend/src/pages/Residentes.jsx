import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Search, TriangleAlert } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import FormResidente from '../components/FormResidente';

export default function Residentes() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [residentes, setResidentes] = useState(null);
  const [busqueda, setBusqueda] = useState('');
  const [error, setError] = useState('');
  const [creando, setCreando] = useState(false);

  useEffect(() => {
    const espera = setTimeout(() => {
      api(`/residents?status=active&search=${encodeURIComponent(busqueda)}`)
        .then((r) => { setResidentes(r.data); setError(''); })
        .catch((e) => setError(e.message));
    }, 300);
    return () => clearTimeout(espera);
  }, [busqueda]);

  return (
    <section>
      <header className="encabezado">
        <div>
          <h1 className="titulo-pagina">Residentes</h1>
          <p className="subtitulo">{residentes ? `${residentes.length} activos` : 'Cargando…'}</p>
        </div>
        {user.role === 'admin' && (
          <button className="btn-primario" onClick={() => setCreando(true)}><Plus size={18} /> Nuevo residente</button>
        )}
      </header>

      <div className="buscador">
        <Search size={18} />
        <input type="search" placeholder="Buscar por nombre, apellido o habitación"
               value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
      </div>

      {error && <div className="tarjeta error"><TriangleAlert size={18} /> {error}</div>}

      <div className="grilla-residentes">
        {residentes?.map((r) => (
          <Link key={r.id} to={`/residentes/${r.id}`} className="residente-card">
            <div className="avatar">{r.first_name[0]}{r.last_name[0]}</div>
            <div className="residente-info">
              <strong>{r.full_name}</strong>
              <small>{r.age} años · Hab. {r.room ?? '—'} · {r.blood_type ?? '—'}</small>
              {r.allergies && <small className="alergia"><TriangleAlert size={13} /> Alergia: {r.allergies}</small>}
            </div>
            {r.open_alerts_count > 0 && <span className="globo" title="Alertas abiertas">{r.open_alerts_count}</span>}
          </Link>
        ))}
        {residentes?.length === 0 && <div className="tarjeta vacio"><p>No se encontraron residentes.</p></div>}
      </div>

      {creando && (
        <FormResidente onCerrar={() => setCreando(false)} onGuardado={(nuevo) => navigate(`/residentes/${nuevo.id}`)} />
      )}
    </section>
  );
}