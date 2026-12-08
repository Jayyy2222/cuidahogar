import { useCallback, useEffect, useState } from 'react';
import { Plus, TriangleAlert, X } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import Modal from '../components/Modal';

const ROLES = { admin: 'Administración', nurse: 'Enfermería', family: 'Familiar' };
const FILTROS = [
  { id: '', texto: 'Todos' },
  { id: 'nurse', texto: 'Enfermería' },
  { id: 'family', texto: 'Familiares' },
  { id: 'admin', texto: 'Administración' },
];

export default function Usuarios() {
  const { user: yo } = useAuth();
  const [rol, setRol] = useState('');
  const [usuarios, setUsuarios] = useState(null);
  const [residentes, setResidentes] = useState([]);
  const [error, setError] = useState('');
  const [creando, setCreando] = useState(false);

  const cargar = useCallback(async () => {
    try {
      const [u, r] = await Promise.all([
        api(`/users${rol ? `?role=${rol}` : ''}`),
        api('/residents?status=active'),
      ]);
      setUsuarios(u);
      setResidentes(r.data);
      setError('');
    } catch (e) {
      setError(e.message);
    }
  }, [rol]);

  useEffect(() => { cargar(); }, [cargar]);

  async function eliminar(u) {
    if (!confirm(`¿Eliminar la cuenta de ${u.name}? Su historial de registros se conserva.`)) return;
    try {
      await api(`/users/${u.id}`, { method: 'DELETE' });
      cargar();
    } catch (e) {
      alert(e.message);
    }
  }

  async function desvincular(u, r) {
    try {
      await api(`/users/${u.id}/residents/${r.id}`, { method: 'DELETE' });
      cargar();
    } catch (e) {
      alert(e.message);
    }
  }

  return (
    <section>
      <header className="encabezado">
        <div>
          <h1 className="titulo-pagina">Usuarios</h1>
          <p className="subtitulo">Personal del hogar y familiares con acceso</p>
        </div>
        <button className="btn-primario" onClick={() => setCreando(true)}><Plus size={18} /> Nuevo usuario</button>
      </header>

      <div className="pestanas">
        {FILTROS.map((f) => (
          <button key={f.id} className={rol === f.id ? 'activa' : ''} onClick={() => setRol(f.id)}>{f.texto}</button>
        ))}
      </div>

      {error && <div className="tarjeta error"><TriangleAlert size={18} /> {error}</div>}

      <div className="lista-usuarios">
        {usuarios?.map((u) => (
          <article key={u.id} className="usuario-card tarjeta">
            <div className="usuario-datos">
              <div className="avatar">
                {u.name.replace(/^Lic\.\s*/, '').split(' ').map((p) => p[0]).slice(0, 2).join('')}
              </div>
              <div>
                <strong>{u.name}</strong> <span className="etiqueta">{ROLES[u.role]}</span>
                <div className="gris pequeno">{u.email}{u.phone && ` · ${u.phone}`}</div>
              </div>
              {u.id !== yo.id && (
                <button className="btn-link btn-eliminar" onClick={() => eliminar(u)}>Eliminar</button>
              )}
            </div>

            {u.role === 'family' && (
              <div className="usuario-vinculos">
                <span className="gris pequeno">Familiares en el hogar:</span>
                {u.residents.map((r) => (
                  <span key={r.id} className="chip">
                    {r.first_name} {r.last_name} ({r.pivot?.relationship ?? 'familiar'})
                    <button aria-label="Quitar vínculo" onClick={() => desvincular(u, r)}><X size={14} /></button>
                  </span>
                ))}
                <Vincular usuario={u} residentes={residentes} onListo={cargar} />
              </div>
            )}
          </article>
        ))}
      </div>

      {creando && (
        <FormUsuario onCerrar={() => setCreando(false)} onGuardado={() => { setCreando(false); cargar(); }} />
      )}
    </section>
  );
}

// ─── Vincular un familiar con un residente ───
function Vincular({ usuario, residentes, onListo }) {
  const [residenteId, setResidenteId] = useState('');
  const [parentesco, setParentesco] = useState('');
  const disponibles = residentes.filter((r) => !usuario.residents.some((v) => v.id === r.id));

  async function vincular() {
    if (!residenteId) return;
    try {
      await api(`/users/${usuario.id}/residents`, {
        method: 'POST',
        body: { resident_id: Number(residenteId), relationship: parentesco || null },
      });
      setResidenteId('');
      setParentesco('');
      onListo();
    } catch (e) {
      alert(e.message);
    }
  }

  if (disponibles.length === 0) return null;

  return (
    <div className="vincular">
      <select value={residenteId} onChange={(e) => setResidenteId(e.target.value)}>
        <option value="">Vincular residente…</option>
        {disponibles.map((r) => <option key={r.id} value={r.id}>{r.full_name} · Hab. {r.room}</option>)}
      </select>
      {residenteId && (
        <>
          <input placeholder="Parentesco (hija, hijo…)" value={parentesco} onChange={(e) => setParentesco(e.target.value)} />
          <button className="btn-chip" onClick={vincular}>Vincular</button>
        </>
      )}
    </div>
  );
}

// ─── Crear usuario ───
function FormUsuario({ onCerrar, onGuardado }) {
  const [valores, setValores] = useState({ name: '', email: '', password: '', role: 'nurse', phone: '' });
  const [errores, setErrores] = useState({});
  const [enviando, setEnviando] = useState(false);

  const cambiar = (e) => setValores({ ...valores, [e.target.name]: e.target.value });

  async function guardar(e) {
    e.preventDefault();
    setEnviando(true);
    setErrores({});
    try {
      await api('/users', { method: 'POST', body: { ...valores, phone: valores.phone || null } });
      onGuardado();
    } catch (err) {
      setErrores(err.errors);
    } finally {
      setEnviando(false);
    }
  }

  const campo = (name, label, type = 'text') => (
    <label>
      {label}
      <input name={name} type={type} value={valores[name]} onChange={cambiar} />
      {errores[name] && <small className="error-campo">{errores[name][0]}</small>}
    </label>
  );

  return (
    <Modal titulo="Nuevo usuario" onCerrar={onCerrar}>
      <form onSubmit={guardar} className="form-modal">
        {campo('name', 'Nombre completo *')}
        {campo('email', 'Correo *', 'email')}
        {campo('password', 'Contraseña * (mínimo 8 caracteres)', 'password')}
        <label>
          Rol *
          <select name="role" value={valores.role} onChange={cambiar}>
            <option value="nurse">Enfermería</option>
            <option value="family">Familiar</option>
            <option value="admin">Administración</option>
          </select>
        </label>
        {campo('phone', 'Teléfono')}
        {valores.role === 'family' && (
          <p className="gris pequeno">Después de crearlo, vincúlalo con su residente desde la lista.</p>
        )}
        <div className="modal-botones">
          <button type="button" className="btn-secundario" onClick={onCerrar}>Cancelar</button>
          <button className="btn-primario" disabled={enviando}>{enviando ? 'Guardando…' : 'Crear usuario'}</button>
        </div>
      </form>
    </Modal>
  );
}