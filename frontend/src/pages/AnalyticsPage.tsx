import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api } from '../api'

interface ReminderStat { channel: string; status: string; count: string }
interface Reminder {
  id: string; channel: string; status: string; scheduled_at: string;
  sent_at?: string; patient_name: string; appointment_title?: string;
  appointment_time: string; error_message?: string; retry_count: number;
}

// ── Stat card (copied from DashboardPage) ─────────────────────────────────────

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

const CHANNEL_COLORS: Record<string, string> = { sms: '#0891b2', email: '#1e40af', voice: '#7c3aed', whatsapp: '#059669' }
const STATUS_COLORS: Record<string, string> = { sent: '#d1fae5', delivered: '#a7f3d0', failed: '#fee2e2', pending: '#fef9c3' }

export default function AnalyticsPage() {
  const [expandedId, setExpandedId] = useState<string | null>(null)

  const { data: stats = [] } = useQuery({ queryKey: ['reminder-stats'], queryFn: () => api.get<ReminderStat[]>('/reminders/stats').then(r => r.data) })
  const { data: reminders = [] } = useQuery({ queryKey: ['reminders'], queryFn: () => api.get<Reminder[]>('/reminders').then(r => r.data) })

  const channels = ['sms', 'email', 'voice', 'whatsapp']
  const statuses = ['pending', 'sent', 'delivered', 'failed']
  const getCount = (channel: string, status: string) => parseInt(stats.find(s => s.channel === channel && s.status === status)?.count || '0')
  const totalSent = stats.filter(s => ['sent', 'delivered'].includes(s.status)).reduce((a, s) => a + parseInt(s.count), 0)
  const totalFailed = stats.filter(s => s.status === 'failed').reduce((a, s) => a + parseInt(s.count), 0)
  const totalPending = stats.filter(s => s.status === 'pending').reduce((a, s) => a + parseInt(s.count), 0)

  return (
    <div>
      <h2 className="text-xl font-bold text-slate-800 mb-5">Analytics & Delivery Tracking</h2>

       <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
         <StatCard
           upperLabel="Sent / Delivered"
           value={totalSent}
           subLabel="Successfully delivered"
           accentColor="#059669"
         />
         <StatCard
           upperLabel="Pending"
           value={totalPending}
           subLabel="Awaiting delivery"
           accentColor="#d97706"
         />
         <StatCard
           upperLabel="Failed"
           value={totalFailed}
           subLabel="Delivery issues"
           accentColor="#dc2626"
         />
       </div>

      <h3 className="text-base font-semibold text-slate-800 mb-3">Delivery by Channel</h3>
      <div className="bg-white rounded-xl p-4 shadow-sm mb-6 overflow-x-auto">
        <table className="w-full text-sm min-w-[400px]">
          <thead>
            <tr className="border-b-2 border-slate-200">
              <th className="text-left py-2 px-3">Channel</th>
              {statuses.map(s => <th key={s} className="text-center py-2 px-2 capitalize text-xs">{s}</th>)}
            </tr>
          </thead>
          <tbody>
            {channels.map(ch => (
              <tr key={ch} className="border-b border-slate-100">
                <td className="py-2 px-3"><span className="px-2 py-0.5 rounded-full text-white text-xs" style={{ backgroundColor: CHANNEL_COLORS[ch] }}>{ch.toUpperCase()}</span></td>
                {statuses.map(st => {
                  const count = getCount(ch, st)
                  return <td key={st} className="text-center py-2 px-2">{count > 0 ? <span className="px-2 py-0.5 rounded-full text-xs" style={{ backgroundColor: STATUS_COLORS[st] }}>{count}</span> : '—'}</td>
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h3 className="text-base font-semibold text-slate-800 mb-3">Recent Reminder Log</h3>
      <div className="space-y-2">
        {reminders.slice(0, 20).map(r => (
          <div key={r.id} className="bg-white rounded-lg shadow-sm">
            <div
              className="p-3 flex flex-wrap justify-between items-center gap-2 text-sm cursor-pointer hover:bg-slate-50"
              onClick={() => setExpandedId(expandedId === r.id ? null : r.id)}
            >
              <div className="flex-1 min-w-[150px]">
                <span className="font-medium text-slate-800">{r.patient_name}</span>
                <span className="text-slate-500"> · {r.appointment_title || 'Appointment'}</span>
              </div>
              <div className="flex gap-1.5 items-center flex-wrap">
                <span className="px-1.5 py-0.5 rounded text-white text-xs" style={{ backgroundColor: CHANNEL_COLORS[r.channel] }}>{r.channel}</span>
                <span className="px-1.5 py-0.5 rounded text-xs" style={{ backgroundColor: STATUS_COLORS[r.status] || '#f1f5f9' }}>{r.status}</span>
                {['pending', 'retrying'].includes(r.status) && (
                  <span className="text-slate-500 text-xs">Scheduled: {new Date(r.scheduled_at).toLocaleString()}</span>
                )}
                {r.retry_count > 0 && (
                  <span className="px-1.5 py-0.5 rounded text-xs bg-orange-100 text-orange-700">{r.retry_count} retr{r.retry_count === 1 ? 'y' : 'ies'}</span>
                )}
                {r.error_message && <span className="text-red-500 text-xs">⚠️</span>}
              </div>
            </div>
            {expandedId === r.id && r.error_message && (
              <div className="px-3 pb-3">
                <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                  <div className="text-xs font-medium text-red-700 mb-1">Failure Reason:</div>
                  <div className="text-sm text-red-600">{r.error_message}</div>
                </div>
              </div>
            )}
          </div>
        ))}
        {reminders.length === 0 && <p className="text-slate-400 text-sm">No reminders sent yet.</p>}
      </div>
    </div>
  )
}
