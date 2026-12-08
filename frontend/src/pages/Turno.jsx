import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '../api/client';

const ESTADOS = { pending: 'Pendiente', given: 'Dada', missed: 'Omitida', refused: 'Rechazada' };

const FILTROS = [
  { id: 'pendientes', texto: 'Pendientes' },
  { id: 'atrasadas',  texto: 'Atrasadas' },
  { id: 'todas',      texto: 'Todas' },
];

export default function Turno() {
  const [datos, setDatos] = useState(null);        // respuesta de /api/shift
  const [error, setError] = useState('');
  const [filtro, setFiltro] = useState('pendientes');
  const [ocupado, setOcupado] = useState(null);    // id de la dosis que se está guardando
  const [omitiendo, setOmitiendo] = useState(null); // dosis abierta en el modal

  // Pedir el turno al servidor
  const cargar = useCallback(async () => {
    try {
      setDatos(await api('/shift'));
      setError('');
    } catch (e) {
      setError(e.message);
    }
  }, []);

  // Al abrir la página y luego cada 60 segundos
  useEffect(() => {
    cargar();
    const intervalo = setInterval(cargar, 60_000);
    return () => clearInterval(intervalo);         // limpiar al salir de la página
  }, [cargar]);

  // Cambiar UNA dosis en la lista sin recargar todo
  function reemplazar(dosis) {
    setDatos((d) => ({ ...d, doses: d.doses.map((x) => (x.id === dosis.id ? dosis : x)) }));
  }

  async function darDosis(dosis) {
    setOcupado(dosis.id);
    try {
      const r = await api(`/doses/${dosis.id}/give`, { method: 'POST' });
      reemplazar(r.data);
    } catch (e) {
      alert(e.message);
      cargar();
    } finally {
      setOcupado(null);
    }
  }

  // Resumen calculado a partir de la lista (se actualiza solo)
  const resumen = useMemo(() => {
    const doses = datos?.doses ?? [];
    const contar = (estado) => doses.filter((d) => d.status === estado).length;
    return {
      total: doses.length,
      dadas: contar('given'),
      pendientes: contar('pending'),
      noDadas: contar('missed') + contar('refused'),
    };
  }, [datos]);

  // Lista filtrada y agrupada por hora
  const grupos = useMemo(() => {
    const doses = (datos?.doses ?? []).filter((d) =>
      filtro === 'pendientes' ? d.status === 'pending'
      : filtro === 'atrasadas' ? d.is_late
      : true
    );
    return doses.reduce((acc, d) => {
      (acc[d.time] ??= []).push(d);
      return acc;
    }, {});
  }, [datos, filtro]);

  if (error) return <div className="tarjeta error">⚠️ {error}</div>;
  if (!datos) return <div className="tarjeta">Cargando turno…</div>;

  const fecha = new Date(`${datos.date}T00:00`).toLocaleDateString('es-BO', {
    weekday: 'long', day: 'numeric', month: 'long',
  });
  const avance = resumen.total ? Math.round(((resumen.total - resumen.pendientes) / resumen.total) * 100) : 0;

  return (
    <section>
      <header className="encabezado">
        <div>
          <h1 className="titulo-pagina">Turno de hoy</h1>
          <p className="subtitulo">{fecha}</p>
        </div>
        <button className="btn-secundario" onClick={cargar}>↻ Actualizar</button>
      </header>

      {/* Resumen */}
      <div className="resumen">
        <div className="resumen-item"><span>{resumen.total}</span>Programadas</div>
        <div className="resumen-item ok"><span>{resumen.dadas}</span>Dadas</div>
        <div className="resumen-item pendiente"><span>{resumen.pendientes}</span>Pendientes</div>
        <div className="resumen-item mal"><span>{resumen.noDadas}</span>No dadas</div>
      </div>
      <div className="progreso" aria-label={`Avance ${avance}%`}>
        <div style={{ width: `${avance}%` }} />
      </div>

      {/* Filtros */}
      <div className="pestanas">
        {FILTROS.map((f) => (
          <button key={f.id} className={filtro === f.id ? 'activa' : ''} onClick={() => setFiltro(f.id)}>
            {f.texto}
          </button>
        ))}
      </div>

      {/* Dosis agrupadas por hora */}
      {Object.keys(grupos).length === 0 && (
        <div className="tarjeta vacio">✅ No hay dosis en esta vista.</div>
      )}

      {Object.entries(grupos).map(([hora, lista]) => (
        <div key={hora} className="grupo-hora">
          <h2>{hora}</h2>
          <div className="lista-dosis">
            {lista.map((d) => (
              <article key={d.id} className={`dosis estado-${d.status} ${d.is_late ? 'atrasada' : ''}`}>
                <div className="dosis-info">
                  <strong>{d.resident.full_name}</strong>
                  <small>Hab. {d.resident.room}</small>
                  <p className="dosis-med">💊 {d.medication.name} · {d.medication.dose}</p>
                  {d.medication.instructions && <small className="nota">{d.medication.instructions}</small>}
                  {d.status === 'given' && (
                    <small className="nota">✔ {d.given_at} · {d.given_by} {d.source === 'cuidabot' && '· vía CuidaBot 🤖'}</small>
                  )}
                  {d.notes && d.status !== 'given' && <small className="nota">📝 {d.notes}</small>}
                </div>

                <div className="dosis-acciones">
                  <span className={`badge badge-${d.status}`}>
                    {d.is_late ? '⏰ Atrasada' : ESTADOS[d.status]}
                  </span>
                  {d.status === 'pending' && (
                    <>
                      <button className="btn-ok" disabled={ocupado === d.id} onClick={() => darDosis(d)}>
                        {ocupado === d.id ? 'Guardando…' : '✓ Dar'}
                      </button>
                      <button className="btn-link" onClick={() => setOmitiendo(d)}>No se dio</button>
                    </>
                  )}
                </div>
              </article>
            ))}
          </div>
        </div>
      ))}

      {omitiendo && (
        <ModalOmitir
          dosis={omitiendo}
          onCerrar={() => setOmitiendo(null)}
          onGuardado={(d) => { reemplazar(d); setOmitiendo(null); }}
        />
      )}
    </section>
  );
}

