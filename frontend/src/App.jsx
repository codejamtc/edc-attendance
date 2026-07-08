import { Routes, Route, Navigate } from 'react-router-dom'
import useAuthStore from './store/authStore'

// Kiosk
import KioskPage from './pages/kiosk/KioskPage'

// Public
import PublicRegisterPage from './pages/public/PublicRegisterPage'

// Admin
import LoginPage from './pages/admin/LoginPage'
import AdminLayout from './pages/admin/AdminLayout'
import DashboardPage from './pages/admin/DashboardPage'
import AttendancePage from './pages/admin/AttendancePage'
import ProgramsPage from './pages/admin/ProgramsPage'

function RequireAuth({ children }) {
  const { isLoggedIn } = useAuthStore()
  if (!isLoggedIn) return <Navigate to="/admin/login" replace />
  return children
}

export default function App() {
  return (
    <Routes>
      {/* Kiosk — default */}
      <Route path="/" element={<KioskPage />} />

      {/* Public QR registration */}
      <Route path="/register/:programId" element={<PublicRegisterPage />} />

      {/* Admin auth */}
      <Route path="/admin/login" element={<LoginPage />} />

      {/* Admin protected */}
      <Route path="/admin" element={<RequireAuth><AdminLayout /></RequireAuth>}>
        <Route index element={<Navigate to="/admin/dashboard" replace />} />
        <Route path="dashboard"  element={<DashboardPage />} />
        <Route path="attendance" element={<AttendancePage />} />
        <Route path="programs"   element={<ProgramsPage />} />
      </Route>

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
