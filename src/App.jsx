import { Navigate, Route, Routes } from 'react-router'
import { useStore } from './store.jsx'
import SignIn from './pages/SignIn.jsx'
import AdminLayout from './components/AdminLayout.jsx'
import Overview from './pages/admin/Overview.jsx'
import People from './pages/admin/People.jsx'
import Opportunities from './pages/admin/Opportunities.jsx'
import Courses from './pages/admin/Courses.jsx'
import Bursaries from './pages/admin/Bursaries.jsx'
import Coaching from './pages/admin/Coaching.jsx'
import Notifications from './pages/admin/Notifications.jsx'
import Reports from './pages/admin/Reports.jsx'

function RequireAdmin({ children }) {
  const { state } = useStore()
  return state.session?.role === 'administrator' ? children : <Navigate to="/signin" replace />
}

export default function App() {
  return (
    <Routes>
      <Route path="/signin" element={<SignIn />} />
      <Route path="/admin" element={<RequireAdmin><AdminLayout /></RequireAdmin>}>
        <Route index element={<Overview />} />
        <Route path="people" element={<People />} />
        <Route path="opportunities" element={<Opportunities />} />
        <Route path="courses" element={<Courses />} />
        <Route path="bursaries" element={<Bursaries />} />
        <Route path="coaching" element={<Coaching />} />
        <Route path="notifications" element={<Notifications />} />
        <Route path="reports" element={<Reports />} />
      </Route>
      <Route path="*" element={<Navigate to="/admin" replace />} />
    </Routes>
  )
}
