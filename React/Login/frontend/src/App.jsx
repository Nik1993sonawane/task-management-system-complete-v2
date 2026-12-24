import { useState } from 'react'
import Login from './components/login'
import AdminDashboard from '../../../Admin/frontend/src/components/dashboard.jsx'
import UserPortal from '../../../User/frontend/src/components/task.jsx'
import '../../../Admin/frontend/src/Style/admin.css'
import '../../../User/frontend/src/Style/user.css'
import './style/portal.css'

export default function App() {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('auth_user') || sessionStorage.getItem('auth_user') || 'null') }
    catch { return null }
  })
  if (!user) return <Login onAuthenticated={setUser} />
  return user.role === 'admin' ? <AdminDashboard /> : <UserPortal />
}
