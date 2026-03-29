import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useNavigate, Link } from 'react-router-dom'
import { api } from '../api'
import type { Appointment, Patient } from '../api'
import { format, isToday, isTomorrow, parseISO } from 'date-fns'
import { useAuth } from '../AuthContext'

// ── Helpers ───────────────────────────────────────────────────────────────────

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/)
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase()
  return name.slice(0, 2).toUpperCase()
}

const AVATAR_COLORS = [
  'bg-blue-500', 'bg-violet-500', 'bg-emerald-500',
  'bg-amber-500', 'bg-rose-500', 'bg-cyan-500',
]

function avatarColor(name: string): string {
  let hash = 0
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash)
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length]
}

function appointmentLabel(dt: string) {
  const d = parseISO(dt)
  if (isToday(d)) return `Today ${format(d, 'h:mm a')}`
  if (isTomorrow(d)) return `Tomorrow ${format(d, 'h:mm a')}`
  return format(d, 'MMM d, h:mm a')
}

// ── Icons ─────────────────────────────────────────────────────────────────────

function IconClock() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="inline-block">
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  )
}

function IconCalendarEmpty() {
  return (
    <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-slate-300">
      <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
      <line x1="16" y1="2" x2="16" y2="6" />
      <line x1="8" y1="2" x2="8" y2="6" />
      <line x1="3" y1="10" x2="21" y2="10" />
    </svg>
  )
}

// ── Stat card ─────────────────────────────────────────────────────────────────

interface StatCardProps {
  upperLabel: string
  value: number | string
  subLabel: string
  variant?: 'default' | 'blue-filled'
  accentColor?: string
}

function StatCard({ upperLabel, value, subLabel, variant = 'default', accentColor }: StatCardProps) {
  if (variant === 'blue-filled') {
    return (
      <div className="bg-blue-600 text-white rounded-xl p-5 shadow-sm">
        <div className="text-xs font-semibold uppercase tracking-wider text-blue-200 mb-2">{upperLabel}</div>
        <div className="text-3xl font-bold">{value}</div>
        <div className="text-sm text-blue-200 mt-1">{subLabel}</div>
      </div>
    )
  }
  return (
    <div
      className="bg-white rounded-xl p-5 border-l-4 shadow-sm"
      style={{ borderLeftColor: accentColor ?? '#1e40af' }}
    >
      <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">{upperLabel}</div>
      <div className="text-3xl font-bold" style={{ color: accentColor ?? '#1e40af' }}>{value}</div>
      <div className="text-sm text-slate-500 mt-1">{subLabel}</div>
    </div>
  )
}

// ── Appointment card ──────────────────────────────────────────────────────────

function AppointmentCard({ a }: { a: Appointment }) {
  const navigate = useNavigate()
  const initials = getInitials(a.patient_name)
  const color = avatarColor(a.patient_name)

  return (
    <div className="bg-white rounded-xl p-4 shadow-sm flex flex-wrap sm:flex-nowrap items-center gap-4">
      {/* Avatar */}
      <div className={`w-10 h-10 rounded-full ${color} flex items-center justify-center text-sm font-bold text-white shrink-0`}>
        {initials}
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <div className="font-semibold text-slate-800 truncate">{a.patient_name}</div>
        <div className="flex items-center gap-2 mt-0.5 flex-wrap">
          <span className="text-xs bg-blue-50 text-blue-700 border border-blue-100 rounded-full px-2 py-0.5 font-medium">
            {a.title || 'APPOINTMENT'}
          </span>
          <span className="text-xs text-slate-500 flex items-center gap-1">
            <IconClock /> {a.duration_minutes} min
          </span>
        </div>
      </div>

      {/* Time */}
      <div className="text-sm font-medium text-blue-600 whitespace-nowrap flex items-center gap-1">
        <IconClock />
        {appointmentLabel(a.scheduled_at)}
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          onClick={() => navigate(`/appointments/${a.id}`)}
          className="text-xs border border-slate-300 text-slate-600 rounded-lg px-3 py-1.5 hover:bg-slate-50 transition-colors font-medium"
        >
          Reschedule
        </button>
        <button
          onClick={() => navigate(`/appointments/${a.id}`)}
          className="text-xs bg-blue-600 text-white rounded-lg px-3 py-1.5 hover:bg-blue-700 transition-colors font-medium"
        >
          View
        </button>
      </div>
    </div>
  )
}

// ── Recently Viewed widget ────────────────────────────────────────────────────

