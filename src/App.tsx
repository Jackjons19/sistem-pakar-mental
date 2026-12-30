import { useEffect } from 'react';
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom';
import { AdminAuthProvider } from './components/admin/AdminAuthContext';
import AdminLayout from './components/admin/AdminLayout';
import AppLayout from './components/layout/AppLayout';
import ConsultationPage from './pages/ConsultationPage';
import HomePage from './pages/HomePage';
import AdminCalculationWorkspacePage from './pages/admin/AdminCalculationWorkspacePage';
import AdminConditionsPage from './pages/admin/AdminConditionsPage';
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import AdminKnowledgeBasePage from './pages/admin/AdminKnowledgeBasePage';
import AdminLoginPage from './pages/admin/AdminLoginPage';
import AdminSymptomsPage from './pages/admin/AdminSymptomsPage';

function ScrollReset() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (!hash) window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [pathname, hash]);

  return null;
}

export default function App() {
  return (
    <BrowserRouter>
      <ScrollReset />
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/" element={<HomePage />} />
        </Route>
        <Route path="/konsultasi" element={<ConsultationPage />} />

        {/* Modul Administrator MindCare (terisolasi dari halaman publik) */}
        <Route
          path="/admin/login"
          element={
            <AdminAuthProvider>
              <AdminLoginPage />
            </AdminAuthProvider>
          }
        />
        <Route
          path="/admin"
          element={
            <AdminAuthProvider>
              <AdminLayout />
            </AdminAuthProvider>
          }
        >
          <Route index element={<AdminDashboardPage />} />
          <Route path="kondisi" element={<AdminConditionsPage />} />
          <Route path="gejala" element={<AdminSymptomsPage />} />
          <Route path="basis-pengetahuan" element={<AdminKnowledgeBasePage />} />
          <Route path="simulasi-cf" element={<AdminCalculationWorkspacePage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
