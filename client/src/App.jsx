import { Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import AuthPage from './pages/AuthPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import IncidentDetailPage from './pages/IncidentDetailPage.jsx';
import IncidentFormPage from './pages/IncidentFormPage.jsx';
import RunbooksPage from './pages/RunbooksPage.jsx';

export default function App() {
  return (
    <Routes>
      <Route path="/auth" element={<AuthPage />} />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route index element={<DashboardPage />} />
        <Route path="incidents/new" element={<IncidentFormPage />} />
        <Route path="incidents/:id" element={<IncidentDetailPage />} />
        <Route path="incidents/:id/edit" element={<IncidentFormPage />} />
        <Route path="runbooks" element={<RunbooksPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
