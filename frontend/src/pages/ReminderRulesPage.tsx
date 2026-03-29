import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../api'
import type { ReminderRule } from '../api'

const CHANNELS = ['sms', 'email', 'voice', 'whatsapp']
const CHANNEL_LABELS: Record<string, string> = { sms: 'SMS', email: 'Email', voice: 'Voice', whatsapp: 'WhatsApp' }
const PLACEHOLDERS = [
  { key: '{patient_name}', label: 'Patient Name', example: 'John' },
  { key: '{doctor_name}', label: 'Doctor Name', example: 'Dr. Smith' },
  { key: '{appointment_time}', label: 'Appointment Time', example: 'Monday, Jan 15 at 10:00 AM' },
  { key: '{appointment_date}', label: 'Date Only', example: 'January 15, 2024' },
]

const DEFAULT_TEMPLATES: Record<string, string> = {
  sms: 'Hi {patient_name}, reminder: you have an appointment with {doctor_name} on {appointment_time}. Reply CONFIRM to confirm.',
  email: 'Dear {patient_name},\n\nThis is a reminder that you have an appointment with {doctor_name} on {appointment_time}.\n\nPlease reply to confirm or reschedule.\n\nBest regards,\n{doctor_name}',
  whatsapp: 'Hi {patient_name} 👋\n\nReminder: Appointment with {doctor_name}\n📅 {appointment_time}\n\nReply YES to confirm!',
  voice: 'Hello {patient_name}. This is a reminder from {doctor_name}. You have an appointment on {appointment_time}. Press 1 to confirm or press 2 to cancel.',
}

const inputClass = "w-full px-3 py-2 rounded-lg border border-slate-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none transition-all text-sm"

function TemplateEditor({ value, onChange, channel }: { value: string; onChange: (v: string) => void; channel: string }) {
  const [activeTab, setActiveTab] = useState<'edit' | 'preview'>('edit')
  
  const stringValue = typeof value === 'string' ? value : ''
  
  const insertPlaceholder = (key: string) => {
    onChange(stringValue + key)
  }

  const useDefault = () => {
    onChange(DEFAULT_TEMPLATES[channel] || '')
  }

  const preview = stringValue
    .replace(/{patient_name}/g, 'John')
    .replace(/{doctor_name}/g, 'Dr. Smith')
    .replace(/{appointment_time}/g, 'Monday, Jan 15 at 10:00 AM')
    .replace(/{appointment_date}/g, 'January 15, 2024')

  return (
    <div className="bg-slate-50 rounded-lg p-4">
      <div className="flex items-center justify-between mb-3">
        <label className="block text-sm font-medium text-slate-700">Message Template</label>
        <div className="flex gap-2">
          <button type="button" onClick={useDefault} className="text-xs text-blue-600 hover:text-blue-700 underline">Use Default</button>
        </div>
      </div>
      
      <div className="flex gap-1 mb-3">
        {PLACEHOLDERS.map(p => (
          <button key={p.key} type="button" onClick={() => insertPlaceholder(p.key)} className="px-2 py-1 bg-white border border-slate-200 rounded text-xs text-slate-600 hover:bg-slate-50 hover:border-slate-300 transition-colors" title={p.label}>
            {p.label}
          </button>
        ))}
      </div>

      <div className="flex gap-2 mb-3">
        <button type="button" onClick={() => setActiveTab('edit')} className={`px-3 py-1.5 rounded text-xs font-medium ${activeTab === 'edit' ? 'bg-blue-600 text-white' : 'bg-white text-slate-600 border border-slate-200'}`}>Edit</button>
        <button type="button" onClick={() => setActiveTab('preview')} className={`px-3 py-1.5 rounded text-xs font-medium ${activeTab === 'preview' ? 'bg-blue-600 text-white' : 'bg-white text-slate-600 border border-slate-200'}`}>Preview</button>
      </div>

      {activeTab === 'edit' ? (
        <textarea value={stringValue} onChange={e => onChange(e.target.value)} className={`${inputClass} resize-none min-h-[120px] font-mono text-xs`} placeholder="Write your message here..." />
      ) : (
        <div className="bg-white border border-slate-200 rounded-lg p-3 min-h-[120px] text-sm whitespace-pre-wrap text-slate-700">{preview || 'Your message preview will appear here...'}</div>
      )}
      
      <div className="mt-2 text-xs text-slate-500">
        {channel.toUpperCase()}: {stringValue.length} characters
      </div>
    </div>
  )
}

