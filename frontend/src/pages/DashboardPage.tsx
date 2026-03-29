import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api } from '../api'
import type { Appointment, Patient } from '../api'
import { format, isToday, isTomorrow, parseISO } from 'date-fns'
import { useAuth } from '../AuthContext'

function StatCard({ label, value, color }: { label: string; value: number | string; color: string }) {
  return (
    <div className="bg-white rounded-xl p-4 border-l-4 shadow-sm" style={{ borderLeftColor: color }}>
      <div className="text-2xl font-bold" style={{ color }}>{value}</div>
      <div className="text-sm text-slate-500 mt-1">{label}</div>
    </div>
  )
}

function appointmentLabel(dt: string) {
  const d = parseISO(dt)
  if (isToday(d)) return `Today ${format(d, 'h:mm a')}`
  if (isTomorrow(d)) return `Tomorrow ${format(d, 'h:mm a')}`
  return format(d, 'MMM d, h:mm a')
}

export default function DashboardPage() {
  const { doctor } = useAuth()
  const now = useMemo(() => new Date().toISOString(), [])
  const endOfWeek = useMemo(() => new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString(), [])

  const { data: upcoming } = useQuery({
    queryKey: ['appointments', 'upcoming'],
    queryFn: () => api.get<Appointment[]>(`/appointments?from=${now}&to=${endOfWeek}&status=scheduled`).then(r => r.data),
  })

  const { data: patients } = useQuery({
    queryKey: ['patients'],
    queryFn: () => api.get<Patient[]>('/patients').then(r => r.data),
  })

  const todayCount = useMemo(() => 
    upcoming?.filter(a => isToday(parseISO(a.scheduled_at))).length ?? 0,
    [upcoming]
  )

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-slate-800">Welcome, Dr. {doctor?.name}</h2>
        <p className="text-slate-500 mt-1">{format(new Date(), 'EEEE, MMMM d, yyyy')}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        <StatCard label="Total Patients" value={patients?.length ?? '—'} color="#1e40af" />
        <StatCard label="Upcoming (7 days)" value={upcoming?.length ?? '—'} color="#0891b2" />
        <StatCard label="Today" value={todayCount} color="#059669" />
      </div>

      <h3 className="text-lg font-semibold text-slate-800 mb-4">Upcoming Appointments</h3>
      {!upcoming?.length
        ? <p className="text-slate-400">No upcoming appointments in the next 7 days.</p>
        : (
          <div className="space-y-3">
            {upcoming.slice(0, 10).map(a => (
              <div key={a.id} className="bg-white rounded-lg p-4 shadow-sm flex flex-wrap sm:flex-nowrap items-center justify-between gap-3">
                <div>
                  <div className="font-medium text-slate-800">{a.patient_name}</div>
                  <div className="text-sm text-slate-500">{a.title || 'Appointment'} · {a.duration_minutes} min</div>
                </div>
                <div className="text-sm font-medium text-blue-600 whitespace-nowrap">{appointmentLabel(a.scheduled_at)}</div>
              </div>
            ))}
          </div>
        )
      }
    </div>
  )
}
