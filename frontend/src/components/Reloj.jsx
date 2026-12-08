import { useEffect, useState } from 'react';

// Tiene su propio estado: solo ESTE componente se redibuja cada segundo
export default function Reloj() {
  const [ahora, setAhora] = useState(() => new Date());

  useEffect(() => {
    const t = setInterval(() => setAhora(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const hora = ahora.toLocaleTimeString('es-BO', { hour: '2-digit', minute: '2-digit' });
  const segundos = String(ahora.getSeconds()).padStart(2, '0');
  const fecha = ahora.toLocaleDateString('es-BO', { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <div className="reloj">
      <time className="reloj-hora" dateTime={ahora.toISOString()}>
        {hora}<span className="reloj-seg">{segundos}</span>
      </time>
      <span className="reloj-fecha">{fecha}</span>
    </div>
  );
}