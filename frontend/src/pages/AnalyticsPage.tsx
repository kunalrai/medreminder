import { useQuery } from '@tanstack/react-query'
import { api } from '../api'

interface ReminderStat { channel: string; status: string; count: string }
interface Reminder {
  id: string; channel: string; status: string; scheduled_at: string;
  sent_at?: string; patient_name: string; appointment_title?: string;
  appointment_time: string; error_message?: string;
}

const CHANNEL_COLORS: Record<string, string> = {
  sms: '#0891b2', email: '#1e40af', voice: '#7c3aed', whatsapp: '#059669'
}
const STATUS_COLORS: Record<string, string> = {
  sent: '#d1fae5', delivered: '#a7f3d0', failed: '#fee2e2', pending: '#fef9c3'
}

export default function AnalyticsPage() {
  const { data: stats = [] } = useQuery({
    queryKey: ['reminder-stats'],
    queryFn: () => api.get<ReminderStat[]>('/reminders/stats').then(r => r.data),
  })
  const { data: reminders = [] } = useQuery({
    queryKey: ['reminders'],
    queryFn: () => api.get<Reminder[]>('/reminders').then(r => r.data),
  })

  const channels = ['sms', 'email', 'voice', 'whatsapp']
  const statuses = ['pending', 'sent', 'delivered', 'failed']

  const getCount = (channel: string, status: string) =>
    parseInt(stats.find(s => s.channel === channel && s.status === status)?.count || '0')

  const totalSent = stats.filter(s => ['sent', 'delivered'].includes(s.status)).reduce((a, s) => a + parseInt(s.count), 0)
  const totalFailed = stats.filter(s => s.status === 'failed').reduce((a, s) => a + parseInt(s.count), 0)
  const totalPending = stats.filter(s => s.status === 'pending').reduce((a, s) => a + parseInt(s.count), 0)

  return (
    <div>
      <h2 style={{ marginBottom: 20 }}>Analytics & Delivery Tracking</h2>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 16, marginBottom: 32 }}>
        {[
          { label: 'Sent / Delivered', value: totalSent, color: '#059669' },
          { label: 'Pending', value: totalPending, color: '#d97706' },
          { label: 'Failed', value: totalFailed, color: '#dc2626' },
        ].map(s => (
          <div key={s.label} style={{ background: 'white', borderRadius: 10, padding: '20px 24px', borderLeft: `4px solid ${s.color}`, boxShadow: '0 1px 4px rgba(0,0,0,0.06)' }}>
            <div style={{ fontSize: 28, fontWeight: 700, color: s.color }}>{s.value}</div>
            <div style={{ fontSize: 13, color: '#64748b', marginTop: 4 }}>{s.label}</div>
          </div>
        ))}
      </div>

      <h3 style={{ marginBottom: 12 }}>Delivery by Channel</h3>
      <div style={{ background: 'white', borderRadius: 10, padding: 20, marginBottom: 32, boxShadow: '0 1px 4px rgba(0,0,0,0.06)', overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
          <thead>
            <tr>
              <th style={{ textAlign: 'left', padding: '8px 12px', borderBottom: '2px solid #e2e8f0' }}>Channel</th>
              {statuses.map(s => <th key={s} style={{ textAlign: 'center', padding: '8px 12px', borderBottom: '2px solid #e2e8f0', textTransform: 'capitalize' }}>{s}</th>)}
            </tr>
          </thead>
          <tbody>
            {channels.map(ch => (
              <tr key={ch}>
                <td style={{ padding: '8px 12px', borderBottom: '1px solid #f1f5f9' }}>
                  <span style={{ background: CHANNEL_COLORS[ch], color: 'white', padding: '2px 8px', borderRadius: 10, fontSize: 12 }}>{ch.toUpperCase()}</span>
                </td>
                {statuses.map(st => {
                  const count = getCount(ch, st)
                  return (
                    <td key={st} style={{ textAlign: 'center', padding: '8px 12px', borderBottom: '1px solid #f1f5f9' }}>
                      {count > 0 ? (
                        <span style={{ background: STATUS_COLORS[st], padding: '2px 8px', borderRadius: 10, fontSize: 12 }}>{count}</span>
                      ) : '—'}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h3 style={{ marginBottom: 12 }}>Recent Reminder Log</h3>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {reminders.slice(0, 20).map(r => (
          <div key={r.id} style={{ background: 'white', padding: '12px 16px', borderRadius: 8, boxShadow: '0 1px 4px rgba(0,0,0,0.06)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13 }}>
            <div>
              <span style={{ fontWeight: 600 }}>{r.patient_name}</span>
              <span style={{ color: '#64748b' }}> · {r.appointment_title || 'Appointment'}</span>
            </div>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <span style={{ background: CHANNEL_COLORS[r.channel], color: 'white', padding: '1px 6px', borderRadius: 8, fontSize: 11 }}>{r.channel}</span>
              <span style={{ background: STATUS_COLORS[r.status] || '#f1f5f9', padding: '1px 6px', borderRadius: 8, fontSize: 11 }}>{r.status}</span>
              {r.error_message && <span style={{ color: '#dc2626', fontSize: 11 }} title={r.error_message}>⚠ error</span>}
            </div>
          </div>
        ))}
        {reminders.length === 0 && <p style={{ color: '#94a3b8' }}>No reminders sent yet.</p>}
      </div>
    </div>
  )
}
