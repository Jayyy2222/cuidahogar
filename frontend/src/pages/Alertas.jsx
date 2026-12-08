import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check, ChevronLeft, ChevronRight, CircleCheck, FileText,
  HeartPulse, Pill, RefreshCw, Siren, TriangleAlert,
} from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';

const TIPOS = {
  help_button: { texto: 'Botón de ayuda', Icono: Siren },
  vital_sign: { texto: 'Signos vitales', Icono: HeartPulse },
  missed_dose: { texto: 'Dosis omitida', Icono: Pill },
  other: { texto: 'Otro', Icono: FileText },
};
const ORIGEN = { cuidabot: 'CuidaBot', system: 'Sistema', panel: 'Panel' };
const NIVEL = { critical: 'Crítica', warning: 'Advertencia', info: 'Info' };
const FILTROS = [
  { id: 'open', texto: 'Abiertas' },
  { id: 'attended', texto: 'Atendidas' },
  { id: 'all', texto: 'Todas' },
];

const fechaHora = (iso) => new Date(iso).toLocaleString('es-BO', {
  day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit',
});
const minutosEntre = (a, b) => Math.round((new Date(b) - new Date(a)) / 60000);

export default function Alertas() {
  const { user } = useAuth();
  const esPersonal = user.role !== 'family';

  const [filtro, setFiltro] = useState('open');
  const [pagina, setPagina] = useState(1);
  const [resultado, setResultado] = useState(null);
  const [error, setError] = useState('');
  const [atendiendo, setAtendiendo] = useState(null);

  const cargar = useCallback(async () => {
    try {
      setResultado(await api(`/alerts?status=${filtro}&page=${pagina}`));
      setError('');
    } catch (e) {
      setError(e.message);
    }
  }, [filtro, pagina]);

  useEffect(() => {
    cargar();
    const intervalo = setInterval(cargar, 30_000);
    return () => clearInterval(intervalo);
  }, [cargar]);

  function cambiarFiltro(id) {
    setFiltro(id);
    setPagina(1);
  }

  async function atender(alerta) {
    setAtendiendo(alerta.id);
    try {
      await api(`/alerts/${alerta.id}/attend`, { method: 'POST' });
      await cargar();
      window.dispatchEvent(new Event('alertas:cambio'));
    } catch (e) {
      alert(e.message);
    } finally {
      setAtendiendo(null);
    }
  }

  return (
    <section>
      <header className="encabezado">
        <div>
          <h1 className="titulo-pagina">Alertas</h1>
          <p className="subtitulo">
            {resultado ? `${resultado.total} ${filtro === 'open' ? 'abiertas' : 'en total'}` : 'Cargando…'}
          </p>
        </div>
        <button className="btn-secundario" onClick={cargar}><RefreshCw size={16} /> Actualizar</button>
      </header>

      <div className="pestanas">
        {FILTROS.map((f) => (
          <button key={f.id} className={filtro === f.id ? 'activa' : ''} onClick={() => cambiarFiltro(f.id)}>
            {f.texto}
          </button>
        ))}
      </div>

      {error && <div className="tarjeta error"><TriangleAlert size={18} /> {error}</div>}

      <div className="lista-alertas">
        {resultado?.data.map((a) => {
          const { texto, Icono } = TIPOS[a.type];
          return (
            <article key={a.id} className={`alerta-card nivel-borde-${a.level} ${a.status === 'attended' ? 'atendida' : ''}`}>
              <div className="alerta-cuerpo">
                <div className="alerta-tipo">
                  <span className="alerta-tipo-texto"><Icono size={16} /> {texto}</span>
                  <span className={`badge nivel-${a.level}`}>{NIVEL[a.level]}</span>
                </div>
                <strong className="alerta-mensaje">{a.message}</strong>
                <small className="gris">
                  {esPersonal
                    ? <Link to={`/residentes/${a.resident.id}`}>{a.resident.first_name} {a.resident.last_name}</Link>
                    : `${a.resident.first_name} ${a.resident.last_name}`}
                  {' · '}Hab. {a.resident.room} · {fechaHora(a.created_at)} · {ORIGEN[a.source]}
                </small>
                {a.status === 'attended' && (
                  <small className="atendida-por">
                    <Check size={14} /> Atendida por {a.attendant?.name ?? '—'} · {fechaHora(a.attended_at)} ·{' '}
                    <strong>{minutosEntre(a.created_at, a.attended_at)} min</strong> de respuesta
                  </small>
                )}
              </div>

              {esPersonal && a.status === 'open' && (
                <button className="btn-ok" disabled={atendiendo === a.id} onClick={() => atender(a)}>
                  {atendiendo === a.id ? 'Guardando…' : <><Check size={18} /> Atender</>}
                </button>
              )}
            </article>
          );
        })}

        {resultado?.data.length === 0 && (
          <div className="tarjeta vacio">
            <CircleCheck size={28} />
            <p>{filtro === 'open' ? 'No hay alertas abiertas. Todo en orden.' : 'No hay alertas.'}</p>
          </div>
        )}
      </div>

      {resultado?.last_page > 1 && (
        <div className="paginacion">
          <button className="btn-secundario" disabled={pagina === 1} onClick={() => setPagina(pagina - 1)}>
            <ChevronLeft size={16} /> Anterior
          </button>
          <span>Página {resultado.current_page} de {resultado.last_page}</span>
          <button className="btn-secundario" disabled={pagina === resultado.last_page} onClick={() => setPagina(pagina + 1)}>
            Siguiente <ChevronRight size={16} />
          </button>
        </div>
      )}
    </section>
  );
}