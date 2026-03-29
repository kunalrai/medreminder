import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../api'

interface Settings {
  twilio_account_sid: string
  twilio_auth_token: string
  twilio_from_number: string
  twilio_whatsapp_number: string
  twilio_twiml_url: string
  sendgrid_api_key: string
  sendgrid_from_email: string
  openrouter_api_key: string
  openrouter_model: string
}

const OPENROUTER_MODELS = [
  { value: 'zhipu/glm-4.5-air:free', label: 'GLM-4.5 Air (Zhipu AI) - Free' },
  { value: 'openai/gpt-3.5-turbo', label: 'GPT-3.5 Turbo (OpenAI)' },
  { value: 'openai/gpt-4', label: 'GPT-4 (OpenAI)' },
  { value: 'openai/gpt-4-turbo', label: 'GPT-4 Turbo (OpenAI)' },
  { value: 'anthropic/claude-3-haiku', label: 'Claude 3 Haiku (Anthropic)' },
  { value: 'anthropic/claude-3-sonnet', label: 'Claude 3 Sonnet (Anthropic)' },
  { value: 'google/gemini-pro', label: 'Gemini Pro (Google)' },
  { value: 'meta-llama/llama-3-70b-instruct', label: 'Llama 3 70B (Meta)' },
  { value: 'mistralai/mistral-7b-instruct', label: 'Mistral 7B (Mistral)' },
]

const inputClass = "w-full px-3 py-2 rounded-lg border border-slate-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none transition-all text-sm"

export default function SettingsPage() {
  const queryClient = useQueryClient()
  const [saved, setSaved] = useState(false)

  const { data, isLoading } = useQuery({ queryKey: ['settings'], queryFn: () => api.get<Settings>('/settings').then(r => r.data) })

  const [form, setForm] = useState<Settings>({
    twilio_account_sid: '', twilio_auth_token: '', twilio_from_number: '', twilio_whatsapp_number: '', twilio_twiml_url: '',
    sendgrid_api_key: '', sendgrid_from_email: '', openrouter_api_key: '', openrouter_model: 'zhipu/glm-4.5-air:free',
  })

  useEffect(() => { if (data) setForm(prev => ({ ...prev, ...data })) }, [data])

  const mutation = useMutation({
    mutationFn: (settings: Settings) => api.post('/settings', settings),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['settings'] }); setSaved(true); setTimeout(() => setSaved(false), 3000) },
  })

  if (isLoading) return <div>Loading...</div>

  return (
    <div>
      <h2 className="text-xl font-bold text-slate-800 mb-1">Settings</h2>
      <p className="text-slate-500 mb-6">Configure your notification providers and AI</p>

      <form onSubmit={(e) => { e.preventDefault(); mutation.mutate(form) }} className="space-y-6 max-w-xl">
        <div className="bg-white rounded-xl p-6 shadow-sm">
          <h3 className="font-semibold text-slate-800 mb-4">Twilio (SMS, WhatsApp, Voice)</h3>
          <div className="space-y-4">
            <div><label className="block text-sm font-medium text-slate-700 mb-1.5">Account SID</label><input type="text" value={form.twilio_account_sid} onChange={e => setForm({ ...form, twilio_account_sid: e.target.value })} className={inputClass} placeholder="ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" /></div>
            <div><label className="block text-sm font-medium text-slate-700 mb-1.5">Auth Token</label><input type="password" value={form.twilio_auth_token} onChange={e => setForm({ ...form, twilio_auth_token: e.target.value })} className={inputClass} placeholder="Your auth token" /></div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div><label className="block text-sm font-medium text-slate-700 mb-1.5">From Number (SMS)</label><input type="text" value={form.twilio_from_number} onChange={e => setForm({ ...form, twilio_from_number: e.target.value })} className={inputClass} placeholder="+1234567890" /></div>
              <div><label className="block text-sm font-medium text-slate-700 mb-1.5">WhatsApp Number</label><input type="text" value={form.twilio_whatsapp_number} onChange={e => setForm({ ...form, twilio_whatsapp_number: e.target.value })} className={inputClass} placeholder="+1234567890" /></div>
            </div>
            <div><label className="block text-sm font-medium text-slate-700 mb-1.5">TwiML URL (Voice)</label><input type="text" value={form.twilio_twiml_url} onChange={e => setForm({ ...form, twilio_twiml_url: e.target.value })} className={inputClass} placeholder="https://your-domain.com/twiml" /></div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-sm">
          <h3 className="font-semibold text-slate-800 mb-4">SendGrid (Email)</h3>
          <div className="space-y-4">
            <div><label className="block text-sm font-medium text-slate-700 mb-1.5">API Key</label><input type="password" value={form.sendgrid_api_key} onChange={e => setForm({ ...form, sendgrid_api_key: e.target.value })} className={inputClass} placeholder="SG.xxxxxxxxxxxxxxxx" /></div>
            <div><label className="block text-sm font-medium text-slate-700 mb-1.5">From Email</label><input type="email" value={form.sendgrid_from_email} onChange={e => setForm({ ...form, sendgrid_from_email: e.target.value })} className={inputClass} placeholder="noreply@your-domain.com" /></div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-sm">
          <h3 className="font-semibold text-slate-800 mb-1">OpenRouter (AI Assistant)</h3>
          <p className="text-sm text-slate-500 mb-4">Configure AI to help add patients via chat</p>
          <div className="space-y-4">
            <div><label className="block text-sm font-medium text-slate-700 mb-1.5">API Key</label><input type="password" value={form.openrouter_api_key} onChange={e => setForm({ ...form, openrouter_api_key: e.target.value })} className={inputClass} placeholder="sk-or-v1-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" /></div>
            <div><label className="block text-sm font-medium text-slate-700 mb-1.5">Model</label><select value={form.openrouter_model} onChange={e => setForm({ ...form, openrouter_model: e.target.value })} className={inputClass}>{OPENROUTER_MODELS.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}</select></div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button type="submit" disabled={mutation.isPending} className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors disabled:opacity-50">
            {mutation.isPending ? 'Saving...' : 'Save Settings'}
          </button>
          {saved && <span className="text-emerald-600 text-sm">Settings saved!</span>}
        </div>
      </form>
    </div>
  )
}
