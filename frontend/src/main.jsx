import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { WalletProvider } from './hooks/useWallet';
import './index.css';

import Auth from './pages/Auth';
import Onboarding from './pages/Onboarding';
import StudentDashboard from './pages/StudentDashboard';
import TutorDashboard from './pages/TutorDashboard';
import SessionRoom from './pages/SessionRoom';
import AdminDashboard from './pages/AdminDashboard';

// Protected Route Component
const ProtectedRoute = ({ children, role }) => {
  const { user, userInfo, loading } = useAuth();

  if (loading) return (
    <div style={{ height: '100vh', display: 'flex', justifyContent: 'center', alignItems: 'center', color: 'white' }}>
      Loading Profile...
    </div>
  );

  // Only redirect to onboarding if we AREN'T already going there 
  // and we are trying to access a route that REQUIRES a role (or a specific role)
  const userRole = userInfo?.role?.toLowerCase();

  if (role && !userRole && !loading) {
    return <Navigate to="/onboarding" replace />;
  }

  if (role && userRole !== role.toLowerCase()) {
    console.warn(`Access denied: Required role ${role}, but user has role ${userRole}`);
    return <Navigate to="/" replace />;
  }

  return children;
};

// Home Redirect Component
const Home = () => {
  const { user, userInfo, loading } = useAuth();

  if (loading) return (
    <div style={{ height: '100vh', display: 'flex', justifyContent: 'center', alignItems: 'center', color: 'white' }}>
      Organizing your workspace...
    </div>
  );

  if (!user) return <Navigate to="/auth" replace />;

  const userRole = userInfo?.role?.toLowerCase();

  if (userRole === 'student') return <Navigate to="/student" replace />;
  if (userRole === 'tutor') return <Navigate to="/tutor" replace />;
  if (userRole === 'admin') return <Navigate to="/admin" replace />;

  // If authenticated but no role found, go to onboarding
  if (user && !userRole) {
    return <Navigate to="/onboarding" replace />;
  }

  return <Navigate to="/auth" replace />;
};


import ErrorBoundary from './components/ErrorBoundary';

console.log("Main.jsx resolving...");

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <AuthProvider>
        <WalletProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/auth" element={<Auth />} />
              <Route path="/login" element={<Navigate to="/auth" replace />} />
              <Route path="/signup" element={<Navigate to="/auth" replace />} />
              <Route path="/onboarding" element={
                <ProtectedRoute>
                  <Onboarding />
                </ProtectedRoute>
              } />
              <Route
                path="/student/*"
                element={
                  <ProtectedRoute role="student">
                    <StudentDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/tutor/*"
                element={
                  <ProtectedRoute role="tutor">
                    <TutorDashboard />
                  </ProtectedRoute>
                }
              />
              <Route path="/session/:sessionId" element={
                <ProtectedRoute>
                  <SessionRoom />
                </ProtectedRoute>
              } />
              <Route
                path="/admin/*"
                element={
                  <ProtectedRoute role="admin">
                    <AdminDashboard />
                  </ProtectedRoute>
                }
              />
            </Routes>
          </BrowserRouter>
        </WalletProvider>
      </AuthProvider>
    </ErrorBoundary>
  </React.StrictMode>
);
