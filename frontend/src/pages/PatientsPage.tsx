import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../api'
import type { Patient } from '../api'

const inputStyle = { padding: '8px 10px', borderRadius: 6, border: '1px solid #e2e8f0', fontSize: 14, width: '100%' }

function PatientForm({ initial, onSave, onCancel }: {
  initial?: Partial<Patient>
  onSave: (data: Partial<Patient>) => void
  onCancel: () => void
}) {
  const [form, setForm] = useState({
    name: initial?.name || '',
    email: initial?.email || '',
    phone: initial?.phone || '',
    whatsapp: initial?.whatsapp || '',
    date_of_birth: initial?.date_of_birth || '',
    notes: initial?.notes || '',
  })
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <input placeholder="Full Name *" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} style={inputStyle} required />
      <input placeholder="Email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} style={inputStyle} />
      <input placeholder="Phone" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} style={inputStyle} />
      <input placeholder="WhatsApp" value={form.whatsapp} onChange={e => setForm(f => ({ ...f, whatsapp: e.target.value }))} style={inputStyle} />
      <input type="date" placeholder="Date of Birth" value={form.date_of_birth} onChange={e => setForm(f => ({ ...f, date_of_birth: e.target.value }))} style={inputStyle} />
      <textarea placeholder="Notes" value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} style={{ ...inputStyle, resize: 'vertical', minHeight: 60 }} />
      <div style={{ display: 'flex', gap: 8 }}>
        <button onClick={() => onSave(form)} style={{ background: '#1e40af', color: 'white', border: 'none', padding: '8px 16px', borderRadius: 6, cursor: 'pointer', fontSize: 14 }}>Save</button>
        <button onClick={onCancel} style={{ background: '#e2e8f0', border: 'none', padding: '8px 16px', borderRadius: 6, cursor: 'pointer', fontSize: 14 }}>Cancel</button>
      </div>
    </div>
  )
}

export default function PatientsPage() {
  const qc = useQueryClient()
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Patient | null>(null)

  const { data: patients = [], isLoading } = useQuery({
    queryKey: ['patients', search],
    queryFn: () => api.get<Patient[]>(`/patients${search ? `?search=${encodeURIComponent(search)}` : ''}`).then(r => r.data),
  })

  const create = useMutation({
    mutationFn: (data: Partial<Patient>) => api.post<Patient>('/patients', data).then(r => r.data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['patients'] }); setShowForm(false) },
  })

  const update = useMutation({
    mutationFn: ({ id, ...data }: Partial<Patient> & { id: string }) => api.put<Patient>(`/patients/${id}`, data).then(r => r.data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['patients'] }); setEditing(null) },
  })

  const remove = useMutation({
    mutationFn: (id: string) => api.delete(`/patients/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['patients'] }),
  })

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <h2 style={{ margin: 0 }}>Patients</h2>
        <button onClick={() => setShowForm(true)} style={{ background: '#1e40af', color: 'white', border: 'none', padding: '8px 16px', borderRadius: 6, cursor: 'pointer' }}>
          + Add Patient
        </button>
      </div>

      <input placeholder="Search patients..." value={search} onChange={e => setSearch(e.target.value)}
        style={{ ...inputStyle, marginBottom: 16, width: 280 }} />

      {showForm && (
        <div style={{ background: 'white', padding: 20, borderRadius: 10, marginBottom: 16, boxShadow: '0 1px 4px rgba(0,0,0,0.08)' }}>
          <h3 style={{ marginTop: 0, marginBottom: 16 }}>New Patient</h3>
          <PatientForm onSave={data => create.mutate(data)} onCancel={() => setShowForm(false)} />
        </div>
      )}

      {isLoading ? <p>Loading...</p> : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {patients.map(p => (
            <div key={p.id} style={{ background: 'white', padding: '14px 18px', borderRadius: 8, boxShadow: '0 1px 4px rgba(0,0,0,0.06)' }}>
              {editing?.id === p.id ? (
                <PatientForm initial={p} onSave={data => update.mutate({ id: p.id, ...data })} onCancel={() => setEditing(null)} />
              ) : (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <div style={{ fontWeight: 600 }}>{p.name}</div>
                    <div style={{ fontSize: 13, color: '#64748b', marginTop: 2 }}>
                      {[p.email, p.phone, p.whatsapp && `WA: ${p.whatsapp}`].filter(Boolean).join(' · ')}
                    </div>
                    {p.notes && <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 2 }}>{p.notes}</div>}
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button onClick={() => setEditing(p)} style={{ background: '#f1f5f9', border: 'none', padding: '4px 10px', borderRadius: 4, cursor: 'pointer', fontSize: 12 }}>Edit</button>
                    <button onClick={() => { if (confirm(`Delete ${p.name}?`)) remove.mutate(p.id) }}
                      style={{ background: '#fee2e2', color: '#dc2626', border: 'none', padding: '4px 10px', borderRadius: 4, cursor: 'pointer', fontSize: 12 }}>Delete</button>
                  </div>
                </div>
              )}
            </div>
          ))}
          {patients.length === 0 && <p style={{ color: '#94a3b8' }}>No patients found.</p>}
        </div>
      )}
    </div>
  )
}
