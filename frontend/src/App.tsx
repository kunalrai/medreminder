import React from 'react'
import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { useAuth } from './AuthContext'
import Layout from './pages/Layout'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import DashboardPage from './pages/DashboardPage'
import PatientsPage from './pages/PatientsPage'
import AppointmentsPage from './pages/AppointmentsPage'
import AppointmentDetailPage from './pages/AppointmentDetailPage'
import ReminderRulesPage from './pages/ReminderRulesPage'
import AnalyticsPage from './pages/AnalyticsPage'
import SettingsPage from './pages/SettingsPage'
import InboxPage from './pages/InboxPage'

const pageVariants = {
  initial: { opacity: 0, y: 12 },
  enter: { opacity: 1, y: 0, transition: { duration: 0.3, ease: [0.22, 1, 0.36, 1] } },
  exit: { opacity: 0, y: -8, transition: { duration: 0.2, ease: 'easeIn' } },
}

function PageWrapper({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      className="page-transition"
      variants={pageVariants}
      initial="initial"
      animate="enter"
      exit="exit"
    >
      {children}
    </motion.div>
  )
}

function RequireAuth({ children }: { children: React.ReactElement }) {
  const { doctor, loading } = useAuth()
  if (loading) return <div style={{ padding: 40 }}>Loading...</div>
  if (!doctor) return <Navigate to="/login" replace />
  return children
}

function AnimatedRoutes() {
  const location = useLocation()

  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route
          path="/login"
          element={
            <PageWrapper>
              <LoginPage />
            </PageWrapper>
          }
        />
        <Route
          path="/register"
          element={
            <PageWrapper>
              <RegisterPage />
            </PageWrapper>
          }
        />
        <Route
          path="/"
          element={
            <RequireAuth>
              <Layout />
            </RequireAuth>
          }
        >
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route
            path="dashboard"
            element={
              <PageWrapper>
                <DashboardPage />
              </PageWrapper>
            }
          />
          <Route
            path="patients"
            element={
              <PageWrapper>
                <PatientsPage />
              </PageWrapper>
            }
          />
          <Route
            path="appointments"
            element={
              <PageWrapper>
                <AppointmentsPage />
              </PageWrapper>
            }
          />
          <Route
            path="appointments/:id"
            element={
              <PageWrapper>
                <AppointmentDetailPage />
              </PageWrapper>
            }
          />
          <Route
            path="reminder-rules"
            element={
              <PageWrapper>
                <ReminderRulesPage />
              </PageWrapper>
            }
          />
          <Route
            path="analytics"
            element={
              <PageWrapper>
                <AnalyticsPage />
              </PageWrapper>
            }
          />
          <Route
            path="settings"
            element={
              <PageWrapper>
                <SettingsPage />
              </PageWrapper>
            }
          />
          <Route
            path="inbox"
            element={
              <PageWrapper>
                <InboxPage />
              </PageWrapper>
            }
          />
        </Route>
      </Routes>
    </AnimatePresence>
  )
}

export default function App() {
  return <AnimatedRoutes />
}
