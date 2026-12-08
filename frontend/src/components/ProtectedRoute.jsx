import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// Uso: <Route element={<ProtectedRoute roles={['admin', 'nurse']} />}> ... </Route>
export default function ProtectedRoute({ roles }) {
  const { user, cargando } = useAuth();

  if (cargando) return <div className="pantalla-carga">Cargando…</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;

  return <Outlet />;   // tiene permiso → muestra la página de adentro
}
