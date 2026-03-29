import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../api'
import type { Appointment, Patient } from '../api'
import { format, parseISO } from 'date-fns'

const inputStyle = { padding: '8px 10px', borderRadius: 6, border: '1px solid #e2e8f0', fontSize: 14, width: '100%' }
const STATUS_COLORS: Record<string, string> = {
  scheduled: '#dbeafe',
  confirmed: '#d1fae5',
  cancelled: '#fee2e2',
  completed: '#e0e7ff',
}

function AppointmentForm({ initial, patients, onSave, onCancel }: {
  initial?: Partial<Appointment>
  patients: Patient[]
  onSave: (data: any) => void
  onCancel: () => void
}) {
  const [form, setForm] = useState({
    patient_id: initial?.patient_id || '',
    scheduled_at: initial?.scheduled_at ? initial.scheduled_at.slice(0, 16) : '',
    duration_minutes: initial?.duration_minutes || 30,
    title: initial?.title || '',
    notes: initial?.notes || '',
    status: initial?.status || 'scheduled',
  })
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <select value={form.patient_id} onChange={e => setForm(f => ({ ...f, patient_id: e.target.value }))} style={inputStyle} required>
        <option value="">Select patient *</option>
        {patients.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
      </select>
      <input type="datetime-local" value={form.scheduled_at} onChange={e => setForm(f => ({ ...f, scheduled_at: e.target.value }))} style={inputStyle} required />
      <input type="number" placeholder="Duration (minutes)" value={form.duration_minutes}
        onChange={e => setForm(f => ({ ...f, duration_minutes: +e.target.value }))} style={inputStyle} />
      <input placeholder="Title" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} style={inputStyle} />
      <textarea placeholder="Notes" value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
        style={{ ...inputStyle, resize: 'vertical', minHeight: 60 }} />
      {initial?.id && (
        <select value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value as Appointment['status'] }))} style={inputStyle}>
          <option value="scheduled">Scheduled</option>
          <option value="confirmed">Confirmed</option>
          <option value="cancelled">Cancelled</option>
          <option value="completed">Completed</option>
        </select>
      )}
      <div style={{ display: 'flex', gap: 8 }}>
        <button onClick={() => onSave(form)} style={{ background: '#1e40af', color: 'white', border: 'none', padding: '8px 16px', borderRadius: 6, cursor: 'pointer', fontSize: 14 }}>Save</button>
        <button onClick={onCancel} style={{ background: '#e2e8f0', border: 'none', padding: '8px 16px', borderRadius: 6, cursor: 'pointer', fontSize: 14 }}>Cancel</button>
      </div>
    </div>
  )
}

export default function AppointmentsPage() {
  const qc = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Appointment | null>(null)
  const [filterStatus, setFilterStatus] = useState('')

  const { data: appointments = [], isLoading } = useQuery({
    queryKey: ['appointments', filterStatus],
    queryFn: () => api.get<Appointment[]>(`/appointments${filterStatus ? `?status=${filterStatus}` : ''}`).then(r => r.data),
  })

  const { data: patients = [] } = useQuery({
    queryKey: ['patients'],
    queryFn: () => api.get<Patient[]>('/patients').then(r => r.data),
  })

  const create = useMutation({
    mutationFn: (data: any) => api.post<Appointment>('/appointments', {
      ...data,
      scheduled_at: new Date(data.scheduled_at).toISOString(),
    }).then(r => r.data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['appointments'] }); setShowForm(false) },
  })

  const update = useMutation({
    mutationFn: ({ id, ...data }: any) => api.put<Appointment>(`/appointments/${id}`, {
      ...data,
      scheduled_at: new Date(data.scheduled_at).toISOString(),
    }).then(r => r.data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['appointments'] }); setEditing(null) },
  })

  const remove = useMutation({
    mutationFn: (id: string) => api.delete(`/appointments/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['appointments'] }),
  })

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <h2 style={{ margin: 0 }}>Appointments</h2>
        <button onClick={() => setShowForm(true)} style={{ background: '#1e40af', color: 'white', border: 'none', padding: '8px 16px', borderRadius: 6, cursor: 'pointer' }}>
          + New Appointment
        </button>
      </div>

      <div style={{ marginBottom: 16, display: 'flex', gap: 8 }}>
        {['', 'scheduled', 'confirmed', 'cancelled', 'completed'].map(s => (
          <button key={s} onClick={() => setFilterStatus(s)}
            style={{ padding: '6px 12px', borderRadius: 16, border: '1px solid #e2e8f0', cursor: 'pointer', fontSize: 13,
              background: filterStatus === s ? '#1e40af' : 'white', color: filterStatus === s ? 'white' : '#374151' }}>
            {s || 'All'}
          </button>
        ))}
      </div>

      {showForm && (
        <div style={{ background: 'white', padding: 20, borderRadius: 10, marginBottom: 16, boxShadow: '0 1px 4px rgba(0,0,0,0.08)' }}>
          <h3 style={{ marginTop: 0, marginBottom: 16 }}>New Appointment</h3>
          <AppointmentForm patients={patients} onSave={data => create.mutate(data)} onCancel={() => setShowForm(false)} />
        </div>
      )}

      {isLoading ? <p>Loading...</p> : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {appointments.map(a => (
            <div key={a.id} style={{ background: 'white', padding: '14px 18px', borderRadius: 8, boxShadow: '0 1px 4px rgba(0,0,0,0.06)' }}>
              {editing?.id === a.id ? (
                <AppointmentForm initial={a} patients={patients} onSave={data => update.mutate({ id: a.id, ...data })} onCancel={() => setEditing(null)} />
              ) : (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontWeight: 600 }}>{a.patient_name} {a.title ? `— ${a.title}` : ''}</div>
                    <div style={{ fontSize: 13, color: '#64748b', marginTop: 2 }}>
                      {format(parseISO(a.scheduled_at), 'MMM d, yyyy h:mm a')} · {a.duration_minutes} min
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <span style={{ background: STATUS_COLORS[a.status] || '#f1f5f9', padding: '2px 8px', borderRadius: 10, fontSize: 12 }}>{a.status}</span>
                    <button onClick={() => setEditing(a)} style={{ background: '#f1f5f9', border: 'none', padding: '4px 10px', borderRadius: 4, cursor: 'pointer', fontSize: 12 }}>Edit</button>
                    <button onClick={() => { if (confirm('Delete this appointment?')) remove.mutate(a.id) }}
                      style={{ background: '#fee2e2', color: '#dc2626', border: 'none', padding: '4px 10px', borderRadius: 4, cursor: 'pointer', fontSize: 12 }}>Delete</button>
                  </div>
                </div>
              )}
            </div>
          ))}
          {appointments.length === 0 && <p style={{ color: '#94a3b8' }}>No appointments found.</p>}
        </div>
      )}
    </div>
  )
}
