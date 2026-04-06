'use client'
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { panelContainers } from '@/lib/api'

export default function ContainersPage() {
  const qc = useQueryClient()
  const [showNewModal, setShowNewModal] = useState(false)
  const [logsModal, setLogsModal] = useState<{ id: string; name: string } | null>(null)
  const [form, setForm] = useState({ name: '', image: '', port: '', env: '' })

  const { data: containers = [], isLoading } = useQuery({
    queryKey: ['panel-containers'],
    queryFn: () => panelContainers.list().then(r => r.data ?? []),
    refetchInterval: 15_000,
  })

  const { data: logsData } = useQuery({
    queryKey: ['container-logs', logsModal?.id],
    queryFn: () => panelContainers.logs(logsModal!.id).then(r => r.data),
    enabled: !!logsModal,
    refetchInterval: 5_000,
  })

  const createMut = useMutation({
    mutationFn: () => panelContainers.create({
      name: form.name,
      image: form.image,
      port: form.port ? Number(form.port) : undefined,
      env: form.env ? Object.fromEntries(
        form.env.split('\n').filter(Boolean).map(line => line.split('=').map(s => s.trim()))
      ) : undefined,
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['panel-containers'] })
      setShowNewModal(false)
      setForm({ name: '', image: '', port: '', env: '' })
    },
  })

  const startMut = useMutation({
    mutationFn: (id: string) => panelContainers.start(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['panel-containers'] }),
  })

  const stopMut = useMutation({
    mutationFn: (id: string) => panelContainers.stop(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['panel-containers'] }),
  })

  const deleteMut = useMutation({
    mutationFn: (id: string) => panelContainers.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['panel-containers'] }),
  })

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Containers</h1>
          <p className="text-sm text-gray-400 mt-1">Run Docker containers alongside your web applications</p>
        </div>
        <button
          onClick={() => setShowNewModal(true)}
          className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium rounded-lg transition-colors"
        >
          + New Container
        </button>
      </div>

      {isLoading ? (
        <div className="text-gray-500">Loading…</div>
      ) : containers.length === 0 ? (
        <div className="bg-gray-900 border border-gray-800 border-dashed rounded-xl p-12 text-center">
          <div className="text-4xl mb-4">📦</div>
          <h2 className="text-lg font-semibold text-white mb-2">No containers running</h2>
          <p className="text-sm text-gray-400 mb-6">Start a Docker container to run services like Redis, workers, or custom apps.</p>
          <button
            onClick={() => setShowNewModal(true)}
            className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium rounded-lg transition-colors"
          >
            Create First Container
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4">
          {containers.map((c: any) => (
            <div key={c.id} className="bg-gray-900 border border-gray-800 rounded-xl p-5">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <div className="font-semibold text-white">{c.name}</div>
                  <div className="text-xs text-gray-400 mt-0.5">{c.image}{c.port ? ` · port ${c.port}` : ''}</div>
                </div>
                <span className={`px-2 py-0.5 text-xs font-medium rounded-full shrink-0 ${
                  c.status === 'running' ? 'bg-green-900/50 text-green-400' : 'bg-red-900/50 text-red-400'
                }`}>
                  {c.status}
                </span>
              </div>

              <div className="flex gap-2 flex-wrap">
                {c.status === 'running' ? (
                  <button
                    onClick={() => stopMut.mutate(c.id)}
                    disabled={stopMut.isPending}
                    className="text-xs px-3 py-1 text-red-400 border border-red-900 hover:bg-red-900/30 rounded-md transition-colors disabled:opacity-50"
                  >
                    Stop
                  </button>
                ) : (
                  <button
                    onClick={() => startMut.mutate(c.id)}
                    disabled={startMut.isPending}
                    className="text-xs px-3 py-1 text-green-400 border border-green-900 hover:bg-green-900/30 rounded-md transition-colors disabled:opacity-50"
                  >
                    Start
                  </button>
                )}
                <button
                  onClick={() => setLogsModal({ id: c.id, name: c.name })}
                  className="text-xs px-3 py-1 text-gray-400 border border-gray-700 hover:bg-gray-800 rounded-md transition-colors"
                >
                  Logs
                </button>
                {c.status !== 'running' && (
                  <button
                    onClick={() => {
                      if (confirm(`Delete container "${c.name}"?`)) deleteMut.mutate(c.id)
                    }}
                    className="text-xs px-3 py-1 text-red-400 border border-red-900 hover:bg-red-900/30 rounded-md transition-colors"
                  >
                    Delete
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* New Container Modal */}
      {showNewModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
          <div className="bg-gray-900 border border-gray-700 rounded-xl p-6 w-full max-w-md shadow-2xl">
            <h2 className="text-lg font-semibold text-white mb-4">New Container</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">Name</label>
                <input
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-brand-500"
                  value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  placeholder="redis-cache"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">Image</label>
                <input
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white font-mono focus:outline-none focus:border-brand-500"
                  value={form.image}
                  onChange={e => setForm(f => ({ ...f, image: e.target.value }))}
                  placeholder="redis:7-alpine"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">Port (optional)</label>
                <input
                  type="number"
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-brand-500"
                  value={form.port}
                  onChange={e => setForm(f => ({ ...f, port: e.target.value }))}
                  placeholder="6379"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">Environment Variables (KEY=value, one per line)</label>
                <textarea
                  rows={4}
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-brand-500 resize-none"
                  value={form.env}
                  onChange={e => setForm(f => ({ ...f, env: e.target.value }))}
                  placeholder={"REDIS_PASSWORD=secret\nMAX_MEMORY=256mb"}
                />
              </div>
            </div>
            <div className="flex gap-3 mt-5">
              <button
                onClick={() => setShowNewModal(false)}
                className="flex-1 px-4 py-2 text-sm text-gray-400 border border-gray-700 rounded-lg hover:bg-gray-800 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => createMut.mutate()}
                disabled={!form.name || !form.image || createMut.isPending}
                className="flex-1 px-4 py-2 text-sm bg-brand-600 hover:bg-brand-700 text-white rounded-lg transition-colors disabled:opacity-50"
              >
                {createMut.isPending ? 'Starting…' : 'Start Container'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Logs Modal */}
      {logsModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
          <div className="bg-gray-900 border border-gray-700 rounded-xl w-full max-w-2xl shadow-2xl flex flex-col" style={{ maxHeight: '80vh' }}>
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-800">
              <h2 className="text-sm font-semibold text-white">Logs — {logsModal.name}</h2>
              <button
                onClick={() => setLogsModal(null)}
                className="text-gray-400 hover:text-white text-lg leading-none"
              >
                ×
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              <pre className="text-xs text-green-400 font-mono whitespace-pre-wrap leading-relaxed">
                {logsData?.logs ?? 'Loading logs…'}
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
