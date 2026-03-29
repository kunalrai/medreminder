import { useState, useRef, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../api'
import type { Patient } from '../api'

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

  const inputClass = "w-full px-3 py-2 rounded-lg border border-slate-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none transition-all text-sm"

  return (
    <div className="space-y-3">
      <input placeholder="Full Name *" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} className={inputClass} required />
      <input placeholder="Email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} className={inputClass} />
      <input placeholder="Phone" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} className={inputClass} />
      <input placeholder="WhatsApp" value={form.whatsapp} onChange={e => setForm(f => ({ ...f, whatsapp: e.target.value }))} className={inputClass} />
      <div>
        <label className="block text-xs text-slate-500 mb-1">Date of Birth</label>
        <input type="date" value={form.date_of_birth} onChange={e => setForm(f => ({ ...f, date_of_birth: e.target.value }))} className={inputClass} />
      </div>
      <textarea placeholder="Notes" value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} className={`${inputClass} resize-none min-h-[60px]`} />
      <div className="flex gap-2">
        <button onClick={() => onSave(form)} className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-colors">Save</button>
        <button onClick={onCancel} className="px-4 py-2 bg-slate-200 hover:bg-slate-300 rounded-lg text-sm transition-colors">Cancel</button>
      </div>
    </div>
  )
}

interface ChatMessage { role: 'user' | 'assistant'; content: string }
interface ParsedPatient { name: string; email: string | null; phone: string | null; whatsapp: string | null; date_of_birth: string | null; notes: string | null }

function AIChat({ onAddPatient }: { onAddPatient: (patient: Partial<Patient>) => void }) {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [parsedData, setParsedData] = useState<ParsedPatient | null>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages])

  const handleSend = async () => {
    if (!input.trim() || loading) return
    const userMsg = input.trim()
    setInput('')
    setMessages(m => [...m, { role: 'user', content: userMsg }])
    setLoading(true)
    try {
      const res = await api.post<{ response: string; parsed: ParsedPatient | null }>('/ai-chat/patient', { message: userMsg })
      setMessages(m => [...m, { role: 'assistant', content: res.data.response }])
      if (res.data.parsed?.name) { setParsedData(res.data.parsed); setShowForm(true) }
    } catch (err: unknown) {
      const errorMessage = err && typeof err === 'object' && 'response' in err 
        ? (err as { response?: { data?: { error?: string } } }).response?.data?.error 
        : 'Failed to get response'
      setMessages(m => [...m, { role: 'assistant', content: errorMessage || 'Failed to get response' }])
    } finally { setLoading(false) }
  }

  const handleConfirm = () => {
    onAddPatient(parsedData)
    setShowForm(false)
    setParsedData(null)
    setMessages(m => [...m, { role: 'assistant', content: `Patient "${parsedData?.name}" added successfully!` }])
  }

  return (
    <div className="bg-white rounded-xl shadow-sm flex flex-col h-96">
      <div className="px-4 py-3 border-b border-slate-200 font-semibold text-sm">🤖 AI Assistant - Add Patient</div>
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.length === 0 && (
          <div className="text-slate-400 text-sm text-center py-8">
            Describe a patient in natural language.<br />e.g., "Add John Doe, email john@email.com"
          </div>
        )}
        {messages.map((msg, i) => (
          <div key={i} className={`max-w-[80%] px-3 py-2 rounded-xl text-sm ${msg.role === 'user' ? 'ml-auto bg-blue-600 text-white' : 'bg-slate-100 text-slate-700'}`}>
            {msg.content}
          </div>
        ))}
        {loading && <div className="text-slate-400 text-sm">Thinking...</div>}
        <div ref={messagesEndRef} />
      </div>
      {showForm && parsedData && (
        <div className="px-4 py-3 border-t border-slate-200 bg-slate-50">
          <div className="text-sm font-medium mb-2">AI extracted:</div>
          <div className="text-sm text-slate-500 mb-2">{parsedData.name} {parsedData.email && `· ${parsedData.email}`} {parsedData.phone && `· ${parsedData.phone}`}</div>
          <div className="flex gap-2">
            <button onClick={handleConfirm} className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-xs font-medium">Confirm & Add</button>
            <button onClick={() => { setShowForm(false); setParsedData(null) }} className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 rounded text-xs">Cancel</button>
          </div>
        </div>
      )}
      <div className="px-4 py-3 border-t border-slate-200 flex gap-2">
        <input value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), handleSend())} placeholder="Describe a patient..." disabled={loading} className="flex-1 px-3 py-2 rounded-lg border border-slate-300 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none" />
        <button onClick={handleSend} disabled={loading || !input.trim()} className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium disabled:opacity-50 transition-colors">Send</button>
      </div>
    </div>
  )
}

export default function PatientsPage() {
  const qc = useQueryClient()
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [showChat, setShowChat] = useState(false)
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
      <div className="flex flex-wrap justify-between items-center gap-3 mb-5">
        <h2 className="text-xl font-bold text-slate-800">Patients</h2>
        <div className="flex gap-2">
          <button onClick={() => setShowChat(!showChat)} className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${showChat ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}>
            {showChat ? 'Hide AI' : '🤖 AI Add'}
          </button>
          <button onClick={() => setShowForm(true)} className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-colors">
            + Add Patient
          </button>
        </div>
      </div>

      {showChat && <div className="mb-5"><AIChat onAddPatient={(patient) => create.mutate(patient)} /></div>}

      <input placeholder="Search patients..." value={search} onChange={e => setSearch(e.target.value)} className="w-full sm:w-72 px-3 py-2 rounded-lg border border-slate-300 text-sm mb-4 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none" />

      {showForm && (
        <div className="bg-white rounded-xl p-5 shadow-sm mb-4">
          <h3 className="font-semibold text-slate-800 mb-4">New Patient</h3>
          <PatientForm onSave={data => create.mutate(data)} onCancel={() => setShowForm(false)} />
        </div>
      )}

      {isLoading ? <p className="text-slate-500">Loading...</p> : (
        <div className="space-y-3">
          {patients.map(p => (
            <div key={p.id} className="bg-white rounded-lg p-4 shadow-sm">
              {editing?.id === p.id ? (
                <PatientForm initial={p} onSave={data => update.mutate({ id: p.id, ...data })} onCancel={() => setEditing(null)} />
              ) : (
                <div className="flex flex-wrap justify-between items-start gap-3">
                  <div>
                    <div className="font-medium text-slate-800">{p.name}</div>
                    <div className="text-sm text-slate-500 mt-1">{[p.email, p.phone, p.whatsapp && `WA: ${p.whatsapp}`].filter(Boolean).join(' · ')}</div>
                    {p.notes && <div className="text-xs text-slate-400 mt-1">{p.notes}</div>}
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => setEditing(p)} className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 rounded text-xs transition-colors">Edit</button>
                    <button onClick={() => { if (confirm(`Delete ${p.name}?`)) remove.mutate(p.id) }} className="px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-600 rounded text-xs transition-colors">Delete</button>
                  </div>
                </div>
              )}
            </div>
          ))}
          {patients.length === 0 && <p className="text-slate-400">No patients found.</p>}
        </div>
      )}
    </div>
  )
}