function RecentlyViewedWidget({ patients }: { patients: Patient[] | undefined }) {
  const recent = patients?.slice(0, 3) ?? []
  return (
    <div className="bg-white rounded-xl p-5 shadow-sm">
      <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-4">Recently Viewed</div>
      {recent.length === 0 ? (
        <p className="text-sm text-slate-400">No patients yet.</p>
      ) : (
        <div className="space-y-3">
          {recent.map((p) => (
            <div key={p.id} className="flex items-center gap-3">
              <div className={`w-8 h-8 rounded-full ${avatarColor(p.name)} flex items-center justify-center text-xs font-bold text-white shrink-0`}>
                {getInitials(p.name)}
              </div>
              <div className="min-w-0">
                <div className="text-sm font-medium text-slate-800 truncate">{p.name}</div>
                <div className="text-xs text-slate-400">Last visit: recently</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ── Practice Insight widget ───────────────────────────────────────────────────

function PracticeInsightWidget({
  totalPending,
  upcomingCount,
  doctorName,
}: {
  totalPending: number
  upcomingCount: number
  doctorName: string
}) {
  let insight: string
  if (totalPending > 0) {
    insight = `You have ${totalPending} pending reminder${totalPending === 1 ? '' : 's'}. Check Analytics for details.`
  } else if (upcomingCount > 0) {
    insight = `You have ${upcomingCount} appointment${upcomingCount === 1 ? '' : 's'} this week. Stay on top of your schedule!`
  } else {
    insight = `Your practice is running smoothly. Great job, Dr. ${doctorName}!`
  }

  return (
    <div className="bg-slate-800 rounded-xl p-5 shadow-sm">
      <div className="text-xs font-semibold uppercase tracking-wider text-blue-400 mb-3">Practice Insight</div>
      <p className="text-sm text-slate-200 leading-relaxed mb-4">{insight}</p>
      <Link
        to="/analytics"
        className="text-xs text-blue-400 hover:text-blue-300 font-medium transition-colors"
      >
        View Detailed Analytics →
      </Link>
    </div>
  )
}

// ── Main dashboard ────────────────────────────────────────────────────────────

export default function DashboardPage() {
  const { doctor } = useAuth()
  const now = useMemo(() => new Date().toISOString(), [])
  const endOfWeek = useMemo(() => new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString(), [])

  const { data: upcoming } = useQuery({
    queryKey: ['appointments', 'upcoming'],
    queryFn: () =>
      api.get<Appointment[]>(`/appointments?from=${now}&to=${endOfWeek}&status=scheduled`).then((r) => r.data),
  })

  const { data: patients } = useQuery({
    queryKey: ['patients'],
    queryFn: () => api.get<Patient[]>('/patients').then((r) => r.data),
  })

  const todayCount = useMemo(
    () => upcoming?.filter((a) => isToday(parseISO(a.scheduled_at))).length ?? 0,
    [upcoming]
  )

  const nextAppointment = useMemo(() => {
    if (!upcoming?.length) return null
    return upcoming.reduce((earliest, a) =>
      parseISO(a.scheduled_at) < parseISO(earliest.scheduled_at) ? a : earliest
    )
  }, [upcoming])

  const nextLabel = nextAppointment
    ? `Next: ${appointmentLabel(nextAppointment.scheduled_at)}`
    : 'None scheduled'

  const doctorFirstName = doctor?.name?.split(' ')[0] ?? 'Doctor'

  return (
    <div>
      {/* Welcome header */}
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Welcome back, Dr. {doctor?.name}</h2>
          <p className="text-slate-500 mt-1">{format(new Date(), 'EEEE, MMMM d, yyyy')}</p>
        </div>
        <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold rounded-full px-3 py-1.5">
          <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
          Practice Status: Open
        </div>
      </div>

      {/* Responsive 2-column layout */}
      <div className="md:grid md:grid-cols-[1fr_280px] md:gap-6">
        {/* ── Left column ── */}
        <div className="space-y-6">
          {/* Stat cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <StatCard
              upperLabel="Total Patients"
              value={patients?.length ?? 0}
              subLabel="registered"
              accentColor="#1e40af"
            />
            <StatCard
              upperLabel="Upcoming (7 days)"
              value={upcoming?.length ?? 0}
              subLabel={nextLabel}
              accentColor="#0891b2"
            />
            <StatCard
              upperLabel="Today"
              value={todayCount}
              subLabel="Completed: 0"
              variant="blue-filled"
            />
          </div>

          {/* Upcoming appointments */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-slate-800">Upcoming Appointments</h3>
              <Link
                to="/appointments"
                className="text-sm text-blue-600 hover:text-blue-700 font-medium transition-colors"
              >
                View Schedule →
              </Link>
            </div>

            {!upcoming?.length ? (
              <div className="bg-white rounded-xl p-10 shadow-sm flex flex-col items-center justify-center text-center gap-3">
                <IconCalendarEmpty />
                <p className="text-slate-500 text-sm">No appointments for today. Your schedule is clear!</p>
              </div>
            ) : (
              <div className="space-y-3">
                {upcoming.slice(0, 10).map((a) => (
                  <AppointmentCard key={a.id} a={a} />
                ))}
              </div>
            )}
          </div>
        </div>

        {/* ── Right column ── */}
        <div className="space-y-4 mt-6 md:mt-0">
          <RecentlyViewedWidget patients={patients} />
          <PracticeInsightWidget
            totalPending={0}
            upcomingCount={upcoming?.length ?? 0}
            doctorName={doctorFirstName}
          />
        </div>
      </div>
    </div>
  )
}
