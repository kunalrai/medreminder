import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../api'
import { format, parseISO, isToday, isYesterday } from 'date-fns'

interface InboxMessage {
  id: string
  patient_name: string | null
  patient_email: string | null
  subject: string
  body: string
  is_read: boolean
  created_at: string
}

function formatDate(iso: string) {
  const d = parseISO(iso)
  if (isToday(d)) return format(d, 'h:mm a')
  if (isYesterday(d)) return 'Yesterday'
  return format(d, 'MMM d')
}

function getInitials(name: string | null) {
  if (!name) return '?'
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
}

const AVATAR_COLORS = ['#1e40af', '#065f46', '#7c2d12', '#4c1d95', '#1e3a5f', '#713f12']
function avatarColor(name: string | null) {
  if (!name) return '#64748b'
  const i = name.charCodeAt(0) % AVATAR_COLORS.length
  return AVATAR_COLORS[i]
}

export default function InboxPage() {
  const qc = useQueryClient()
  const [selected, setSelected] = useState<InboxMessage | null>(null)

  const { data: messages = [], isLoading } = useQuery({
    queryKey: ['inbox'],
    queryFn: () => api.get<InboxMessage[]>('/inbox').then(r => r.data),
  })

  const unreadCount = messages.filter(m => !m.is_read).length

  const markRead = useMutation({
    mutationFn: (id: string) => api.post(`/inbox/${id}/read`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['inbox'] })
      qc.invalidateQueries({ queryKey: ['inbox-unread-count'] })
    },
  })

  const markAllRead = useMutation({
    mutationFn: () => api.post('/inbox/mark-all-read'),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['inbox'] })
      qc.invalidateQueries({ queryKey: ['inbox-unread-count'] })
    },
  })

  const remove = useMutation({
    mutationFn: (id: string) => api.delete(`/inbox/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['inbox'] }); setSelected(null) },
  })

  const handleSelect = (msg: InboxMessage) => {
    setSelected(msg)
    if (!msg.is_read) markRead.mutate(msg.id)
  }

  return (
    <div className="flex flex-col w-full min-w-0">
      {/* Toolbar */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-3">
          <h2 className="text-xl font-bold text-slate-800">Inbox</h2>
          {unreadCount > 0 && (
            <span className="px-2 py-0.5 bg-blue-600 text-white text-xs font-semibold rounded-full">{unreadCount}</span>
          )}
        </div>
        {unreadCount > 0 && (
          <button onClick={() => markAllRead.mutate()} className="text-xs text-blue-600 hover:underline">
            Mark all as read
          </button>
        )}
      </div>

      {isLoading ? (
        <p className="text-slate-500 text-sm">Loading...</p>
      ) : messages.length === 0 ? (
        <div className="flex-1 flex items-center justify-center bg-white rounded-xl shadow-sm">
          <p className="text-slate-400 text-sm">No messages yet.</p>
        </div>
      ) : selected ? (
        /* Detail view */
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden" style={{ minHeight: '60vh' }}>
          <div className="px-6 py-4 border-b border-slate-200">
            <div className="flex items-start justify-between gap-4">
              <button onClick={() => setSelected(null)} className="flex items-center gap-1.5 text-sm text-blue-600 hover:text-blue-700 font-medium">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="15 18 9 12 15 6"/></svg>
                Back
              </button>
              <button
                onClick={() => remove.mutate(selected.id)}
                className="p-1.5 rounded hover:bg-red-50 text-slate-400 hover:text-red-500 transition-colors"
                title="Delete"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2"/></svg>
              </button>
            </div>

            <h3 className="text-lg font-semibold text-slate-800 mt-4">{selected.subject}</h3>

            <div className="flex items-center gap-3 mt-3">
              <div
                className="w-9 h-9 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0"
                style={{ backgroundColor: avatarColor(selected.patient_name) }}
              >
                {getInitials(selected.patient_name)}
              </div>
              <div>
                <div className="text-sm font-semibold text-slate-700">{selected.patient_name || 'System'}</div>
                <div className="text-xs text-slate-400">
                  {selected.patient_email && <span>{selected.patient_email} · </span>}
                  {format(parseISO(selected.created_at), 'MMMM d, yyyy h:mm a')}
                </div>
              </div>
            </div>
          </div>

          <div className="px-6 py-5">
            <div className="whitespace-pre-wrap text-sm text-slate-700 leading-relaxed">{selected.body}</div>
          </div>
        </div>
      ) : (
        /* List view */
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden" style={{ minHeight: '60vh' }}>
          {messages.map(msg => (
            <div
              key={msg.id}
              onClick={() => handleSelect(msg)}
              className={`flex items-center gap-3 px-4 py-3 cursor-pointer border-b border-slate-100 transition-colors hover:bg-slate-50
                ${!msg.is_read ? 'bg-white' : 'bg-slate-50/40'}
              `}
            >
              <div
                className="w-9 h-9 rounded-full flex-shrink-0 flex items-center justify-center text-white text-xs font-bold"
                style={{ backgroundColor: avatarColor(msg.patient_name) }}
              >
                {getInitials(msg.patient_name)}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-sm truncate ${!msg.is_read ? 'font-bold text-slate-900' : 'font-medium text-slate-600'}`}>
                    {msg.patient_name || 'System'}
                  </span>
                  <span className={`text-xs flex-shrink-0 ${!msg.is_read ? 'font-semibold text-blue-600' : 'text-slate-400'}`}>
                    {formatDate(msg.created_at)}
                  </span>
                </div>
                <div className={`text-xs truncate mt-0.5 ${!msg.is_read ? 'text-slate-800 font-medium' : 'text-slate-500'}`}>
                  {msg.subject}
                </div>
                <div className="text-xs text-slate-400 truncate mt-0.5">
                  {msg.body.slice(0, 80)}
                </div>
              </div>

              {!msg.is_read && <div className="w-2 h-2 rounded-full bg-blue-600 flex-shrink-0" />}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
