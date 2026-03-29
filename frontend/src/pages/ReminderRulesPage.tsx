import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../api'
import type { ReminderRule } from '../api'

const inputStyle = { padding: '8px 10px', borderRadius: 6, border: '1px solid #e2e8f0', fontSize: 14, width: '100%' }
const CHANNELS = ['sms', 'email', 'voice', 'whatsapp']
const CHANNEL_ICONS: Record<string, string> = { sms: 'SMS', email: 'Email', voice: 'Voice', whatsapp: 'WhatsApp' }

function RuleForm({ initial, onSave, onCancel }: {
  initial?: Partial<ReminderRule>
  onSave: (data: any) => void
  onCancel: () => void
}) {
  const [form, setForm] = useState({
    name: initial?.name || '',
    hours_before: initial?.hours_before ?? 24,
    channels: initial?.channels || ['email'],
    message_template: initial?.message_template || '',
    is_active: initial?.is_active !== false,
  })

  const toggleChannel = (ch: string) => {
    setForm(f => ({
      ...f,
      channels: f.channels.includes(ch) ? f.channels.filter(c => c !== ch) : [...f.channels, ch]
    }))
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <input placeholder="Rule name *" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} style={inputStyle} required />
      <div>
        <label style={{ fontSize: 13, color: '#475569' }}>Hours before appointment</label>
        <input type="number" value={form.hours_before} onChange={e => setForm(f => ({ ...f, hours_before: +e.target.value }))} style={inputStyle} min={1} />
      </div>
      <div>
        <label style={{ fontSize: 13, color: '#475569', display: 'block', marginBottom: 6 }}>Channels</label>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {CHANNELS.map(ch => (
            <button key={ch} type="button" onClick={() => toggleChannel(ch)}
              style={{
                padding: '6px 12px', borderRadius: 16, border: '1px solid',
                borderColor: form.channels.includes(ch) ? '#1e40af' : '#e2e8f0',
                background: form.channels.includes(ch) ? '#dbeafe' : 'white',
                color: form.channels.includes(ch) ? '#1e40af' : '#374151',
                cursor: 'pointer', fontSize: 13
              }}>
              {CHANNEL_ICONS[ch]}
            </button>
          ))}
        </div>
      </div>
      <textarea placeholder="Message template (optional — use {patient_name}, {appointment_time})"
        value={form.message_template} onChange={e => setForm(f => ({ ...f, message_template: e.target.value }))}
        style={{ ...inputStyle, resize: 'vertical', minHeight: 80 }} />
      <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14, cursor: 'pointer' }}>
        <input type="checkbox" checked={form.is_active} onChange={e => setForm(f => ({ ...f, is_active: e.target.checked }))} />
        Active
      </label>
      <div style={{ display: 'flex', gap: 8 }}>
        <button onClick={() => onSave(form)} style={{ background: '#1e40af', color: 'white', border: 'none', padding: '8px 16px', borderRadius: 6, cursor: 'pointer', fontSize: 14 }}>Save</button>
        <button onClick={onCancel} style={{ background: '#e2e8f0', border: 'none', padding: '8px 16px', borderRadius: 6, cursor: 'pointer', fontSize: 14 }}>Cancel</button>
      </div>
    </div>
  )
}

export default function ReminderRulesPage() {
  const qc = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<ReminderRule | null>(null)

  const { data: rules = [], isLoading } = useQuery({
    queryKey: ['reminder-rules'],
    queryFn: () => api.get<ReminderRule[]>('/reminder-rules').then(r => r.data),
  })

  const create = useMutation({
    mutationFn: (data: any) => api.post<ReminderRule>('/reminder-rules', data).then(r => r.data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['reminder-rules'] }); setShowForm(false) },
  })

  const update = useMutation({
    mutationFn: ({ id, ...data }: any) => api.put<ReminderRule>(`/reminder-rules/${id}`, data).then(r => r.data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['reminder-rules'] }); setEditing(null) },
  })

  const remove = useMutation({
    mutationFn: (id: string) => api.delete(`/reminder-rules/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['reminder-rules'] }),
  })

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <h2 style={{ margin: 0 }}>Reminder Rules</h2>
        <button onClick={() => setShowForm(true)} style={{ background: '#1e40af', color: 'white', border: 'none', padding: '8px 16px', borderRadius: 6, cursor: 'pointer' }}>
          + Add Rule
        </button>
      </div>
      <p style={{ color: '#64748b', marginBottom: 20, fontSize: 14 }}>
        Rules define when and how reminders are sent for upcoming appointments.
      </p>

      {showForm && (
        <div style={{ background: 'white', padding: 20, borderRadius: 10, marginBottom: 16, boxShadow: '0 1px 4px rgba(0,0,0,0.08)' }}>
          <h3 style={{ marginTop: 0, marginBottom: 16 }}>New Reminder Rule</h3>
          <RuleForm onSave={data => create.mutate(data)} onCancel={() => setShowForm(false)} />
        </div>
      )}

      {isLoading ? <p>Loading...</p> : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {rules.map(r => (
            <div key={r.id} style={{ background: 'white', padding: '14px 18px', borderRadius: 8, boxShadow: '0 1px 4px rgba(0,0,0,0.06)' }}>
              {editing?.id === r.id ? (
                <RuleForm initial={r} onSave={data => update.mutate({ id: r.id, ...data })} onCancel={() => setEditing(null)} />
              ) : (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontWeight: 600 }}>{r.name}</span>
                      {!r.is_active && <span style={{ fontSize: 11, background: '#f1f5f9', padding: '1px 6px', borderRadius: 8, color: '#94a3b8' }}>Inactive</span>}
                    </div>
                    <div style={{ fontSize: 13, color: '#64748b', marginTop: 2 }}>
                      {r.hours_before}h before · {(r.channels as string[]).map(c => CHANNEL_ICONS[c]).join(', ')}
                    </div>
                    {r.message_template && <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 2, fontStyle: 'italic' }}>{r.message_template.slice(0, 80)}...</div>}
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button onClick={() => setEditing(r)} style={{ background: '#f1f5f9', border: 'none', padding: '4px 10px', borderRadius: 4, cursor: 'pointer', fontSize: 12 }}>Edit</button>
                    <button onClick={() => { if (confirm(`Delete "${r.name}"?`)) remove.mutate(r.id) }}
                      style={{ background: '#fee2e2', color: '#dc2626', border: 'none', padding: '4px 10px', borderRadius: 4, cursor: 'pointer', fontSize: 12 }}>Delete</button>
                  </div>
                </div>
              )}
            </div>
          ))}
          {rules.length === 0 && <p style={{ color: '#94a3b8' }}>No reminder rules yet. Add one to get started.</p>}
        </div>
      )}
    </div>
  )
}
