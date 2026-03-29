import { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { api } from '../api'
import type { Appointment, Patient } from '../api'
import { format, parseISO } from 'date-fns'
import { Calendar, dateFnsLocalizer } from 'react-big-calendar'
import { enUS } from 'date-fns/locale'
import 'react-big-calendar/lib/css/react-big-calendar.css'

const STATUS_COLORS: Record<string, string> = {
  scheduled: '#dbeafe',
  confirmed: '#d1fae5',
  cancelled: '#fee2e2',
  completed: '#e0e7ff',
}

const localizer = dateFnsLocalizer({ format, parse: (str: string) => parseISO(str), startOfWeek: () => new Date(), getDay: (date: Date) => date.getDay(), locales: { 'en-US': enUS } })

function toLocalInput(isoString: string): string {
  const d = new Date(isoString)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function AppointmentForm({ initial, patients, onSave, onCancel }: {
  initial?: Partial<Appointment>
  patients: Patient[]
  onSave: (data: Record<string, unknown>) => void
  onCancel: () => void
}) {
  const [form, setForm] = useState({
    patient_id: initial?.patient_id || '',
    scheduled_at: initial?.scheduled_at ? toLocalInput(initial.scheduled_at) : '',
    duration_minutes: initial?.duration_minutes || 30,
    title: initial?.title || '',
    notes: initial?.notes || '',
    status: initial?.status || 'scheduled',
    send_reminder: true,
    is_recurring: false,
    repeat_every: 1,
    repeat_unit: 'months',
  })

  const inputClass = "w-full px-3 py-2 rounded-lg border border-slate-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none transition-all text-sm"

  return (
    <div className="space-y-3">
      <select value={form.patient_id} onChange={e => setForm(f => ({ ...f, patient_id: e.target.value }))} className={inputClass} required>
        <option value="">Select patient *</option>
        {patients.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
      </select>
      <input type="datetime-local" value={form.scheduled_at} onChange={e => setForm(f => ({ ...f, scheduled_at: e.target.value }))} className={inputClass} required />
      <input type="number" placeholder="Duration (minutes)" value={form.duration_minutes} onChange={e => setForm(f => ({ ...f, duration_minutes: +e.target.value }))} className={inputClass} />
      <input placeholder="Title" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} className={inputClass} />
      <textarea placeholder="Notes" value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} className={`${inputClass} resize-none min-h-[60px]`} />
      {!initial?.id && (
        <div className="space-y-3 pt-1 border-t border-slate-100">
          <label className="flex items-center gap-2 text-sm cursor-pointer select-none">
            <input type="checkbox" checked={form.send_reminder} onChange={e => setForm(f => ({ ...f, send_reminder: e.target.checked }))} className="rounded" />
            <span className="text-slate-700 font-medium">Send reminder to patient</span>
          </label>
          {form.send_reminder && (
            <div className="ml-5 space-y-2">
              <label className="flex items-center gap-2 text-sm cursor-pointer select-none">
                <input type="checkbox" checked={form.is_recurring} onChange={e => setForm(f => ({ ...f, is_recurring: e.target.checked }))} className="rounded" />
                <span className="text-slate-700">Recurring appointment</span>
              </label>
              {form.is_recurring && (
                <div className="flex items-center gap-2 text-sm ml-5">
                  <span className="text-slate-500">Repeats every</span>
                  <input
                    type="number" min={1} value={form.repeat_every}
                    onChange={e => setForm(f => ({ ...f, repeat_every: +e.target.value }))}
                    className="w-16 px-2 py-1.5 rounded-lg border border-slate-300 text-sm text-center"
                  />
                  <select
                    value={form.repeat_unit}
                    onChange={e => setForm(f => ({ ...f, repeat_unit: e.target.value }))}
                    className="px-2 py-1.5 rounded-lg border border-slate-300 text-sm"
                  >
                    <option value="days">Days</option>
                    <option value="weeks">Weeks</option>
                    <option value="months">Months</option>
                    <option value="years">Years</option>
                  </select>
                </div>
              )}
            </div>
          )}
        </div>
      )}
      {initial?.id && (
        <select value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value as Appointment['status'] }))} className={inputClass}>
          <option value="scheduled">Scheduled</option>
          <option value="confirmed">Confirmed</option>
          <option value="cancelled">Cancelled</option>
          <option value="completed">Completed</option>
        </select>
      )}
      <div className="flex gap-2">
        <button onClick={() => onSave(form)} className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-colors">Save</button>
        <button onClick={onCancel} className="px-4 py-2 bg-slate-200 hover:bg-slate-300 rounded-lg text-sm transition-colors">Cancel</button>
      </div>
    </div>
  )
}

