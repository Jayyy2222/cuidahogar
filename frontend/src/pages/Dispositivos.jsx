import { useCallback, useEffect, useState } from 'react';
import { Copy, KeyRound, Plus, Trash2, TriangleAlert } from 'lucide-react';
import { api } from '../api/client';
import Modal from '../components/Modal';

function haceCuanto(iso) {
  if (!iso) return 'nunca';
  const min = Math.round((Date.now() - new Date(iso)) / 60000);
  if (min < 1) return 'hace segundos';
  if (min < 60) return `hace ${min} min`;
  const h = Math.round(min / 60);
  return h < 24 ? `hace ${h} h` : `hace ${Math.round(h / 24)} días`;
}

export default function Dispositivos() {
  const [dispositivos, setDispositivos] = useState(null);
  const [residentes, setResidentes] = useState([]);
  const [error, setError] = useState('');
  const [creando, setCreando] = useState(false);
  const [tokenVisible, setTokenVisible] = useState(null);   // { nombre, token }

  const cargar = useCallback(async () => {
    try {
      const [d, r] = await Promise.all([api('/devices'), api('/residents?status=active')]);
      setDispositivos(d);
      setResidentes(r.data);
      setError('');
    } catch (e) {
      setError(e.message);
    }
  }, []);

  // Refrescar el estado "en línea" cada 30 s
  useEffect(() => {
    cargar();
    const t = setInterval(cargar, 30_000);
    return () => clearInterval(t);
  }, [cargar]);

  async function actualizar(d, cambios) {
    try {
      await api(`/devices/${d.id}`, { method: 'PUT', body: cambios });
      cargar();
    } catch (e) {
      alert(e.errors?.resident_id?.[0] ?? e.message);
    }
  }

  async function nuevoToken(d) {
    if (!confirm(`¿Generar un token nuevo para ${d.name}? El actual dejará de funcionar y habrá que actualizar la ESP32.`)) return;
    const r = await api(`/devices/${d.id}/token`, { method: 'POST' });
    setTokenVisible({ nombre: d.name, token: r.token });
  }

  async function eliminar(d) {
    if (!confirm(`¿Eliminar ${d.name}?`)) return;
    await api(`/devices/${d.id}`, { method: 'DELETE' });
    cargar();
  }

  // Residentes libres + el que ya tiene este dispositivo
  const opcionesPara = (d) =>
    residentes.filter((r) => r.id === d?.resident_id || !dispositivos?.some((x) => x.resident_id === r.id));

  return (
    <section>
      <header className="encabezado">
        <div>
          <h1 className="titulo-pagina">CuidaBots</h1>
          <p className="subtitulo">Asistentes instalados en las habitaciones</p>
        </div>
        <button className="btn-primario" onClick={() => setCreando(true)}><Plus size={18} /> Nuevo CuidaBot</button>
      </header>

      {error && <div className="tarjeta error"><TriangleAlert size={18} /> {error}</div>}

      <div className="lista-usuarios">
        {dispositivos?.map((d) => (
          <article key={d.id} className="tarjeta dispositivo-card">
            <div className="dispositivo-cabecera">
              <span className={`punto ${d.active && d.online ? 'en-linea' : ''}`} />
              <div>
                <strong>{d.name}</strong>
                <div className="gris pequeno">
                  {!d.active ? 'Desactivado' : d.online ? 'En línea' : `Sin conexión · visto ${haceCuanto(d.last_seen_at)}`}
                  {d.firmware && ` · v${d.firmware}`}
                </div>
              </div>
            </div>

            <div className="dispositivo-controles">
              <label className="en-linea-label">
                Residente
                <select value={d.resident_id ?? ''}
                        onChange={(e) => actualizar(d, { resident_id: e.target.value ? Number(e.target.value) : null })}>
                  <option value="">Sin asignar</option>
                  {opcionesPara(d).map((r) => (
                    <option key={r.id} value={r.id}>{r.full_name} · Hab. {r.room}</option>
                  ))}
                </select>
              </label>

              <label className="interruptor">
                <input type="checkbox" checked={d.active} onChange={(e) => actualizar(d, { active: e.target.checked })} />
                Activo
              </label>

              <button className="btn-secundario" onClick={() => nuevoToken(d)}><KeyRound size={16} /> Nuevo token</button>
              <button className="btn-icono" title="Eliminar" onClick={() => eliminar(d)}><Trash2 size={18} /></button>
            </div>
          </article>
        ))}

        {dispositivos?.length === 0 && (
          <div className="tarjeta vacio"><p>Todavía no hay CuidaBots registrados.</p></div>
        )}
      </div>

      {creando && (
        <FormDispositivo
          residentes={opcionesPara(null)}
          onCerrar={() => setCreando(false)}
          onCreado={(r) => { setCreando(false); setTokenVisible({ nombre: r.device.name, token: r.token }); cargar(); }}
        />
      )}

      {tokenVisible && <TokenUnaVez {...tokenVisible} onCerrar={() => setTokenVisible(null)} />}
    </section>
  );
}

function FormDispositivo({ residentes, onCerrar, onCreado }) {
  const [nombre, setNombre] = useState('');
  const [residenteId, setResidenteId] = useState('');
  const [errores, setErrores] = useState({});

  async function guardar(e) {
    e.preventDefault();
    try {
      const r = await api('/devices', {
        method: 'POST',
        body: { name: nombre, resident_id: residenteId ? Number(residenteId) : null },
      });
      onCreado(r);
    } catch (err) {
      setErrores(err.errors);
    }
  }

  return (
    <Modal titulo="Nuevo CuidaBot" onCerrar={onCerrar}>
      <form className="form-modal" onSubmit={guardar}>
        <label>
          Nombre *
          <input value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="CuidaBot Hab. 101" />
          {errores.name && <small className="error-campo">{errores.name[0]}</small>}
        </label>
        <label>
          Residente
          <select value={residenteId} onChange={(e) => setResidenteId(e.target.value)}>
            <option value="">Asignar después</option>
            {residentes.map((r) => <option key={r.id} value={r.id}>{r.full_name} · Hab. {r.room}</option>)}
          </select>
          {errores.resident_id && <small className="error-campo">{errores.resident_id[0]}</small>}
        </label>
        <div className="modal-botones">
          <button type="button" className="btn-secundario" onClick={onCerrar}>Cancelar</button>
          <button className="btn-primario">Crear</button>
        </div>
      </form>
    </Modal>
  );
}

// Muestra el token una sola vez
function TokenUnaVez({ nombre, token, onCerrar }) {
  const [copiado, setCopiado] = useState(false);

  async function copiar() {
    await navigator.clipboard.writeText(token);
    setCopiado(true);
  }

  return (
    <Modal titulo={`Token de ${nombre}`} onCerrar={onCerrar}>
      <p className="error"><TriangleAlert size={18} /> Cópialo ahora. Por seguridad no se volverá a mostrar.</p>
      <div className="token-caja">
        <code>{token}</code>
        <button className="btn-secundario" onClick={copiar}><Copy size={16} /> {copiado ? 'Copiado' : 'Copiar'}</button>
      </div>
      <p className="pequeno">Pégalo en el programa de la ESP32 en <code>DEVICE_TOKEN</code>.</p>
      <div className="modal-botones">
        <button className="btn-primario" onClick={onCerrar}>Listo, ya lo guardé</button>
      </div>
    </Modal>
  );
}