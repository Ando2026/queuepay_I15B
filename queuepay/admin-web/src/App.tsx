import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Services from './pages/Services';
import Queues from './pages/Queues';
import Tickets from './pages/Tickets';
import Agents from './pages/Agents';
import AgentDashboard from './pages/AgentDashboard';
import Layout from './components/Layout';

// ==========================================
// ROUTE PROTÉGÉE AVEC CONTRÔLE DE RÔLE
// ==========================================
// - Sans `allowedRoles` : accessible à tout utilisateur connecté (rare).
// - Avec `allowedRoles` : seuls les rôles listés passent, les autres sont
//   redirigés vers l'espace qui leur correspond (pas vers /login, ils sont
//   déjà connectés, juste pas au bon endroit).
const ProtectedRoute: React.FC<{ children: React.ReactNode; allowedRoles?: string[] }> = ({
  children,
  allowedRoles,
}) => {
  const { user, isAuthenticated, loading } = useAuth();

  if (loading) {
    return <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>Chargement...</div>;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && user && !allowedRoles.includes(user.role)) {
    // Un agent qui tente d'accéder à une page admin est renvoyé vers son espace,
    // pas vers /login (il est bien authentifié, juste pas autorisé ici).
    const fallback = user.role === 'AGENT' ? '/agent' : '/dashboard';
    return <Navigate to={fallback} replace />;
  }

  return <Layout>{children}</Layout>;
};

const ADMIN_ROLES = ['ADMIN', 'SUPER_ADMIN'];
const AGENT_ROLES = ['AGENT', 'ADMIN', 'SUPER_ADMIN']; // l'admin peut aussi consulter l'espace agent pour vérifier/déboguer

const AppRoutes: React.FC = () => {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      <Route
        path="/dashboard"
        element={
          <ProtectedRoute allowedRoles={ADMIN_ROLES}>
            <Dashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/services"
        element={
          <ProtectedRoute allowedRoles={ADMIN_ROLES}>
            <Services />
          </ProtectedRoute>
        }
      />
      <Route
        path="/queues"
        element={
          <ProtectedRoute allowedRoles={ADMIN_ROLES}>
            <Queues />
          </ProtectedRoute>
        }
      />
      <Route
        path="/tickets"
        element={
          <ProtectedRoute allowedRoles={ADMIN_ROLES}>
            <Tickets />
          </ProtectedRoute>
        }
      />
      <Route
        path="/agents"
        element={
          <ProtectedRoute allowedRoles={ADMIN_ROLES}>
            <Agents />
          </ProtectedRoute>
        }
      />

      <Route
        path="/agent"
        element={
          <ProtectedRoute allowedRoles={AGENT_ROLES}>
            <AgentDashboard />
          </ProtectedRoute>
        }
      />

      <Route path="/" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
};

const App: React.FC = () => {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
};

export default App;