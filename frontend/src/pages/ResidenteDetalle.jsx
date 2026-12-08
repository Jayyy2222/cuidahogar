import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  CartesianGrid, Legend, Line, LineChart, ReferenceLine,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { ArrowLeft, Pencil, Plus, TriangleAlert, UserMinus } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import FormResidente from '../components/FormResidente';
import FormMedicamento from '../components/FormMedicamento';

const ESTADOS = { pending: 'Pendiente', given: 'Dada', missed: 'Omitida', refused: 'Rechazada' };
const hora = (iso) => new Date(iso).toLocaleTimeString('es-BO', { hour: '2-digit', minute: '2-digit' });
const fechaHora = (iso) => new Date(iso).toLocaleString('es-BO', {
  day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit',
});

export default function ResidenteDetalle({ residentId }) {
  const params = useParams();
  const id = residentId ?? params.id;
  const { user } = useAuth();
  const navigate = useNavigate();
  const esPersonal = user.role !== 'family';
  const esAdmin = user.role === 'admin';

  const { oscuro } = useTheme();
  // Los gráficos SVG no leen variables CSS: se les pasan los colores según el tema
  const colores = oscuro
    ? { grilla: '#283330', texto: '#92a09a', sis: '#f97066', dia: '#84adff', pulso: '#47cd89', limite: '#fdb022' }
    : { grilla: '#e1e5df', texto: '#66716c', sis: '#b42318', dia: '#175cd3', pulso: '#187a3f', limite: '#b54708' };

  const [residente, setResidente] = useState(null);
  const [signos, setSignos] = useState([]);
  const [error, setError] = useState('');
  const [editando, setEditando] = useState(false);
  const [agregandoMed, setAgregandoMed] = useState(false);

  const cargar = useCallback(async () => {
    try {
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

  const serie = useMemo(() => [...signos].reverse().map((v) => ({
    etiqueta: fechaHora(v.measured_at),
    sistolica: v.systolic,
    diastolica: v.diastolic,
    pulso: v.heart_rate,
  })), [signos]);

  async function darDeBaja() {
    if (!confirm(`¿Dar de baja a ${residente.full_name}? Su historial se conserva.`)) return;
    try {
      await api(`/residents/${id}`, { method: 'DELETE' });
      navigate('/residentes');
    } catch (e) {
      alert(e.message);
    }
  }

  async function suspender(med) {
    if (!confirm(`¿Suspender ${med.name} ${med.dose}? Se quitarán sus dosis pendientes de hoy.`)) return;
    try {
      await api(`/medications/${med.id}/suspend`, { method: 'POST' });
      cargar();
    } catch (e) {
      alert(e.message);
    }
  }

  if (error) return <div className="tarjeta error"><TriangleAlert size={18} /> {error}</div>;
  if (!residente) return <div className="tarjeta">Cargando ficha…</div>;

  const ultimo = residente.latest_vital_sign;
  const medicamentos = residente.medications ?? [];
  const dosisHoy = residente.today_doses ?? [];

  return (
    <section className="ficha">
      {esPersonal && (
        <Link to="/residentes" className="volver"><ArrowLeft size={16} /> Volver a residentes</Link>
      )}

      {/* Cabecera */}
      <header className="ficha-cabecera tarjeta">
        <div className="avatar grande">{residente.first_name[0]}{residente.last_name[0]}</div>
        <div className="ficha-titulo">
          <h1 className="titulo-pagina">{residente.full_name}</h1>
          <p className="subtitulo-normal">
            {residente.age} años · Habitación {residente.room ?? '—'} · Sangre {residente.blood_type ?? '—'}
            {residente.status === 'inactive' && <> <span className="badge badge-missed">Dado de baja</span></>}
          </p>
          {residente.allergies && (
            <p className="alergia fuerte"><TriangleAlert size={15} /> Alergias: {residente.allergies}</p>
          )}
        </div>
        {esPersonal && (
          <div className="ficha-acciones">
            <button className="btn-secundario" onClick={() => setEditando(true)}>
              <Pencil size={16} /> Editar datos
            </button>
            {esAdmin && residente.status === 'active' && (
              <button className="btn-peligro" onClick={darDeBaja}>
                <UserMinus size={16} /> Dar de baja
              </button>
            )}
          </div>
        )}
      </header>

      {/* Alertas abiertas */}
      {residente.open_alerts?.length > 0 && (
        <div className="aviso-alertas">
          {residente.open_alerts.map((a) => (
            <p key={a.id} className={`alerta-linea nivel-${a.level}`}>
              <TriangleAlert size={16} /> {a.message}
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
          <div className="tarjeta-cabecera">
            <h2>Medicamentos activos</h2>
            {esPersonal && (
              <button className="btn-chip" onClick={() => setAgregandoMed(true)}><Plus size={15} /> Agregar</button>
            )}
          </div>
          <ul className="lista-simple">
            {medicamentos.map((m) => (
              <li key={m.id} className="fila-med">
                <div>
                  <strong>{m.name}</strong> {m.dose}
                  <small> · {m.schedule_times.join(', ')}</small>
                  {m.instructions && <div className="gris pequeno">{m.instructions}</div>}
                </div>
                {esPersonal && <button className="btn-link" onClick={() => suspender(m)}>Suspender</button>}
              </li>
            ))}
            {medicamentos.length === 0 && <li className="gris">Sin medicamentos activos.</li>}
          </ul>
        </div>

        {/* Dosis de hoy */}
        <div className="tarjeta">
          <h2>Dosis de hoy</h2>
          <ul className="lista-simple">
            {dosisHoy.map((d) => (
              <li key={d.id} className="fila-dosis">
                <span>{hora(d.scheduled_at)} · {d.medication?.name}</span>
                <span className={`badge badge-${d.status}`}>{ESTADOS[d.status]}</span>
              </li>
            ))}
            {dosisHoy.length === 0 && <li className="gris">No hay dosis programadas hoy.</li>}
          </ul>
        </div>

        {/* Información interna: solo personal */}
        {esPersonal && (
          <div className="tarjeta">
            <h2>Información</h2>
            {residente.medical_notes && <p><strong>Notas médicas:</strong> {residente.medical_notes}</p>}
            <p>
              <strong>Emergencia:</strong> {residente.emergency_contact?.name ?? '—'} · {residente.emergency_contact?.phone ?? ''}
            </p>
            {residente.family?.length > 0 && (
              <p>
                <strong>Familia en el sistema:</strong>{' '}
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
              <CartesianGrid strokeDasharray="3 3" stroke={colores.grilla} />
              <XAxis dataKey="etiqueta" fontSize={11} interval="preserveStartEnd" stroke={colores.texto} />
              <YAxis domain={[40, 200]} fontSize={12} stroke={colores.texto} />
              <Tooltip contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text)' }} />
              <Legend />
              <ReferenceLine y={160} stroke={colores.limite} strokeDasharray="5 5"
                             label={{ value: 'Límite 160', fontSize: 11, fill: colores.limite }} />
              <Line type="monotone" dataKey="sistolica" name="Sistólica" stroke={colores.sis} strokeWidth={2} dot={{ r: 3 }} />
              <Line type="monotone" dataKey="diastolica" name="Diastólica" stroke={colores.dia} strokeWidth={2} dot={{ r: 3 }} />
              <Line type="monotone" dataKey="pulso" name="Pulso" stroke={colores.pulso} strokeWidth={2} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>

      {esPersonal && residente.status === 'active' && <FormSignos residentId={id} onGuardado={cargar} />}

      {/* Ventanas */}
      {editando && (
        <FormResidente
          residente={residente}
          onCerrar={() => setEditando(false)}
          onGuardado={() => { setEditando(false); cargar(); }}
        />
      )}
      {agregandoMed && (
        <FormMedicamento
          residentId={id}
          onCerrar={() => setAgregandoMed(false)}
          onGuardado={() => { setAgregandoMed(false); cargar(); }}
        />
      )}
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

// ─── Formulario de signos vitales ───
const CAMPOS = [
  { name: 'systolic', label: 'Sistólica (mmHg)', placeholder: '120' },
  { name: 'diastolic', label: 'Diastólica (mmHg)', placeholder: '80' },
  { name: 'heart_rate', label: 'Pulso (lpm)', placeholder: '72' },
  { name: 'temperature', label: 'Temperatura (°C)', placeholder: '36.5', step: '0.1' },
  { name: 'oxygen_saturation', label: 'SpO₂ (%)', placeholder: '97' },
  { name: 'glucose', label: 'Glucosa (mg/dL)', placeholder: '110' },
];

function FormSignos({ residentId, onGuardado }) {
  const vacio = Object.fromEntries(CAMPOS.map((c) => [c.name, '']));
  const [valores, setValores] = useState({ ...vacio, notes: '' });
  const [errores, setErrores] = useState({});
  const [mensaje, setMensaje] = useState(null);
  const [enviando, setEnviando] = useState(false);

  const cambiar = (e) => setValores({ ...valores, [e.target.name]: e.target.value });

  async function guardar(e) {
    e.preventDefault();
    setEnviando(true);
    setErrores({});
    setMensaje(null);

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
      onGuardado();
      window.dispatchEvent(new Event('alertas:cambio'));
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
      <button className="btn-primario" disabled={enviando}>{enviando ? 'Guardando…' : 'Guardar control'}</button>
    </form>
  );
}