export default function AppointmentsPage() {
  const qc = useQueryClient()
  const navigate = useNavigate()
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Appointment | null>(null)
  const [filterStatus, setFilterStatus] = useState('')
  const [view, setView] = useState<'list' | 'calendar'>('list')
  const [currentDate, setCurrentDate] = useState(new Date())

  const { data: appointments = [], isLoading } = useQuery({
    queryKey: ['appointments', filterStatus],
    queryFn: () => api.get<Appointment[]>(`/appointments${filterStatus ? `?status=${filterStatus}` : ''}`).then(r => r.data),
  })

  const { data: patients = [] } = useQuery({
    queryKey: ['patients'],
    queryFn: () => api.get<Patient[]>('/patients').then(r => r.data),
  })

  const create = useMutation({
    mutationFn: (data: Record<string, unknown>) => api.post<Appointment>('/appointments', { ...data, scheduled_at: new Date(data.scheduled_at as string).toISOString() }).then(r => r.data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['appointments'] }); setShowForm(false) },
  })

  const update = useMutation({
    mutationFn: ({ id, ...data }: Record<string, unknown> & { id: string }) => api.put<Appointment>(`/appointments/${id}`, { ...data, scheduled_at: new Date(data.scheduled_at as string).toISOString() }).then(r => r.data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['appointments'] }); setEditing(null) },
  })

  const calendarEvents = useMemo(() => appointments.map(a => ({
    id: a.id,
    title: `${a.patient_name}${a.title ? ` - ${a.title}` : ''}`,
    start: parseISO(a.scheduled_at),
    end: new Date(parseISO(a.scheduled_at).getTime() + a.duration_minutes * 60000),
    status: a.status,
  })), [appointments])

  const eventStyleGetter = (event: { status: string }) => ({
    style: { backgroundColor: STATUS_COLORS[event.status] || '#dbeafe', border: 'none', borderRadius: 4, color: '#374151', fontSize: 12 }
  })

  const handleSelectEvent = (event: { id: string }) => {
    const appt = appointments.find(a => a.id === event.id)
    if (appt) setEditing(appt)
  }

  return (
    <div>
      <div className="flex flex-wrap justify-between items-center gap-3 mb-5">
        <h2 className="text-xl font-bold text-slate-800">Appointments</h2>
        <div className="flex gap-2">
          <div className="flex rounded-lg overflow-hidden border border-slate-200">
            <button onClick={() => setView('list')} className={`px-3 py-1.5 text-sm ${view === 'list' ? 'bg-blue-600 text-white' : 'bg-white text-slate-700 hover:bg-slate-50'}`}>List</button>
            <button onClick={() => setView('calendar')} className={`px-3 py-1.5 text-sm ${view === 'calendar' ? 'bg-blue-600 text-white' : 'bg-white text-slate-700 hover:bg-slate-50'}`}>Calendar</button>
          </div>
          <button onClick={() => setShowForm(true)} className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-colors">+ New</button>
        </div>
      </div>

      {view === 'list' && (
        <div className="flex flex-wrap gap-2 mb-4">
          {['', 'scheduled', 'confirmed', 'cancelled', 'completed'].map(s => (
            <button key={s} onClick={() => setFilterStatus(s)} className={`px-3 py-1.5 rounded-full text-xs border transition-colors ${filterStatus === s ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'}`}>
              {s || 'All'}
            </button>
          ))}
        </div>
      )}

      {showForm && (
        <div className="bg-white rounded-xl p-5 shadow-sm mb-4">
          <h3 className="font-semibold text-slate-800 mb-4">New Appointment</h3>
          <AppointmentForm patients={patients} onSave={data => create.mutate(data as Record<string, unknown>)} onCancel={() => setShowForm(false)} />
        </div>
      )}

      {view === 'calendar' ? (
        <div className="bg-white rounded-xl p-4 shadow-sm h-[500px]">
          <Calendar localizer={localizer} events={calendarEvents} startAccessor="start" endAccessor="end" date={currentDate} onNavigate={setCurrentDate} view={view === 'calendar' ? undefined : 'month'} onSelectEvent={handleSelectEvent} eventPropGetter={eventStyleGetter} style={{ height: '100%' }} />
        </div>
      ) : isLoading ? (
        <p className="text-slate-500">Loading...</p>
      ) : (
        <div className="space-y-3">
          {appointments.map(a => (
            <div key={a.id} className="perspective-800" style={{ perspective: 800 }}>
              {editing?.id === a.id ? (
                <div className="bg-white rounded-lg p-4 shadow-sm">
                  <AppointmentForm initial={a} patients={patients} onSave={data => update.mutate({ id: a.id, ...data } as Record<string, unknown> & { id: string })} onCancel={() => setEditing(null)} />
                </div>
              ) : (
                <motion.div
                  className="bg-white rounded-lg p-4 shadow-sm cursor-pointer"
                  style={{ transformStyle: 'preserve-3d' }}
                  whileHover={{
                    rotateX: -3,
                    translateY: -4,
                    scale: 1.01,
                    boxShadow: '0 20px 40px rgba(0,0,0,0.15), 0 0 0 1px rgba(59,130,246,0.1)',
                  }}
                  transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                  onClick={() => navigate(`/appointments/${a.id}`)}
                >
                  <div className="flex flex-wrap justify-between items-start gap-3">
                    <div>
                      <div className="font-medium text-slate-800">{a.patient_name} {a.title && `— ${a.title}`}</div>
                      <div className="text-sm text-slate-500 mt-1">{format(parseISO(a.scheduled_at), 'MMM d, yyyy h:mm a')} · {a.duration_minutes} min</div>
                    </div>
                    <div className="flex gap-2 items-center">
                      {(a as any).failed_reminders > 0 ? (
                        <span className="flex items-center gap-1 px-2 py-1 rounded-full text-xs bg-red-100 text-red-600" title="Reminder failed">🔔 Failed</span>
                      ) : (a as any).sent_reminders > 0 ? (
                        <span className="flex items-center gap-1 px-2 py-1 rounded-full text-xs bg-emerald-100 text-emerald-700" title="Reminder sent">🔔 Sent</span>
                      ) : (a as any).pending_reminders > 0 ? (
                        <span className="flex items-center gap-1 px-2 py-1 rounded-full text-xs bg-amber-100 text-amber-700" title="Reminder scheduled">🔔 {(a as any).pending_reminders} pending</span>
                      ) : (
                        <span className="flex items-center gap-1 px-2 py-1 rounded-full text-xs bg-slate-100 text-slate-400" title="No reminders scheduled">🔕 No reminder</span>
                      )}
                      {(a as any).is_recurring && <span className="px-2 py-1 rounded-full text-xs bg-purple-100 text-purple-700">↻ Recurring</span>}
                      <span className="px-2 py-1 rounded-full text-xs" style={{ backgroundColor: STATUS_COLORS[a.status] || '#f1f5f9' }}>{a.status}</span>
                    </div>
                  </div>
                </motion.div>
              )}
            </div>
          ))}
          {appointments.length === 0 && <p className="text-slate-400">No appointments found.</p>}
        </div>
      )}
    </div>
  )
}
