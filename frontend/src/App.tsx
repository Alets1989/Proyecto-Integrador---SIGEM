import { Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import { ProtectedRoute } from './components/ProtectedRoute'
import LoginPage from './pages/LoginPage'
import DashboardPage from './pages/DashboardPage'
import RequestsPage from './pages/RequestsPage'
import RequestDetailPage from './pages/RequestDetailPage'
import EquipmentPage from './pages/EquipmentPage'
import WorkOrdersPage from './pages/WorkOrdersPage'
import UsersPage from './pages/UsersPage'
import CatalogsPage from './pages/CatalogsPage'
import AuditPage from './pages/AuditPage'
import ProfilePage from './pages/ProfilePage'
import NotFoundPage from './pages/NotFoundPage'

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route index element={<DashboardPage />} />
        <Route path="requests" element={<RequestsPage />} />
        <Route path="requests/:id" element={<RequestDetailPage />} />
        <Route path="equipment" element={<EquipmentPage />} />
        <Route path="work-orders" element={<WorkOrdersPage />} />
        <Route
          path="users"
          element={
            <ProtectedRoute roles={['SUPER_ADMIN', 'COORDINATOR']}>
              <UsersPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="catalogs"
          element={
            <ProtectedRoute roles={['SUPER_ADMIN']}>
              <CatalogsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="audit"
          element={
            <ProtectedRoute roles={['SUPER_ADMIN']}>
              <AuditPage />
            </ProtectedRoute>
          }
        />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
