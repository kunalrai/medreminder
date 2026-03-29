import { useQuery } from '@tanstack/react-query'
import { api } from '../api'
import type { Appointment, Patient } from '../api'
import { format, isToday, isTomorrow, parseISO } from 'date-fns'
import { useAuth } from '../AuthContext'

function StatCard({ label, value, color }: { label: string; value: number | string; color: string }) {
  return (
    <div style={{ background: 'white', borderRadius: 10, padding: '20px 24px', borderLeft: `4px solid ${color}`, boxShadow: '0 1px 4px rgba(0,0,0,0.06)' }}>
      <div style={{ fontSize: 28, fontWeight: 700, color }}>{value}</div>
      <div style={{ fontSize: 14, color: '#64748b', marginTop: 4 }}>{label}</div>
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
  const now = new Date().toISOString()
  const endOfWeek = new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString()

  const { data: upcoming } = useQuery({
    queryKey: ['appointments', 'upcoming'],
    queryFn: () => api.get<Appointment[]>(`/appointments?from=${now}&to=${endOfWeek}&status=scheduled`).then(r => r.data),
  })

  const { data: patients } = useQuery({
    queryKey: ['patients'],
    queryFn: () => api.get<Patient[]>('/patients').then(r => r.data),
  })

  return (
    <div>
      <h2 style={{ marginBottom: 4 }}>Welcome, Dr. {doctor?.name}</h2>
      <p style={{ color: '#64748b', marginBottom: 24 }}>{format(new Date(), 'EEEE, MMMM d, yyyy')}</p>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16, marginBottom: 32 }}>
        <StatCard label="Total Patients" value={patients?.length ?? '—'} color="#1e40af" />
        <StatCard label="Upcoming (7 days)" value={upcoming?.length ?? '—'} color="#0891b2" />
        <StatCard label="Today" value={upcoming?.filter(a => isToday(parseISO(a.scheduled_at))).length ?? '—'} color="#059669" />
      </div>

      <h3 style={{ marginBottom: 12 }}>Upcoming Appointments</h3>
      {!upcoming?.length
        ? <p style={{ color: '#94a3b8' }}>No upcoming appointments in the next 7 days.</p>
        : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {upcoming.slice(0, 10).map(a => (
              <div key={a.id} style={{ background: 'white', padding: '14px 18px', borderRadius: 8, boxShadow: '0 1px 4px rgba(0,0,0,0.06)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontWeight: 600 }}>{a.patient_name}</div>
                  <div style={{ fontSize: 13, color: '#64748b' }}>{a.title || 'Appointment'} · {a.duration_minutes} min</div>
                </div>
                <div style={{ fontSize: 13, color: '#1e40af', fontWeight: 500 }}>{appointmentLabel(a.scheduled_at)}</div>
              </div>
            ))}
          </div>
        )
      }
    </div>
  )
}
