import { Moon, Sun, SunMoon } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

const OPCIONES = [
  { id: 'auto', texto: 'Automático según la hora', Icono: SunMoon },
  { id: 'light', texto: 'Claro', Icono: Sun },
  { id: 'dark', texto: 'Oscuro', Icono: Moon },
];

export default function SelectorTema() {
  const { modo, cambiarModo } = useTheme();

  return (
    <div className="selector-tema" role="radiogroup" aria-label="Tema de la pantalla">
      {OPCIONES.map(({ id, texto, Icono }) => (
        <button key={id} type="button" role="radio" aria-checked={modo === id} title={texto}
                className={modo === id ? 'activo' : ''} onClick={() => cambiarModo(id)}>
          <Icono size={16} />
        </button>
      ))}
    </div>
  );
}