function RuleForm({ initial, onSave, onCancel }: { initial?: Partial<ReminderRule>; onSave: (data: Record<string, unknown>) => void; onCancel: () => void }) {
  const [form, setForm] = useState({
    name: initial?.name || '', hours_before: initial?.hours_before ?? 24,
    channels: initial?.channels || ['email'], message_template: initial?.message_template || '', is_active: initial?.is_active !== false,
    repeat_every: initial?.repeat_every || '',
    repeat_unit: initial?.repeat_unit || 'months',
  })
  const [repeatEnabled, setRepeatEnabled] = useState(!!(initial?.repeat_every && initial?.repeat_unit))

  const [activeChannel, setActiveChannel] = useState('sms')
  const [templates, setTemplates] = useState<Record<string, string>>(() => {
    if (initial?.message_template) {
      if (typeof initial.message_template === 'object') {
        return initial.message_template as Record<string, string>
      }
      return { sms: initial.message_template, email: initial.message_template, whatsapp: initial.message_template, voice: initial.message_template }
    }
    return { ...DEFAULT_TEMPLATES }
  })

  const toggleChannel = (ch: string) => setForm(f => ({ ...f, channels: f.channels.includes(ch) ? f.channels.filter(c => c !== ch) : [...f.channels, ch] }))

  const handleSave = () => {
    const combinedTemplate = Object.entries(templates).map(([ch, msg]) => `[${ch.toUpperCase()}]\n${msg}`).join('\n\n')
    onSave({
      ...form,
      message_template: combinedTemplate,
      repeat_every: repeatEnabled && form.repeat_every ? Number(form.repeat_every) : null,
      repeat_unit: repeatEnabled && form.repeat_every ? form.repeat_unit : null,
    })
  }

  return (
    <div className="space-y-4">
      <input placeholder="Rule name *" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} className={inputClass} required />
      
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm text-slate-600 mb-1">Hours before appointment</label>
          <input type="number" value={form.hours_before} onChange={e => setForm(f => ({ ...f, hours_before: +e.target.value }))} className={inputClass} min={1} />
        </div>
        <div>
          <label className="block text-sm text-slate-600 mb-1">Status</label>
          <label className="flex items-center gap-2 text-sm cursor-pointer mt-2">
            <input type="checkbox" checked={form.is_active} onChange={e => setForm(f => ({ ...f, is_active: e.target.checked }))} className="rounded" />
            Active
          </label>
        </div>
      </div>

      <div>
        <label className="block text-sm text-slate-600 mb-2">Channels</label>
        <div className="flex flex-wrap gap-2">
          {CHANNELS.map(ch => (
            <button key={ch} type="button" onClick={() => toggleChannel(ch)} className={`px-3 py-1.5 rounded-full text-xs border transition-colors ${form.channels.includes(ch) ? 'bg-blue-100 border-blue-500 text-blue-700' : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'}`}>
              {CHANNEL_LABELS[ch]}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="flex items-center gap-2 text-sm text-slate-600 cursor-pointer">
          <input type="checkbox" checked={repeatEnabled} onChange={e => setRepeatEnabled(e.target.checked)} className="rounded" />
          Repeat automatically
        </label>
        {repeatEnabled && (
          <div className="flex gap-3 mt-2 items-center">
            <input
              type="number"
              min={1}
              placeholder="e.g. 6"
              value={form.repeat_every}
              onChange={e => setForm(f => ({ ...f, repeat_every: e.target.value }))}
              className={`${inputClass} w-28`}
            />
            <select
              value={form.repeat_unit}
              onChange={e => setForm(f => ({ ...f, repeat_unit: e.target.value }))}
              className={inputClass}
            >
              <option value="days">Days</option>
              <option value="weeks">Weeks</option>
              <option value="months">Months</option>
              <option value="years">Years</option>
            </select>
          </div>
        )}
      </div>

      <div>
        <label className="block text-sm text-slate-600 mb-2">Message Templates</label>
        <div className="flex gap-2 mb-3 overflow-x-auto pb-1">
          {CHANNELS.map(ch => (
            <button key={ch} type="button" onClick={() => setActiveChannel(ch)} className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap ${activeChannel === ch ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-600'}`}>
              {CHANNEL_LABELS[ch]}
            </button>
          ))}
        </div>
        <TemplateEditor value={templates[activeChannel]} onChange={(v) => setTemplates(t => ({ ...t, [activeChannel]: v }))} channel={activeChannel} />
      </div>

      <div className="flex gap-2 pt-2">
        <button onClick={handleSave} className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-colors">Save</button>
        <button onClick={onCancel} className="px-4 py-2 bg-slate-200 hover:bg-slate-300 rounded-lg text-sm transition-colors">Cancel</button>
      </div>
    </div>
  )
}

export default function ReminderRulesPage() {
  const qc = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<ReminderRule | null>(null)

  const { data: rules = [], isLoading } = useQuery({ queryKey: ['reminder-rules'], queryFn: () => api.get<ReminderRule[]>('/reminder-rules').then(r => r.data) })

  const parseTemplate = (template: string): Record<string, string> => {
    const result: Record<string, string> = { ...DEFAULT_TEMPLATES }
    const channelMatch = template.match(/\[(SMS|EMAIL|WHATSAPP|VOICE)\]\n([\s\S]*?)(?=\n\[|$)/gi)
    if (channelMatch) {
      channelMatch.forEach(match => {
        const match2 = match.match(/\[(SMS|EMAIL|WHATSAPP|VOICE)\]\n([\s\S]*)/i)
        if (match2) {
          const ch = match2[1].toLowerCase()
          result[ch] = match2[2].trim()
        }
      })
    }
    return result
  }

  const create = useMutation({
    mutationFn: (data: Record<string, unknown>) => api.post<ReminderRule>('/reminder-rules', data).then(r => r.data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['reminder-rules'] }); setShowForm(false) }
  })

  const update = useMutation({
    mutationFn: ({ id, ...data }: Record<string, unknown> & { id: string }) => api.put<ReminderRule>(`/reminder-rules/${id}`, data).then(r => r.data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['reminder-rules'] }); setEditing(null) }
  })
  
  const remove = useMutation({ mutationFn: (id: string) => api.delete(`/reminder-rules/${id}`), onSuccess: () => qc.invalidateQueries({ queryKey: ['reminder-rules'] }) })

  const handleEdit = (rule: ReminderRule) => {
    setEditing({ ...rule, message_template: parseTemplate(rule.message_template || '') } as ReminderRule)
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-2">
        <h2 className="text-xl font-bold text-slate-800">Reminder Rules</h2>
        <button onClick={() => setShowForm(true)} className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-colors">+ Add Rule</button>
      </div>
      <p className="text-slate-500 text-sm mb-5">Rules define when and how reminders are sent for upcoming appointments.</p>

      {showForm && <div className="bg-white rounded-xl p-5 shadow-sm mb-4"><h3 className="font-semibold text-slate-800 mb-4">New Reminder Rule</h3><RuleForm onSave={(data) => create.mutate(data as Record<string, unknown>)} onCancel={() => setShowForm(false)} /></div>}

      {isLoading ? <p className="text-slate-500">Loading...</p> : (
        <div className="space-y-3">
          {rules.map(r => (
            <div key={r.id} className="bg-white rounded-lg p-4 shadow-sm">
              {editing?.id === r.id ? (
                <RuleForm initial={editing} onSave={(data) => update.mutate({ id: r.id, ...data } as Record<string, unknown> & { id: string })} onCancel={() => setEditing(null)} />
              ) : (
                <div className="flex flex-wrap justify-between items-start gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-800">{r.name}</span>
                      {!r.is_active && <span className="text-xs bg-slate-100 px-1.5 py-0.5 rounded text-slate-400">Inactive</span>}
                    </div>
                    <div className="text-sm text-slate-500 mt-1">{r.hours_before}h before · {(r.channels as string[]).map(c => CHANNEL_LABELS[c]).join(', ')}</div>
                    {r.repeat_every && r.repeat_unit && <div className="text-xs text-blue-500 mt-1">Repeats every {r.repeat_every} {r.repeat_unit}</div>}
                    {r.message_template && <div className="text-xs text-slate-400 mt-1 italic max-w-md truncate">{r.message_template.slice(0, 80)}...</div>}
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => handleEdit(r)} className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 rounded text-xs transition-colors">Edit</button>
                    <button onClick={() => { if (confirm(`Delete "${r.name}"?`)) remove.mutate(r.id) }} className="px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-600 rounded text-xs transition-colors">Delete</button>
                  </div>
                </div>
              )}
            </div>
          ))}
          {rules.length === 0 && <p className="text-slate-400 text-sm">No reminder rules yet. Add one to get started.</p>}
        </div>
      )}
    </div>
  )
}
