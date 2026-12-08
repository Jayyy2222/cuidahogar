import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import ResidenteDetalle from './ResidenteDetalle';

export default function MiFamiliar() {
  const { user } = useAuth();
  const residentes = user.residents ?? [];
  const [seleccionado, setSeleccionado] = useState(residentes[0]?.id);

  if (residentes.length === 0) {
    return (
      <div className="tarjeta vacio">
        Tu cuenta todavía no está vinculada a ningún residente. Comunícate con la administración del hogar.
      </div>
    );
  }

  return (
    <section className="ficha">
      {/* Si tiene más de un familiar en el hogar, puede elegir */}
      {residentes.length > 1 && (
        <div className="pestanas">
          {residentes.map((r) => (
            <button key={r.id} className={seleccionado === r.id ? 'activa' : ''} onClick={() => setSeleccionado(r.id)}>
              {r.first_name} {r.last_name}
            </button>
          ))}
        </div>
      )}

      {/* key hace que el componente se reinicie al cambiar de residente */}
      <ResidenteDetalle key={seleccionado} residentId={seleccionado} />
    </section>
  );
}