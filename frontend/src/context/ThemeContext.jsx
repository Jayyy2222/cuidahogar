import { createContext, useContext, useEffect, useState } from 'react';

// Horario nocturno: desde las 19:00 hasta las 06:59
const HORA_NOCHE = 19;
const HORA_DIA = 7;
const esDeNoche = (fecha) => fecha.getHours() >= HORA_NOCHE || fecha.getHours() < HORA_DIA;

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  // 'auto' (según la hora), 'light' o 'dark'. Se recuerda en el navegador.
  const [modo, setModo] = useState(() => localStorage.getItem('tema') ?? 'auto');
  const [noche, setNoche] = useState(() => esDeNoche(new Date()));

  // Revisar la hora cada minuto (suficiente para cambiar de tema)
  useEffect(() => {
    const t = setInterval(() => setNoche(esDeNoche(new Date())), 60_000);
    return () => clearInterval(t);
  }, []);

  const oscuro = modo === 'dark' || (modo === 'auto' && noche);

  // Aplicar el tema a toda la página
  useEffect(() => {
    document.documentElement.dataset.theme = oscuro ? 'dark' : 'light';
  }, [oscuro]);

  function cambiarModo(nuevo) {
    setModo(nuevo);
    localStorage.setItem('tema', nuevo);
  }

  return (
    <ThemeContext.Provider value={{ modo, cambiarModo, oscuro }}>
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeContext);