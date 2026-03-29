import { useState } from 'react'
import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../AuthContext'

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: '📊' },
  { to: '/inbox', label: 'Inbox', icon: '📥' },
  { to: '/patients', label: 'Patients', icon: '👥' },
  { to: '/appointments', label: 'Appointments', icon: '📅' },
  { to: '/reminder-rules', label: 'Reminders', icon: '🔔' },
  { to: '/analytics', label: 'Analytics', icon: '📈' },
  { to: '/settings', label: 'Settings', icon: '⚙️' },
]

export default function Layout() {
  const { doctor, logout } = useAuth()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Desktop Sidebar */}
      <nav className="hidden md:flex flex-col w-56 bg-gradient-to-b from-blue-800 to-blue-900 text-white fixed h-full">
        <div className="p-5">
          <h1 className="text-xl font-bold">MedReminder</h1>
          <p className="text-xs text-blue-200 mt-1">Dr. {doctor?.name}</p>
        </div>
        <div className="flex-1 px-3 space-y-1">
          {navItems.map(({ to, label, icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all ${
                  isActive ? 'bg-white/20 font-medium' : 'hover:bg-white/10'
                }`
              }
            >
              <span>{icon}</span>
              {label}
            </NavLink>
          ))}
        </div>
        <div className="p-3">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm hover:bg-white/10 transition-all"
          >
            <span>🚪</span>
            Logout
          </button>
        </div>
      </nav>

      {/* Mobile Header */}
      <header className="md:hidden fixed top-0 left-0 right-0 bg-blue-800 text-white px-4 py-3 flex items-center justify-between z-50">
        <h1 className="font-bold">MedReminder</h1>
        <button onClick={() => setMenuOpen(!menuOpen)} className="p-1">
          <span className="text-xl">{menuOpen ? '✕' : '☰'}</span>
        </button>
      </header>

      {/* Mobile Menu */}
      {menuOpen && (
        <div className="md:hidden fixed inset-0 bg-black/50 z-40" onClick={() => setMenuOpen(false)} />
      )}
      <div className={`md:hidden fixed top-0 left-0 bottom-0 w-64 bg-blue-800 text-white z-50 transform transition-transform duration-300 ${menuOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="p-5 pt-14">
          <p className="text-sm text-blue-200">Dr. {doctor?.name}</p>
        </div>
        <div className="px-3 space-y-1">
          {navItems.map(({ to, label, icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => setMenuOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all ${
                  isActive ? 'bg-white/20 font-medium' : 'hover:bg-white/10'
                }`
              }
            >
              <span>{icon}</span>
              {label}
            </NavLink>
          ))}
        </div>
        <div className="absolute bottom-0 left-0 right-0 p-3">
          <button onClick={handleLogout} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm hover:bg-white/10">
            <span>🚪</span> Logout
          </button>
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1 md:ml-56 p-4 md:p-6 pt-16 md:pt-6">
        <Outlet />
      </main>
    </div>
  )
}
