import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useParams,
} from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { LanguageProvider } from './context/LanguageContext';
import ProtectedRoute from './components/ProtectedRoute';
import GlobalModalScrollLock from './components/GlobalModalScrollLock';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import BuilderPage from './pages/BuilderPage';
import SchoolWorkspacePage from './pages/SchoolWorkspacePage';
import SchoolPortalPage from './pages/SchoolPortalPage';
import ParentPortalPage from './pages/ParentPortalPage';

function RedirectLegacyParentRoute() {
  const { slug } = useParams();
  return <Navigate to={`/s/${slug}`} replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <LanguageProvider>
        <GlobalModalScrollLock />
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

            {/* Satu Pintu Masuk Resmi Portal Sekolah (Admin, Guru, & Orang Tua) */}
            <Route path="/s/:slug" element={<SchoolPortalPage />} />

            {/* Rute Parent Portal (/p/:slug?student=... untuk akses rapor read-only atau login) */}
            <Route path="/p/:slug" element={<ParentPortalPage />} />
            <Route
              path="/p/:slug/login"
              element={<RedirectLegacyParentRoute />}
            />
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
