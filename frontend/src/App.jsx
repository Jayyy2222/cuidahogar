import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';
import Login from './pages/Login';
import Turno from './pages/Turno';
import Residentes from './pages/Residentes';
import ResidenteDetalle from './pages/ResidenteDetalle';
import Alertas from './pages/Alertas';
import MiFamiliar from './pages/MiFamiliar';
import Usuarios from './pages/Usuarios';
import { ThemeProvider } from './context/ThemeContext';
import Dispositivos from './pages/Dispositivos';
// "/" lleva a cada rol a su página principal
function RedireccionInicio() {
  const { user } = useAuth();
  return <Navigate to={user.role === 'family' ? '/mi-familiar' : '/turno'} replace />;
}

export default function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <AuthProvider>
          <Routes>
          <Route path="/login" element={<Login />} />

          {/* Con sesión: todo dentro del Layout (menú lateral) */}
          <Route element={<ProtectedRoute />}>
            <Route element={<Layout />}>
              <Route path="/" element={<RedireccionInicio />} />
                            <Route path="/alertas" element={<Alertas />} />

              {/* Solo personal */}
              <Route element={<ProtectedRoute roles={['admin', 'nurse']} />}>
                <Route path="/turno" element={<Turno />} />
                <Route path="/residentes" element={<Residentes />} />
                <Route path="/residentes/:id" element={<ResidenteDetalle />} />
              </Route>

              {/* Solo admin */}
              <Route element={<ProtectedRoute roles={['admin']} />}>
                                <Route path="/usuarios" element={<Usuarios />} />
                                                <Route path="/dispositivos" element={<Dispositivos />} />
              </Route>

              {/* Solo familia */}
              <Route element={<ProtectedRoute roles={['family']} />}>
                                <Route path="/mi-familiar" element={<MiFamiliar />} />
              </Route>
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        </AuthProvider>
      </BrowserRouter>
    </ThemeProvider>
  );
}