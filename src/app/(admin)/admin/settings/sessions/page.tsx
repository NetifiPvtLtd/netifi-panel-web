'use client'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { adminSessions } from '@/lib/api'
import { LogOut, Trash2 } from 'lucide-react'

export default function SessionsPage() {
  const qc = useQueryClient()
  const { data: sessions = [], isLoading } = useQuery({ queryKey: ['sessions'], queryFn: () => adminSessions.list().then(r => r.data) })
  const revokeMut = useMutation({ mutationFn: (id: string) => adminSessions.revoke(id), onSuccess: () => qc.invalidateQueries({ queryKey: ['sessions'] }) })
  const revokeAllMut = useMutation({ mutationFn: () => adminSessions.revokeAll(), onSuccess: () => qc.invalidateQueries({ queryKey: ['sessions'] }) })

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-semibold">Active Sessions</h1>
        {sessions.length > 1 && (
          <button onClick={() => revokeAllMut.mutate()} disabled={revokeAllMut.isPending} className="flex items-center gap-2 text-red-400 hover:text-red-300 text-sm border border-red-900 px-3 py-1.5 rounded-md">
            <LogOut size={13} /> Revoke All Others
          </button>
        )}
      </div>

      {isLoading ? <p className="text-sm text-gray-500">Loading…</p> : sessions.length === 0 ? (
        <div className="bg-gray-900 border border-gray-800 rounded-lg p-8 text-center text-gray-500 text-sm">No active sessions.</div>
      ) : (
        <div className="space-y-2">
          {sessions.map((s: { id: string; user_agent: string; ip_address: string; created_at: string; expires_at: string }, idx: number) => (
            <div key={s.id} className="bg-gray-900 border border-gray-800 rounded-lg px-4 py-3 flex items-start gap-3">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium truncate">{s.user_agent || 'Unknown browser'}</span>
                  {idx === 0 && <span className="text-xs bg-indigo-950 text-indigo-300 px-1.5 py-0.5 rounded">current</span>}
                </div>
                <div className="text-xs text-gray-500 mt-0.5">{s.ip_address} · started {new Date(s.created_at).toLocaleString()}</div>
                <div className="text-xs text-gray-600">expires {new Date(s.expires_at).toLocaleString()}</div>
              </div>
              {idx !== 0 && (
                <button onClick={() => revokeMut.mutate(s.id)} className="text-gray-500 hover:text-red-400 flex-shrink-0 mt-0.5"><Trash2 size={14} /></button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
