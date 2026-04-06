'use client'
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { adminApi } from '@/lib/api'
import { RefreshCw, Trash2, PauseCircle, PlayCircle, Send, AlertTriangle } from 'lucide-react'

type QueueEntry = {
  queue_id: string
  queue_type: string
  sender: string
  recipients: string[]
  size: number
  arrival_time: number
  delay_reason: string
}

export default function AdminMailQueuePage() {
  const qc = useQueryClient()
  const [serverId, setServerId] = useState('')
  const [filter, setFilter] = useState('')
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [deleteConfirm, setDeleteConfirm] = useState(false)

  const { data: servers = [] } = useQuery({
    queryKey: ['admin-servers-list'],
    queryFn: () => adminApi.get('/admin/servers').then(r => r.data?.servers ?? []),
  })

  const { data: entries = [], isLoading, refetch } = useQuery({
    queryKey: ['admin-mail-queue', serverId, filter],
    queryFn: () => adminApi.get(`/admin/servers/${serverId}/mail/queue${filter ? `?queue=${filter}` : ''}`).then(r => r.data as QueueEntry[]),
    enabled: !!serverId,
    refetchInterval: 30_000,
  })

  const queueAction = (method: string, path: string, body?: object) =>
    adminApi.request({ method, url: path, data: body })

  const flush = useMutation({
    mutationFn: (id: string) => queueAction('POST', `/admin/servers/${serverId}/mail/queue/${id}/flush`),
    onSuccess: () => { refetch(); setSelected(new Set()) },
  })

  const flushAll = useMutation({
    mutationFn: () => queueAction('POST', `/admin/servers/${serverId}/mail/queue/flush-all`),
    onSuccess: () => refetch(),
  })

  const hold = useMutation({
    mutationFn: (id: string) => queueAction('POST', `/admin/servers/${serverId}/mail/queue/${id}/hold`),
    onSuccess: () => refetch(),
  })

  const release = useMutation({
    mutationFn: (id: string) => queueAction('POST', `/admin/servers/${serverId}/mail/queue/${id}/release`),
    onSuccess: () => refetch(),
  })

  const del = useMutation({
    mutationFn: (id: string) => queueAction('DELETE', `/admin/servers/${serverId}/mail/queue/${id}`),
    onSuccess: () => { refetch(); setSelected(s => { const n = new Set(s); n.delete(''); return n }) },
  })

  const toggleSelect = (id: string) => setSelected(s => {
    const n = new Set(s)
    n.has(id) ? n.delete(id) : n.add(id)
    return n
  })

  const bulkDelete = async () => {
    for (const id of selected) {
      await del.mutateAsync(id)
    }
    setSelected(new Set())
    setDeleteConfirm(false)
  }

  return (
    <div className="p-8 max-w-6xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold text-gray-100">Mail Queue</h1>
          <p className="text-sm text-gray-400 mt-1">Inspect and manage the Postfix mail queue.</p>
        </div>
        <button onClick={() => refetch()} className="flex items-center gap-2 px-3 py-1.5 bg-gray-800 text-gray-300 text-xs rounded hover:bg-gray-700">
          <RefreshCw size={13} /> Refresh
        </button>
      </div>

      {/* Server selector */}
      <div className="mb-5">
        <select
          className="bg-gray-900 border border-gray-700 rounded px-3 py-2 text-sm text-gray-100 outline-none focus:border-indigo-500"
          value={serverId} onChange={e => setServerId(e.target.value)}
        >
          <option value="">Select server…</option>
          {servers.map((s: any) => (
            <option key={s.id} value={s.id}>{s.name} ({s.hostname})</option>
          ))}
        </select>
      </div>

      {!serverId ? null : (
        <>
          {/* Filters + bulk actions */}
          <div className="flex items-center gap-3 mb-4 flex-wrap">
            {['', 'active', 'deferred', 'hold'].map(q => (
              <button key={q} onClick={() => setFilter(q)}
                className={`px-3 py-1.5 text-xs rounded transition-colors ${
                  filter === q ? 'bg-indigo-600 text-white' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
                }`}>
                {q === '' ? 'All' : q.charAt(0).toUpperCase() + q.slice(1)}
              </button>
            ))}

            <div className="ml-auto flex items-center gap-2">
              {selected.size > 0 && (
                <>
                  <span className="text-xs text-gray-400">{selected.size} selected</span>
                  {!deleteConfirm ? (
                    <button onClick={() => setDeleteConfirm(true)}
                      className="flex items-center gap-1 px-3 py-1.5 bg-red-900/40 text-red-300 border border-red-800 text-xs rounded hover:bg-red-900/60">
                      <Trash2 size={12} /> Delete selected
                    </button>
                  ) : (
                    <>
                      <span className="text-xs text-red-400 flex items-center gap-1"><AlertTriangle size={12} /> Confirm delete?</span>
                      <button onClick={bulkDelete} className="px-3 py-1.5 bg-red-600 text-white text-xs rounded hover:bg-red-500">Yes, delete</button>
                      <button onClick={() => setDeleteConfirm(false)} className="px-3 py-1.5 bg-gray-800 text-gray-300 text-xs rounded hover:bg-gray-700">Cancel</button>
                    </>
                  )}
                </>
              )}
              <button onClick={() => flushAll.mutate()} disabled={flushAll.isPending}
                className="flex items-center gap-1 px-3 py-1.5 bg-indigo-600 text-white text-xs rounded hover:bg-indigo-500 disabled:opacity-50">
                <Send size={12} /> {flushAll.isPending ? 'Flushing…' : 'Flush All Deferred'}
              </button>
            </div>
          </div>

          {isLoading ? (
            <div className="text-sm text-gray-400">Loading queue…</div>
          ) : entries.length === 0 ? (
            <div className="bg-gray-900 border border-gray-800 rounded-lg px-4 py-12 text-center text-xs text-gray-500">
              Queue is empty.
            </div>
          ) : (
            <div className="bg-gray-900 border border-gray-800 rounded-lg overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-800 text-xs text-gray-500">
                    <th className="px-3 py-2.5 w-8">
                      <input type="checkbox" onChange={e => setSelected(e.target.checked ? new Set(entries.map(x => x.queue_id)) : new Set())} />
                    </th>
                    <th className="px-3 py-2.5 text-left font-medium">Queue ID</th>
                    <th className="px-3 py-2.5 text-left font-medium">From</th>
                    <th className="px-3 py-2.5 text-left font-medium">To</th>
                    <th className="px-3 py-2.5 text-left font-medium">Status</th>
                    <th className="px-3 py-2.5 text-left font-medium">Age</th>
                    <th className="px-3 py-2.5 text-left font-medium">Delay reason</th>
                    <th className="px-3 py-2.5 text-left font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {entries.map(e => (
                    <tr key={e.queue_id} className="border-b border-gray-800 last:border-0 hover:bg-gray-800/30">
                      <td className="px-3 py-2.5">
                        <input type="checkbox" checked={selected.has(e.queue_id)} onChange={() => toggleSelect(e.queue_id)} />
                      </td>
                      <td className="px-3 py-2.5 font-mono text-xs text-gray-400">{e.queue_id}</td>
                      <td className="px-3 py-2.5 text-xs text-gray-300 truncate max-w-[140px]">{e.sender}</td>
                      <td className="px-3 py-2.5 text-xs text-gray-400">{e.recipients?.join(', ')}</td>
                      <td className="px-3 py-2.5">
                        <span className={`px-2 py-0.5 rounded text-xs ${
                          e.queue_type === 'active'   ? 'bg-green-900/40 text-green-300' :
                          e.queue_type === 'deferred' ? 'bg-yellow-900/40 text-yellow-300' :
                          'bg-gray-700 text-gray-300'
                        }`}>{e.queue_type}</span>
                      </td>
                      <td className="px-3 py-2.5 text-xs text-gray-500">{formatAge(e.arrival_time)}</td>
                      <td className="px-3 py-2.5 text-xs text-gray-500 max-w-[180px] truncate" title={e.delay_reason}>
                        {e.delay_reason || '—'}
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="flex items-center gap-1">
                          <button onClick={() => flush.mutate(e.queue_id)} title="Force send"
                            className="text-indigo-400 hover:text-indigo-300 p-1 rounded hover:bg-indigo-900/20">
                            <Send size={12} />
                          </button>
                          {e.queue_type === 'hold' ? (
                            <button onClick={() => release.mutate(e.queue_id)} title="Release from hold"
                              className="text-green-400 hover:text-green-300 p-1 rounded hover:bg-green-900/20">
                              <PlayCircle size={12} />
                            </button>
                          ) : (
                            <button onClick={() => hold.mutate(e.queue_id)} title="Move to hold"
                              className="text-yellow-400 hover:text-yellow-300 p-1 rounded hover:bg-yellow-900/20">
                              <PauseCircle size={12} />
                            </button>
                          )}
                          <button onClick={() => del.mutate(e.queue_id)} title="Delete"
                            className="text-red-400 hover:text-red-300 p-1 rounded hover:bg-red-900/20">
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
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
