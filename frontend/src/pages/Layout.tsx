import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../AuthContext'

export default function Layout() {
  const { doctor, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <div style={{ display: 'flex', minHeight: '100vh', fontFamily: 'system-ui, sans-serif' }}>
      <nav style={{
        width: 220, background: '#1e40af', color: 'white', padding: '24px 16px',
        display: 'flex', flexDirection: 'column', gap: 8
      }}>
        <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 16 }}>MedReminder</div>
        <div style={{ fontSize: 12, opacity: 0.7, marginBottom: 16 }}>Dr. {doctor?.name}</div>
        {[
          { to: '/dashboard', label: 'Dashboard' },
          { to: '/patients', label: 'Patients' },
          { to: '/appointments', label: 'Appointments' },
          { to: '/reminder-rules', label: 'Reminder Rules' },
          { to: '/analytics', label: 'Analytics' },
        ].map(({ to, label }) => (
          <NavLink
            key={to} to={to}
            style={({ isActive }) => ({
              padding: '8px 12px', borderRadius: 6, textDecoration: 'none',
              color: 'white', background: isActive ? 'rgba(255,255,255,0.2)' : 'transparent',
              fontSize: 14,
            })}
          >
            {label}
          </NavLink>
        ))}
        <div style={{ marginTop: 'auto' }}>
          <button onClick={handleLogout} style={{
            background: 'rgba(255,255,255,0.15)', border: 'none', color: 'white',
            padding: '8px 12px', borderRadius: 6, cursor: 'pointer', width: '100%', fontSize: 14
          }}>
            Logout
          </button>
        </div>
      </nav>
      <main style={{ flex: 1, padding: 32, background: '#f8fafc', overflowY: 'auto' }}>
        <Outlet />
      </main>
    </div>
  )
}
