import { useState } from 'react';
import { api } from '../api/client';
import Modal from './Modal';

const VIAS = ['oral', 'sublingual', 'inyectable', 'topica', 'inhalada'];

export default function FormMedicamento({ residentId, onCerrar, onGuardado }) {
  const [valores, setValores] = useState({ name: '', dose: '', route: 'oral', instructions: '' });
  const [horarios, setHorarios] = useState(['08:00']);      // lista dinámica
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  const cambiar = (e) => setValores({ ...valores, [e.target.name]: e.target.value });

  // Operaciones sobre la lista de horarios
  const cambiarHorario = (i, valor) => setHorarios(horarios.map((h, j) => (j === i ? valor : h)));
  const agregarHorario = () => setHorarios([...horarios, '']);
  const quitarHorario = (i) => setHorarios(horarios.filter((_, j) => j !== i));

  async function guardar(e) {
    e.preventDefault();
    setEnviando(true);
    setError('');
    try {
      await api(`/residents/${residentId}/medications`, {
        method: 'POST',
        body: {
          ...valores,
          instructions: valores.instructions || null,
          schedule_times: horarios.filter(Boolean),          // quita los vacíos
        },
      });
      onGuardado();
    } catch (err) {
      // Muestra el primer error que mande Laravel (incluye los de cada horario)
      const primero = Object.values(err.errors ?? {})[0]?.[0];
      setError(primero ?? err.message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Modal titulo="Agregar medicamento" onCerrar={onCerrar}>
      <form onSubmit={guardar} className="form-modal">
        <div className="form-grilla dos">
          <label>Medicamento *<input name="name" value={valores.name} onChange={cambiar} placeholder="Losartán" /></label>
          <label>Dosis *<input name="dose" value={valores.dose} onChange={cambiar} placeholder="50 mg" /></label>
          <label>
            Vía
            <select name="route" value={valores.route} onChange={cambiar}>
              {VIAS.map((v) => <option key={v} value={v}>{v}</option>)}
            </select>
          </label>
        </div>

        <fieldset className="horarios">
          <legend>Horarios *</legend>
          {horarios.map((h, i) => (
            <div key={i} className="horario-fila">
              <input type="time" value={h} onChange={(e) => cambiarHorario(i, e.target.value)} />
              {horarios.length > 1 && (
                <button type="button" className="btn-link" onClick={() => quitarHorario(i)}>Quitar</button>
              )}
            </div>
          ))}
          {horarios.length < 6 && (
            <button type="button" className="btn-chip" onClick={agregarHorario}>+ Agregar horario</button>
          )}
        </fieldset>

        <label>
          Indicaciones
          <input name="instructions" value={valores.instructions} onChange={cambiar} placeholder="Después del desayuno" />
        </label>

        {error && <p className="error">{error}</p>}

        <div className="modal-botones">
          <button type="button" className="btn-secundario" onClick={onCerrar}>Cancelar</button>
          <button className="btn-primario" disabled={enviando}>{enviando ? 'Guardando…' : 'Agregar'}</button>
        </div>
      </form>
    </Modal>
  );
}