import { useState } from 'react'

function toLocalInput(isoString: string): string {
  const d = new Date(isoString)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../api'
import { format, parseISO } from 'date-fns'
import type { Appointment, Patient } from '../api'

const STATUS_COLORS: Record<string, string> = {
  scheduled: 'bg-blue-100 text-blue-700',
  confirmed: 'bg-emerald-100 text-emerald-700',
  cancelled: 'bg-red-100 text-red-700',
  completed: 'bg-purple-100 text-purple-700',
}

export default function AppointmentDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const [isEditing, setIsEditing] = useState(false)

  const { data: appointment, isLoading } = useQuery({
    queryKey: ['appointment', id],
    queryFn: () => api.get<Appointment>(`/appointments/${id}`).then(r => r.data),
  })

  const { data: reminders = [], refetch: refetchReminders } = useQuery({
    queryKey: ['reminders', 'appointment', id],
    queryFn: () => api.get<any[]>(`/reminders?appointment_id=${id}`).then(r => r.data),
  })

  const scheduleReminder = useMutation({
    mutationFn: () => api.post(`/reminders/schedule/${id}`),
    onSuccess: () => { refetchReminders(); qc.invalidateQueries({ queryKey: ['appointments'] }) },
  })

  const update = useMutation({
    mutationFn: (data: Partial<Appointment>) => api.put<Appointment>(`/appointments/${id}`, data).then(r => r.data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['appointment', id] }); setIsEditing(false) },
  })

  const remove = useMutation({
    mutationFn: () => api.delete(`/appointments/${id}`),
    onSuccess: () => navigate('/appointments'),
  })

  const { data: patients = [] } = useQuery({
    queryKey: ['patients'],
    queryFn: () => api.get<Patient[]>('/patients').then(r => r.data),
  })

  const [form, setForm] = useState({
    patient_id: '',
    scheduled_at: '',
    duration_minutes: 30,
    title: '',
    notes: '',
    status: 'scheduled',
  })

  if (isLoading) return <div className="p-4">Loading...</div>
  if (!appointment) return <div className="p-4">Appointment not found</div>

  const handleEdit = () => {
    setForm({
      patient_id: appointment.patient_id,
      scheduled_at: toLocalInput(appointment.scheduled_at),
      duration_minutes: appointment.duration_minutes,
      title: appointment.title || '',
      notes: appointment.notes || '',
      status: appointment.status,
    })
    setIsEditing(true)
  }

  const handleSave = () => {
    update.mutate({
      ...form,
      scheduled_at: new Date(form.scheduled_at).toISOString(),
    })
  }

  return (
    <div className="max-w-2xl mx-auto">
      <button onClick={() => navigate(-1)} className="text-sm text-slate-500 hover:text-slate-700 mb-4 flex items-center gap-1">
        ← Back
      </button>

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-200">
          <div className="flex justify-between items-start mb-4">
            <div>
              <h2 className="text-xl font-bold text-slate-800">{appointment.patient_name}</h2>
              <p className="text-slate-500">{appointment.title || 'Appointment'}</p>
            </div>
            <span className={`px-3 py-1 rounded-full text-xs font-medium ${STATUS_COLORS[appointment.status]}`}>
              {appointment.status}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <div className="text-slate-500">Date & Time</div>
              <div className="font-medium">{format(parseISO(appointment.scheduled_at), 'EEEE, MMMM d, yyyy h:mm a')}</div>
            </div>
            <div>
              <div className="text-slate-500">Duration</div>
              <div className="font-medium">{appointment.duration_minutes} minutes</div>
            </div>
          </div>

          {appointment.notes && (
            <div className="mt-4">
              <div className="text-slate-500 text-sm">Notes</div>
              <div className="mt-1 text-slate-700">{appointment.notes}</div>
            </div>
          )}
        </div>

        {isEditing ? (
          <div className="p-6 bg-slate-50">
            <h3 className="font-semibold mb-4">Edit Appointment</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm text-slate-600 mb-1">Patient</label>
                <select
                  value={form.patient_id}
                  onChange={e => setForm({ ...form, patient_id: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                >
                  {patients.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm text-slate-600 mb-1">Date & Time</label>
                <input
                  type="datetime-local"
                  value={form.scheduled_at}
                  onChange={e => setForm({ ...form, scheduled_at: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-slate-600 mb-1">Duration (min)</label>
                  <input
                    type="number"
                    value={form.duration_minutes}
                    onChange={e => setForm({ ...form, duration_minutes: +e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm text-slate-600 mb-1">Status</label>
                  <select
                    value={form.status}
                    onChange={e => setForm({ ...form, status: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  >
                    <option value="scheduled">Scheduled</option>
                    <option value="confirmed">Confirmed</option>
                    <option value="cancelled">Cancelled</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm text-slate-600 mb-1">Title</label>
                <input
                  type="text"
                  value={form.title}
                  onChange={e => setForm({ ...form, title: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm text-slate-600 mb-1">Notes</label>
                <textarea
                  value={form.notes}
                  onChange={e => setForm({ ...form, notes: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  rows={3}
                />
              </div>
              <div className="flex gap-2">
                <button onClick={handleSave} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium">Save</button>
                <button onClick={() => setIsEditing(false)} className="px-4 py-2 bg-slate-200 rounded-lg text-sm">Cancel</button>
              </div>
            </div>
          </div>
        ) : (
          <div className="p-4 bg-slate-50 flex justify-end gap-2">
            <button onClick={() => { if (confirm('Delete this appointment?')) remove.mutate() }} className="px-4 py-2 bg-red-50 text-red-600 rounded-lg text-sm hover:bg-red-100">Delete</button>
            <button onClick={handleEdit} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium">Edit</button>
          </div>
        )}
      </div>

      <div className="mt-6">
        <div className="flex justify-between items-center mb-3">
          <h3 className="font-semibold text-slate-800">Reminders</h3>
          <button
            onClick={() => scheduleReminder.mutate()}
            disabled={scheduleReminder.isPending}
            className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-medium disabled:opacity-50 transition-colors"
          >
            {scheduleReminder.isPending ? 'Scheduling...' : '+ Schedule Reminder'}
          </button>
        </div>
        {scheduleReminder.isSuccess && (
          <p className="text-emerald-600 text-xs mb-2">Reminders scheduled based on active rules.</p>
        )}
        <div className="space-y-2">
          {reminders.length === 0 ? (
            <p className="text-slate-400 text-sm">No reminders scheduled — click "+ Schedule Reminder" to add based on your active rules.</p>
          ) : (
            reminders.map(r => (
              <div key={r.id} className="bg-white rounded-lg p-3 shadow-sm flex justify-between items-start">
                <div>
                  <div className="text-sm font-medium">{r.channel.toUpperCase()}</div>
                  {['pending', 'retrying'].includes(r.status) ? (
                    <div className="text-xs text-amber-600 mt-0.5">
                      Will be sent on {format(parseISO(r.scheduled_at), 'MMM d, yyyy h:mm a')}
                    </div>
                  ) : (
                    <div className="text-xs text-slate-500 mt-0.5">
                      {format(parseISO(r.scheduled_at), 'MMM d, h:mm a')}
                    </div>
                  )}
                  {r.error_message && (
                    <div className="text-xs text-red-500 mt-1">{r.error_message}</div>
                  )}
                </div>
                <span className={`px-2 py-1 rounded-full text-xs ${r.status === 'sent' ? 'bg-emerald-100 text-emerald-700' : r.status === 'failed' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'}`}>
                  {r.status}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
