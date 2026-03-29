import { useState } from 'react'
import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { useAuth } from '../AuthContext'
import { api } from '../api'
import { useQuery } from '@tanstack/react-query'

// ── SVG Icons ────────────────────────────────────────────────────────────────

function IconDashboard() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="7" height="7" />
      <rect x="14" y="3" width="7" height="7" />
      <rect x="3" y="14" width="7" height="7" />
      <rect x="14" y="14" width="7" height="7" />
    </svg>
  )
}

function IconInbox() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z" />
      <polyline points="22,6 12,13 2,6" />
    </svg>
  )
}

function IconPatients() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  )
}

function IconAppointments() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
      <line x1="16" y1="2" x2="16" y2="6" />
      <line x1="8" y1="2" x2="8" y2="6" />
      <line x1="3" y1="10" x2="21" y2="10" />
    </svg>
  )
}

function IconReminders() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
      <path d="M13.73 21a2 2 0 0 1-3.46 0" />
    </svg>
  )
}

function IconAnalytics() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="20" x2="18" y2="10" />
      <line x1="12" y1="20" x2="12" y2="4" />
      <line x1="6" y1="20" x2="6" y2="14" />
    </svg>
  )
}

function IconSettings() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
  )
}

function IconBell() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
      <path d="M13.73 21a2 2 0 0 1-3.46 0" />
    </svg>
  )
}

function IconSearch() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  )
}

function IconLogout() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" y1="12" x2="9" y2="12" />
    </svg>
  )
}

// ── Nav config ────────────────────────────────────────────────────────────────

const navItems = [
  { to: '/dashboard',      label: 'Dashboard',    Icon: IconDashboard    },
  { to: '/inbox',          label: 'Inbox',         Icon: IconInbox        },
  { to: '/patients',       label: 'Patients',      Icon: IconPatients     },
  { to: '/appointments',   label: 'Appointments',  Icon: IconAppointments },
  { to: '/reminder-rules', label: 'Reminders',     Icon: IconReminders    },
  { to: '/analytics',      label: 'Analytics',     Icon: IconAnalytics    },
  { to: '/settings',       label: 'Settings',      Icon: IconSettings     },
]

// ── Animation variants ────────────────────────────────────────────────────────

const sidebarVariants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.07,
      delayChildren: 0.1,
    },
  },
}

const navItemVariants = {
  hidden: { opacity: 0, x: -20 },
  visible: { opacity: 1, x: 0, transition: { duration: 0.3, ease: 'easeOut' } },
}

const mobileMenuVariants = {
  hidden: { x: '-100%', opacity: 0 },
  visible: { x: 0, opacity: 1, transition: { type: 'spring', stiffness: 300, damping: 30 } },
  exit: { x: '-100%', opacity: 0, transition: { duration: 0.25, ease: 'easeIn' } },
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/)
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase()
  return name.slice(0, 2).toUpperCase()
}

// ── Nav item component ────────────────────────────────────────────────────────

function SideNavItem({ to, label, Icon, onClick }: { to: string; label: string; Icon: () => JSX.Element; onClick?: () => void }) {
  return (
    <motion.div variants={navItemVariants}>
      <NavLink
        to={to}
        onClick={onClick}
        className={({ isActive }) =>
          `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors border-l-2 ${
            isActive
              ? 'bg-white/20 font-medium border-blue-400'
              : 'border-transparent hover:bg-white/10'
          }`
        }
      >
        {({ isActive }) => (
          <motion.span
            className="flex items-center gap-3 w-full"
            whileHover={{ x: 4, scale: 1.03 }}
            transition={{ type: 'spring', stiffness: 400, damping: 20 }}
          >
            <motion.span
              animate={isActive ? { scale: [1, 1.2, 1] } : {}}
              transition={{ duration: 0.4 }}
            >
              <Icon />
            </motion.span>
            {label}
          </motion.span>
        )}
      </NavLink>
    </motion.div>
  )
}

// ── Main Layout ───────────────────────────────────────────────────────────────

