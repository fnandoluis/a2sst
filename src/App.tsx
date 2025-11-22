import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Layout } from './components/layout/Layout';
import { Dashboard } from './pages/Dashboard';
import { Empresas } from './pages/Empresas';
import { Contratos } from './pages/Contratos';
import { Faturas } from './pages/Faturas';
import { Alertas } from './pages/Alertas';
import { Login } from './pages/Login';
import { Settings } from './pages/Settings';
import { Profile } from './pages/Profile';
import { AuthProvider, useAuth } from './contexts/AuthContext';

// Componente para proteger rotas
function ProtectedRoute({ children, adminOnly = false }: { children: JSX.Element, adminOnly?: boolean }) {
  const { session, loading, isAdmin } = useAuth();

  if (loading) return null; // Layout já tem loader

  if (!session) {
    return <Navigate to="/login" replace />;
  }

  if (adminOnly && !isAdmin) {
    return <Navigate to="/empresas" replace />; // Redireciona usuários comuns para a primeira tela permitida
  }

  return children;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      
      <Route path="/" element={
        <ProtectedRoute adminOnly={true}>
          <Layout><Dashboard /></Layout>
        </ProtectedRoute>
      } />
      
      <Route path="/empresas" element={
        <ProtectedRoute>
          <Layout><Empresas /></Layout>
        </ProtectedRoute>
      } />
      
      <Route path="/contratos" element={
        <ProtectedRoute>
          <Layout><Contratos /></Layout>
        </ProtectedRoute>
      } />
      
      <Route path="/faturas" element={
        <ProtectedRoute>
          <Layout><Faturas /></Layout>
        </ProtectedRoute>
      } />
      
      <Route path="/alertas" element={
        <ProtectedRoute>
          <Layout><Alertas /></Layout>
        </ProtectedRoute>
      } />

      <Route path="/perfil" element={
        <ProtectedRoute>
          <Layout><Profile /></Layout>
        </ProtectedRoute>
      } />
      
      <Route path="/configuracoes" element={
        <ProtectedRoute adminOnly={true}>
          <Layout><Settings /></Layout>
        </ProtectedRoute>
      } />

      {/* Catch all - redireciona baseado no role */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function App() {
  return (
    <AuthProvider>
      <Router>
        <AppRoutes />
      </Router>
    </AuthProvider>
  );
}

export default App;
