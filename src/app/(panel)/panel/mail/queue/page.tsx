'use client'
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { panelApi } from '@/lib/api'
import { RefreshCw, Trash2, PauseCircle, PlayCircle } from 'lucide-react'

type QueueEntry = {
  queue_id: string
  queue_type: string
  sender: string
  recipients: string[]
  size: number
  arrival_time: number
  delay_reason: string
}

const queueApi = {
  list: (q?: string) => panelApi.get('/mail/queue' + (q ? `?queue=${q}` : '')).then(r => r.data as QueueEntry[]),
}

export default function MailQueuePage() {
  const qc = useQueryClient()
  const [filter, setFilter] = useState('')

  const { data: entries = [], isLoading, refetch } = useQuery({
    queryKey: ['panel-mail-queue', filter],
    queryFn: () => queueApi.list(filter || undefined),
    refetchInterval: 30_000,
  })

  if (isLoading) return <div className="p-8 text-gray-400 text-sm">Loading…</div>

  return (
    <div className="p-8 max-w-4xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold text-gray-100">Mail Queue</h1>
          <p className="text-sm text-gray-400 mt-1">Messages waiting to be delivered from your domain.</p>
        </div>
        <button onClick={() => refetch()} className="flex items-center gap-2 px-3 py-1.5 bg-gray-800 text-gray-300 text-xs rounded hover:bg-gray-700">
          <RefreshCw size={13} /> Refresh
        </button>
      </div>

      {/* Filter */}
      <div className="flex gap-2 mb-4">
        {['', 'active', 'deferred', 'hold'].map(q => (
          <button key={q} onClick={() => setFilter(q)}
            className={`px-3 py-1.5 text-xs rounded transition-colors ${
              filter === q ? 'bg-indigo-600 text-white' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
            }`}>
            {q === '' ? 'All' : q.charAt(0).toUpperCase() + q.slice(1)}
          </button>
        ))}
      </div>

      {entries.length === 0 ? (
        <div className="bg-gray-900 border border-gray-800 rounded-lg px-4 py-12 text-center text-xs text-gray-500">
          Queue is empty.
        </div>
      ) : (
        <div className="bg-gray-900 border border-gray-800 rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-800 text-xs text-gray-500">
                <th className="px-4 py-2.5 text-left font-medium">Queue ID</th>
                <th className="px-4 py-2.5 text-left font-medium">From</th>
                <th className="px-4 py-2.5 text-left font-medium">To</th>
                <th className="px-4 py-2.5 text-left font-medium">Status</th>
                <th className="px-4 py-2.5 text-left font-medium">Age</th>
                <th className="px-4 py-2.5 text-left font-medium">Reason</th>
              </tr>
            </thead>
            <tbody>
              {entries.map(e => (
                <tr key={e.queue_id} className="border-b border-gray-800 last:border-0 hover:bg-gray-800/30">
                  <td className="px-4 py-2.5 font-mono text-xs text-gray-400">{e.queue_id}</td>
                  <td className="px-4 py-2.5 text-gray-300 text-xs truncate max-w-[160px]">{e.sender}</td>
                  <td className="px-4 py-2.5 text-gray-300 text-xs">{e.recipients?.join(', ')}</td>
                  <td className="px-4 py-2.5">
                    <span className={`px-2 py-0.5 rounded text-xs ${
                      e.queue_type === 'active'   ? 'bg-green-900/40 text-green-300' :
                      e.queue_type === 'deferred' ? 'bg-yellow-900/40 text-yellow-300' :
                      'bg-gray-700 text-gray-300'
                    }`}>{e.queue_type}</span>
                  </td>
                  <td className="px-4 py-2.5 text-xs text-gray-500">
                    {formatAge(e.arrival_time)}
                  </td>
                  <td className="px-4 py-2.5 text-xs text-gray-500 truncate max-w-[200px]" title={e.delay_reason}>
                    {e.delay_reason || '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p className="text-xs text-gray-600 mt-4">
        Queue management actions (force send, delete, hold) are available in the admin panel.
        Contact your administrator if mail is stuck.
      </p>
    </div>
  )
}

function formatAge(ts: number) {
  const diff = Math.floor(Date.now() / 1000) - ts
  if (diff < 60) return `${diff}s`
  if (diff < 3600) return `${Math.floor(diff / 60)}m`
  if (diff < 86400) return `${Math.floor(diff / 3600)}h`
  return `${Math.floor(diff / 86400)}d`
}
