import { useState } from 'react';
import { api } from '../api/client';
import Modal from './Modal';

const CAMPOS = [
  { name: 'first_name', label: 'Nombres *' },
  { name: 'last_name', label: 'Apellidos *' },
  { name: 'birth_date', label: 'Fecha de nacimiento *', type: 'date' },
  { name: 'room', label: 'Habitación' },
  { name: 'blood_type', label: 'Tipo de sangre', opciones: ['', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] },
  { name: 'allergies', label: 'Alergias', largo: true },
  { name: 'medical_notes', label: 'Notas médicas', largo: true },
  { name: 'emergency_contact_name', label: 'Contacto de emergencia' },
  { name: 'emergency_contact_phone', label: 'Teléfono de emergencia' },
];

// Sin "residente" → crear (POST). Con "residente" → editar (PUT).
export default function FormResidente({ residente, onCerrar, onGuardado }) {
  const editando = Boolean(residente);

  const [valores, setValores] = useState({
    first_name: residente?.first_name ?? '',
    last_name: residente?.last_name ?? '',
    birth_date: residente?.birth_date ?? '',
    room: residente?.room ?? '',
    blood_type: residente?.blood_type ?? '',
    allergies: residente?.allergies ?? '',
    medical_notes: residente?.medical_notes ?? '',
    emergency_contact_name: residente?.emergency_contact?.name ?? '',
    emergency_contact_phone: residente?.emergency_contact?.phone ?? '',
  });
  const [errores, setErrores] = useState({});
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  const cambiar = (e) => setValores({ ...valores, [e.target.name]: e.target.value });

  async function guardar(e) {
    e.preventDefault();
    setEnviando(true);
    setErrores({});
    setError('');

    // Los campos vacíos se envían como null (así Laravel los acepta como "nullable")
    const body = Object.fromEntries(Object.entries(valores).map(([k, v]) => [k, v === '' ? null : v]));

    try {
      const r = editando
        ? await api(`/residents/${residente.id}`, { method: 'PUT', body })
        : await api('/residents', { method: 'POST', body });
      onGuardado(r.data);
    } catch (err) {
      setErrores(err.errors);
      setError(err.message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Modal titulo={editando ? 'Editar residente' : 'Nuevo residente'} onCerrar={onCerrar}>
      <form onSubmit={guardar} className="form-modal">
        <div className="form-grilla dos">
          {CAMPOS.map((c) => (
            <label key={c.name} className={c.largo ? 'ancho-completo' : ''}>
              {c.label}
              {c.opciones ? (
                <select name={c.name} value={valores[c.name]} onChange={cambiar}>
                  {c.opciones.map((o) => <option key={o} value={o}>{o || '—'}</option>)}
                </select>
              ) : c.largo ? (
                <textarea name={c.name} rows="2" value={valores[c.name]} onChange={cambiar} />
              ) : (
                <input name={c.name} type={c.type ?? 'text'} value={valores[c.name]} onChange={cambiar} />
              )}
              {errores[c.name] && <small className="error-campo">{errores[c.name][0]}</small>}
            </label>
          ))}
        </div>

        {error && <p className="error">{error}</p>}

        <div className="modal-botones">
          <button type="button" className="btn-secundario" onClick={onCerrar}>Cancelar</button>
          <button className="btn-primario" disabled={enviando}>{enviando ? 'Guardando…' : 'Guardar'}</button>
        </div>
      </form>
    </Modal>
  );
}