import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { LanguageProvider } from './context/LanguageContext';
import ProtectedRoute from './components/ProtectedRoute';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import BuilderPage from './pages/BuilderPage';
import SchoolWorkspacePage from './pages/SchoolWorkspacePage';
import SchoolPortalPage from './pages/SchoolPortalPage';
import ParentLoginPage from './pages/ParentLoginPage';
import ParentPortalPage from './pages/ParentPortalPage';

export default function App() {
  return (
    <AuthProvider>
      <LanguageProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <DashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/builder/new"
              element={
                <ProtectedRoute>
                  <BuilderPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/builder/edit/:id"
              element={
                <ProtectedRoute>
                  <BuilderPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/school/:projectId"
              element={
                <ProtectedRoute>
                  <SchoolWorkspacePage />
                </ProtectedRoute>
              }
            />

            {/* Portal Sekolah (Admin & Guru) */}
            <Route path="/s/:slug" element={<SchoolPortalPage />} />

            {/* Portal Orang Tua (Wajib Login Khusus Orang Tua) */}
            <Route path="/p/:slug/login" element={<ParentLoginPage />} />
            <Route path="/p/:slug" element={<ParentPortalPage />} />
            <Route
              path="/school/:projectId/parent-portal"
              element={<ParentPortalPage />}
            />

            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </BrowserRouter>
      </LanguageProvider>
    </AuthProvider>
  );
}