// ─── Modal para registrar una dosis no dada ───
function ModalOmitir({ dosis, onCerrar, onGuardado }) {
  const [estado, setEstado] = useState('refused');
  const [notas, setNotas] = useState('');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  async function guardar(e) {
    e.preventDefault();
    setEnviando(true);
    try {
      const r = await api(`/doses/${dosis.id}/skip`, {
        method: 'POST',
        body: { status: estado, notes: notas },
      });
      onGuardado(r.data);
    } catch (err) {
      setError(err.errors?.notes?.[0] ?? err.message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="modal-fondo" onClick={onCerrar}>
      <form className="modal" onClick={(e) => e.stopPropagation()} onSubmit={guardar}>
        <h2>Dosis no dada</h2>
        <p>{dosis.resident.full_name} · {dosis.medication.name} {dosis.medication.dose} · {dosis.time}</p>

        <label>
          Motivo
          <select value={estado} onChange={(e) => setEstado(e.target.value)}>
            <option value="refused">El residente la rechazó</option>
            <option value="missed">No se pudo administrar</option>
          </select>
        </label>

        <label>
          Detalle (obligatorio)
          <textarea rows="3" value={notas} onChange={(e) => setNotas(e.target.value)}
                    placeholder="Ej.: Dijo que le cae mal en ayunas" />
        </label>

        {error && <p className="error">{error}</p>}

        <div className="modal-botones">
          <button type="button" className="btn-secundario" onClick={onCerrar}>Cancelar</button>
          <button type="submit" className="btn-primario" disabled={enviando}>
            {enviando ? 'Guardando…' : 'Guardar'}
          </button>
        </div>
      </form>
    </div>
  );
}