export default function Layout() {
  const { doctor, logout } = useAuth()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)

  const { data: unreadData } = useQuery({
    queryKey: ['inbox', 'unread-count'],
    queryFn: () => api.get<{ count: number }>('/inbox/unread-count').then((r) => r.data),
    refetchInterval: 60_000,
  })
  const unreadCount = unreadData?.count ?? 0

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const initials = doctor?.name ? getInitials(doctor.name) : 'DR'

  // ── Sidebar content (shared between desktop & mobile) ──────────────────────

  const sidebarBody = (
    <>
      <motion.div
        className="flex-1 px-3 space-y-1"
        variants={sidebarVariants}
        initial="hidden"
        animate="visible"
      >
        {navItems.map(({ to, label, Icon }) => (
          <SideNavItem key={to} to={to} label={label} Icon={Icon} onClick={() => setMenuOpen(false)} />
        ))}
      </motion.div>

      {/* Doctor profile */}
      <div className="px-4 py-3 border-t border-white/10">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-9 h-9 rounded-full bg-blue-400 flex items-center justify-center text-sm font-bold text-white shrink-0">
            {initials}
          </div>
          <div className="min-w-0">
            <div className="text-sm font-bold text-white truncate">Dr. {doctor?.name}</div>
            <div className="flex items-center gap-1 mt-0.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
              <span className="text-xs text-blue-200">Active Now</span>
            </div>
          </div>
        </div>

        <motion.button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm hover:bg-white/10 transition-colors"
          whileHover={{ x: 4 }}
          transition={{ type: 'spring', stiffness: 400, damping: 20 }}
        >
          <IconLogout />
          Logout
        </motion.button>
      </div>
    </>
  )

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Desktop Sidebar */}
      <nav className="hidden md:flex flex-col w-56 bg-gradient-to-b from-blue-800 to-blue-900 text-white fixed h-full">
        {/* Logo/header */}
        <div className="p-5 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-r from-blue-600/30 via-blue-400/10 to-transparent animate-sidebar-glow pointer-events-none" />
          <motion.h1
            className="text-xl font-bold relative z-10"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
          >
            <motion.span
              animate={{
                textShadow: [
                  '0 0 8px rgba(147,197,253,0)',
                  '0 0 16px rgba(147,197,253,0.6)',
                  '0 0 8px rgba(147,197,253,0)',
                ],
              }}
              transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
            >
              MedReminder
            </motion.span>
          </motion.h1>
          <motion.p
            className="text-xs text-blue-200 mt-1 relative z-10"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3, duration: 0.4 }}
          >
            Medical Dashboard
          </motion.p>
        </div>

        {sidebarBody}
      </nav>

      {/* Mobile Header */}
      <header className="md:hidden fixed top-0 left-0 right-0 bg-blue-800 text-white px-4 py-3 flex items-center justify-between z-50">
        <motion.h1
          className="font-bold"
          animate={{
            textShadow: [
              '0 0 8px rgba(147,197,253,0)',
              '0 0 16px rgba(147,197,253,0.5)',
              '0 0 8px rgba(147,197,253,0)',
            ],
          }}
          transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
        >
          MedReminder
        </motion.h1>
        <motion.button
          onClick={() => setMenuOpen(!menuOpen)}
          className="p-1"
          whileTap={{ scale: 0.85 }}
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={menuOpen ? 'close' : 'open'}
              className="text-xl block"
              initial={{ rotate: -90, opacity: 0 }}
              animate={{ rotate: 0, opacity: 1 }}
              exit={{ rotate: 90, opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              {menuOpen ? '✕' : '☰'}
            </motion.span>
          </AnimatePresence>
        </motion.button>
      </header>

      {/* Mobile backdrop */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            className="md:hidden fixed inset-0 bg-black/50 z-40"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setMenuOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Mobile Menu */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            className="md:hidden fixed top-0 left-0 bottom-0 w-64 bg-gradient-to-b from-blue-800 to-blue-900 text-white z-50 flex flex-col"
            variants={mobileMenuVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
          >
            <div className="p-5 pt-14">
              <p className="text-sm text-blue-200">Dr. {doctor?.name}</p>
            </div>
            <motion.div
              className="flex-1 px-3 space-y-1"
              variants={sidebarVariants}
              initial="hidden"
              animate="visible"
            >
              {navItems.map(({ to, label, Icon }) => (
                <SideNavItem key={to} to={to} label={label} Icon={Icon} onClick={() => setMenuOpen(false)} />
              ))}
            </motion.div>

            {/* Mobile doctor profile */}
            <div className="px-4 py-3 border-t border-white/10">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-9 h-9 rounded-full bg-blue-400 flex items-center justify-center text-sm font-bold text-white shrink-0">
                  {initials}
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-bold text-white truncate">Dr. {doctor?.name}</div>
                  <div className="flex items-center gap-1 mt-0.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
                    <span className="text-xs text-blue-200">Active Now</span>
                  </div>
                </div>
              </div>
              <motion.button
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm hover:bg-white/10 transition-colors"
                whileHover={{ x: 4 }}
              >
                <IconLogout />
                Logout
              </motion.button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <main className="flex-1 md:ml-56 pt-16 md:pt-0 min-w-0 overflow-x-hidden flex flex-col">
        {/* Top header bar */}
        <div className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 md:px-6 py-3 flex items-center justify-between gap-4">
          {/* Search */}
          <div className="flex items-center gap-2 bg-slate-100 rounded-full px-4 py-2 flex-1 max-w-md">
            <span className="text-slate-400 shrink-0">
              <IconSearch />
            </span>
            <input
              type="text"
              placeholder="Search patients, records..."
              className="bg-transparent outline-none text-sm text-slate-700 placeholder:text-slate-400 w-full"
            />
          </div>

          {/* Bell with badge */}
          <button
            onClick={() => navigate('/inbox')}
            className="relative p-2 rounded-full hover:bg-slate-100 transition-colors text-slate-600"
            aria-label="Inbox"
          >
            <IconBell />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 w-2.5 h-2.5 rounded-full bg-red-500 border-2 border-white" />
            )}
          </button>
        </div>

        {/* Page content */}
        <div className="flex-1 p-4 md:p-6">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
