import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../api'
import { format, parseISO } from 'date-fns'

interface InboxMessage {
  id: string
  patient_name: string | null
  patient_email: string | null
  subject: string
  body: string
  is_read: boolean
  created_at: string
}

export default function InboxPage() {
  const qc = useQueryClient()
  const [selected, setSelected] = useState<InboxMessage | null>(null)

  const { data: messages = [], isLoading } = useQuery({
    queryKey: ['inbox'],
    queryFn: () => api.get<InboxMessage[]>('/inbox').then(r => r.data),
  })

  const { data: unreadCount } = useQuery({
    queryKey: ['inbox-unread-count'],
    queryFn: () => api.get<{ count: number }>('/inbox/unread-count').then(r => r.data),
  })

  const markRead = useMutation({
    mutationFn: (id: string) => api.post(`/inbox/${id}/read`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['inbox'] }),
  })

  const markAllRead = useMutation({
    mutationFn: () => api.post('/inbox/mark-all-read'),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['inbox'] }),
  })

  const remove = useMutation({
    mutationFn: (id: string) => api.delete(`/inbox/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['inbox'] }); setSelected(null) },
  })

  const handleSelect = (msg: InboxMessage) => {
    setSelected(msg)
    if (!msg.is_read) markRead.mutate(msg.id)
  }

  const unreadMessages = messages.filter(m => !m.is_read)
  const readMessages = messages.filter(m => m.is_read)

  return (
    <div>
      <div className="flex flex-wrap justify-between items-center gap-3 mb-5">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Inbox</h2>
          {unreadCount && unreadCount.count > 0 && <p className="text-sm text-slate-500 mt-1">{unreadCount.count} unread message{unreadCount.count !== 1 ? 's' : ''}</p>}
        </div>
        {unreadMessages.length > 0 && (
          <button onClick={() => markAllRead.mutate()} className="px-3 py-2 bg-slate-100 hover:bg-slate-200 rounded-lg text-sm transition-colors">Mark all as read</button>
        )}
      </div>

      {isLoading ? (
        <p className="text-slate-500">Loading...</p>
      ) : messages.length === 0 ? (
        <div className="bg-white rounded-xl p-10 text-center shadow-sm">
          <p className="text-slate-400">No messages yet. Patients can reply to appointment reminders to send you messages.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-[340px_1fr] gap-4" style={{ minHeight: 'calc(100vh - 180px)' }}>
          <div className="bg-white rounded-xl p-3 shadow-sm overflow-y-auto space-y-2">
            {unreadMessages.length > 0 && <div className="text-xs font-semibold text-slate-500 uppercase px-2 py-1">Unread</div>}
            {unreadMessages.map(msg => (
              <div key={msg.id} onClick={() => handleSelect(msg)} className={`p-3 rounded-lg cursor-pointer border ${selected?.id === msg.id ? 'bg-blue-50 border-blue-500' : 'bg-slate-50 border-slate-200 hover:border-slate-300'}`}>
                <div className="font-semibold text-sm text-slate-800">{msg.patient_name || 'Unknown'}</div>
                <div className="font-medium text-sm text-blue-600">{msg.subject}</div>
                <div className="text-xs text-slate-500">{format(parseISO(msg.created_at), 'MMM d, h:mm a')}</div>
              </div>
            ))}
            {readMessages.length > 0 && <div className="text-xs font-semibold text-slate-500 uppercase px-2 py-1 mt-4">Read</div>}
            {readMessages.map(msg => (
              <div key={msg.id} onClick={() => handleSelect(msg)} className={`p-3 rounded-lg cursor-pointer border ${selected?.id === msg.id ? 'bg-blue-50 border-blue-500' : 'bg-white border-slate-200 hover:border-slate-300'}`}>
                <div className="font-semibold text-sm text-slate-700">{msg.patient_name || 'Unknown'}</div>
                <div className="text-sm text-slate-600">{msg.subject}</div>
                <div className="text-xs text-slate-400">{format(parseISO(msg.created_at), 'MMM d, h:mm a')}</div>
              </div>
            ))}
          </div>

          <div className="bg-white rounded-xl p-6 shadow-sm overflow-y-auto">
            {selected ? (
              <>
                <div className="border-b border-slate-200 pb-4 mb-4">
                  <div className="flex justify-between items-start gap-3 mb-2">
                    <h3 className="text-lg font-semibold text-slate-800">{selected.subject}</h3>
                    <button onClick={() => remove.mutate(selected.id)} className="text-slate-400 hover:text-red-500 text-xl bg-none border-none cursor-pointer" title="Delete">🗑</button>
                  </div>
                  <div className="text-sm text-slate-500">
                    <strong>{selected.patient_name || 'Unknown'}</strong>
                    {selected.patient_email && <span> · {selected.patient_email}</span>}
                    <span> · {format(parseISO(selected.created_at), 'MMMM d, yyyy h:mm a')}</span>
                  </div>
                </div>
                <div className="whitespace-pre-wrap text-sm text-slate-600 leading-relaxed">{selected.body}</div>
              </>
            ) : (
              <div className="h-full flex items-center justify-center text-slate-400">Select a message to read</div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
