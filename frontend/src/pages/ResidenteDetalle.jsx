import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  CartesianGrid, Legend, Line, LineChart, ReferenceLine,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';

const ESTADOS = { pending: 'Pendiente', given: 'Dada', missed: 'Omitida', refused: 'Rechazada' };
const hora = (iso) => new Date(iso).toLocaleTimeString('es-BO', { hour: '2-digit', minute: '2-digit' });
const fechaHora = (iso) => new Date(iso).toLocaleString('es-BO', {
  day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit',
});

// residentId llega como prop (vista familia) o desde la URL (/residentes/3)
export default function ResidenteDetalle({ residentId }) {
  const params = useParams();
  const id = residentId ?? params.id;
  const { user } = useAuth();
  const esPersonal = user.role !== 'family';

  const [residente, setResidente] = useState(null);
  const [signos, setSignos] = useState([]);
  const [error, setError] = useState('');

  const cargar = useCallback(async () => {
    try {
      // Las dos peticiones salen al mismo tiempo
      const [r, s] = await Promise.all([
        api(`/residents/${id}`),
        api(`/residents/${id}/vital-signs?days=7`),
      ]);
      setResidente(r.data);
      setSignos(s);
      setError('');
    } catch (e) {
      setError(e.message);
    }
  }, [id]);

  useEffect(() => { cargar(); }, [cargar]);

  // Datos para el gráfico: del más antiguo al más reciente
  const serie = useMemo(() => [...signos].reverse().map((v) => ({
    etiqueta: fechaHora(v.measured_at),
    sistolica: v.systolic,
    diastolica: v.diastolic,
    pulso: v.heart_rate,
  })), [signos]);

  if (error) return <div className="tarjeta error">⚠️ {error}</div>;
  if (!residente) return <div className="tarjeta">Cargando ficha…</div>;

  const ultimo = residente.latest_vital_sign;

  return (
    <section className="ficha">
      {esPersonal && <Link to="/residentes" className="volver">← Volver a residentes</Link>}

      {/* Cabecera */}
      <header className="ficha-cabecera tarjeta">
        <div className="avatar grande">{residente.first_name[0]}{residente.last_name[0]}</div>
        <div>
          <h1 className="titulo-pagina">{residente.full_name}</h1>
          <p className="subtitulo-normal">
            {residente.age} años · Habitación {residente.room} · Sangre {residente.blood_type ?? '—'}
          </p>
          {residente.allergies && <p className="alergia fuerte">⚠ Alergias: {residente.allergies}</p>}
        </div>
      </header>

      {/* Alertas abiertas */}
      {residente.open_alerts?.length > 0 && (
        <div className="aviso-alertas">
          {residente.open_alerts.map((a) => (
            <p key={a.id} className={`alerta-linea nivel-${a.level}`}>
              {a.level === 'critical' ? '🔴' : '🟠'} {a.message}
              <small> · {fechaHora(a.created_at)}</small>
            </p>
          ))}
        </div>
      )}

      <div className="ficha-grilla">
        {/* Último control */}
        <div className="tarjeta">
          <h2>Último control</h2>
          {ultimo ? (
            <>
              <div className="signos">
                <Signo etiqueta="Presión" valor={ultimo.systolic && `${ultimo.systolic}/${ultimo.diastolic}`} unidad="mmHg" />
                <Signo etiqueta="Pulso" valor={ultimo.heart_rate} unidad="lpm" />
                <Signo etiqueta="Temp." valor={ultimo.temperature} unidad="°C" />
                <Signo etiqueta="SpO₂" valor={ultimo.oxygen_saturation} unidad="%" />
                <Signo etiqueta="Glucosa" valor={ultimo.glucose} unidad="mg/dL" />
              </div>
              <small className="gris">Medido: {fechaHora(ultimo.measured_at)}</small>
            </>
          ) : <p className="gris">Sin registros todavía.</p>}
        </div>

        {/* Medicamentos */}
        <div className="tarjeta">
          <h2>Medicamentos activos</h2>
          <ul className="lista-simple">
            {(residente.medications ?? []).map((m) => (
              <li key={m.id}>
                <strong>{m.name}</strong> {m.dose}
                <small> · {m.schedule_times.join(', ')}</small>
                {m.instructions && <div className="gris pequeno">{m.instructions}</div>}
              </li>
            ))}
{!residente.medications?.length && <li className="gris">Sin medicamentos activos.</li>}          </ul>
        </div>

        {/* Dosis de hoy */}
        <div className="tarjeta">
          <h2>Dosis de hoy</h2>
          <ul className="lista-simple">
            {(residente.today_doses ?? []).map((d) => (
              <li key={d.id} className="fila-dosis">
                <span>{hora(d.scheduled_at)} · {d.medication.name}</span>
                <span className={`badge badge-${d.status}`}>{ESTADOS[d.status]}</span>
              </li>
            ))}
{!residente.today_doses?.length && <li className="gris">No hay dosis programadas hoy.</li>}          </ul>
        </div>

        {/* Datos internos: solo personal */}
        {esPersonal && (
          <div className="tarjeta">
            <h2>Información</h2>
            {residente.medical_notes && <p><strong>Notas médicas:</strong> {residente.medical_notes}</p>}
            <p><strong>Emergencia:</strong> {residente.emergency_contact?.name ?? '—'} · {residente.emergency_contact?.phone ?? ''}</p>
            {residente.family?.length > 0 && (
              <p><strong>Familia en el sistema:</strong>{' '}
                {residente.family.map((f) => `${f.name} (${f.relationship ?? 'familiar'})`).join(', ')}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Gráfico */}
      <div className="tarjeta">
        <h2>Presión y pulso · últimos 7 días</h2>
        {serie.length === 0 ? <p className="gris">Sin datos para graficar.</p> : (
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={serie} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="etiqueta" fontSize={11} interval="preserveStartEnd" />
              <YAxis domain={[40, 200]} fontSize={12} />
              <Tooltip />
              <Legend />
              <ReferenceLine y={160} stroke="#f59e0b" strokeDasharray="5 5" label={{ value: 'Límite 160', fontSize: 11, fill: '#b45309' }} />
              <Line type="monotone" dataKey="sistolica" name="Sistólica" stroke="#b91c1c" strokeWidth={2} dot={{ r: 3 }} />
              <Line type="monotone" dataKey="diastolica" name="Diastólica" stroke="#2563eb" strokeWidth={2} dot={{ r: 3 }} />
              <Line type="monotone" dataKey="pulso" name="Pulso" stroke="#16a34a" strokeWidth={2} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Registrar signos: solo personal */}
      {esPersonal && <FormSignos residentId={id} onGuardado={cargar} />}
    </section>
  );
}

// ─── Un valor del último control ───
function Signo({ etiqueta, valor, unidad }) {
  return (
    <div className="signo">
      <small>{etiqueta}</small>
      <strong>{valor ?? '—'}</strong>
      {valor && <small>{unidad}</small>}
    </div>
  );
}

// ─── Formulario para registrar signos vitales ───
const CAMPOS = [
  { name: 'systolic', label: 'Sistólica (mmHg)', placeholder: '120' },
  { name: 'diastolic', label: 'Diastólica (mmHg)', placeholder: '80' },
  { name: 'heart_rate', label: 'Pulso (lpm)', placeholder: '72' },
  { name: 'temperature', label: 'Temperatura (°C)', placeholder: '36.5', step: '0.1' },
  { name: 'oxygen_saturation', label: 'SpO₂ (%)', placeholder: '97' },
  { name: 'glucose', label: 'Glucosa (mg/dL)', placeholder: '110' },
];

function FormSignos({ residentId, onGuardado }) {
  const vacio = Object.fromEntries(CAMPOS.map((c) => [c.name, ''])); // { systolic: '', ... }
  const [valores, setValores] = useState({ ...vacio, notes: '' });
  const [errores, setErrores] = useState({});
  const [mensaje, setMensaje] = useState(null);
  const [enviando, setEnviando] = useState(false);

  function cambiar(e) {
    setValores({ ...valores, [e.target.name]: e.target.value });
  }

  async function guardar(e) {
    e.preventDefault();
    setEnviando(true);
    setErrores({});
    setMensaje(null);

    // Enviar solo lo que se llenó, convertido a número
    const body = {};
    for (const c of CAMPOS) {
      if (valores[c.name] !== '') body[c.name] = Number(valores[c.name]);
    }
    if (valores.notes) body.notes = valores.notes;

    try {
      const r = await api(`/residents/${residentId}/vital-signs`, { method: 'POST', body });
      setMensaje(r.alert
        ? { tipo: r.alert.level, texto: `Se generó una alerta ${r.alert.level === 'critical' ? 'CRÍTICA' : 'de advertencia'}: ${r.alert.message}` }
        : { tipo: 'ok', texto: 'Registrado. Todos los valores están dentro de rango.' });
      setValores({ ...vacio, notes: '' });
      onGuardado();                         // recarga la ficha y el gráfico
    } catch (err) {
      setErrores(err.errors);
      setMensaje({ tipo: 'error', texto: err.message });
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form className="tarjeta" onSubmit={guardar}>
      <h2>Registrar signos vitales</h2>
      <div className="form-grilla">
        {CAMPOS.map((c) => (
          <label key={c.name}>
            {c.label}
            <input type="number" name={c.name} step={c.step ?? '1'} placeholder={c.placeholder}
                   value={valores[c.name]} onChange={cambiar} />
            {errores[c.name] && <small className="error-campo">{errores[c.name][0]}</small>}
          </label>
        ))}
      </div>
      <label>
        Observaciones
        <input name="notes" value={valores.notes} onChange={cambiar} placeholder="Opcional" />
      </label>

      {mensaje && <p className={`mensaje mensaje-${mensaje.tipo}`}>{mensaje.texto}</p>}

      <button className="btn-primario" disabled={enviando}>
        {enviando ? 'Guardando…' : 'Guardar control'}
      </button>
    </form>
  );
}