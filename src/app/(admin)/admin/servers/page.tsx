'use client'
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { servers } from '@/lib/api'
import { Plus, Trash2, RefreshCw } from 'lucide-react'

export default function ServersPage() {
  const qc = useQueryClient()
  const { data, isLoading } = useQuery({
    queryKey: ['servers'],
    queryFn: () => servers.list().then(r => r.data),
    refetchInterval: 30000,
  })

  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ name: '', hostname: '', ip_address: '', agent_port: 8181 })
  const [newApiKey, setNewApiKey] = useState<string | null>(null)

  const createMut = useMutation({
    mutationFn: () => servers.create(form),
    onSuccess: ({ data }) => {
      qc.invalidateQueries({ queryKey: ['servers'] })
      setNewApiKey(data.api_key)
      setShowForm(false)
      setForm({ name: '', hostname: '', ip_address: '', agent_port: 8181 })
    },
  })

  const deleteMut = useMutation({
    mutationFn: (id: string) => servers.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['servers'] }),
  })

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-semibold text-white">Servers</h1>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 bg-brand-600 hover:bg-brand-700 text-white text-sm px-4 py-2 rounded transition-colors"
        >
          <Plus size={14} /> Add Server
        </button>
      </div>

      {/* One-time API key display */}
      {newApiKey && (
        <div className="mb-6 bg-yellow-950 border border-yellow-700 rounded-lg p-4">
          <p className="text-yellow-300 text-sm font-medium mb-1">Agent API Key — copy now, shown once</p>
          <code className="text-yellow-100 text-xs break-all">{newApiKey}</code>
          <p className="text-yellow-500 text-xs mt-2">Set AGENT_HMAC_SECRET={newApiKey} on the agent server.</p>
          <button onClick={() => setNewApiKey(null)} className="text-yellow-400 text-xs mt-2 hover:underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Add server form */}
      {showForm && (
        <div className="mb-6 bg-gray-900 border border-gray-800 rounded-lg p-5">
          <h2 className="text-sm font-medium text-gray-300 mb-4">Add Server</h2>
          <div className="grid grid-cols-2 gap-4">
            {[
              { key: 'name', label: 'Name', placeholder: 'prod-us-1' },
              { key: 'hostname', label: 'Hostname', placeholder: 'server.example.com' },
              { key: 'ip_address', label: 'IP Address', placeholder: '1.2.3.4' },
            ].map(f => (
              <div key={f.key}>
                <label className="block text-xs text-gray-500 mb-1">{f.label}</label>
                <input
                  className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white"
                  placeholder={f.placeholder}
                  value={(form as any)[f.key]}
                  onChange={e => setForm(p => ({ ...p, [f.key]: e.target.value }))}
                />
              </div>
            ))}
            <div>
              <label className="block text-xs text-gray-500 mb-1">Agent Port</label>
              <input
                type="number"
                className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white"
                value={form.agent_port}
                onChange={e => setForm(p => ({ ...p, agent_port: Number(e.target.value) }))}
              />
            </div>
          </div>
          <div className="flex gap-3 mt-4">
            <button
              onClick={() => createMut.mutate()}
              disabled={createMut.isPending}
              className="bg-brand-600 hover:bg-brand-700 text-white text-sm px-4 py-2 rounded"
            >
              {createMut.isPending ? 'Creating…' : 'Create'}
            </button>
            <button onClick={() => setShowForm(false)} className="text-gray-400 text-sm px-4 py-2">
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Server list */}
      <div className="bg-gray-900 border border-gray-800 rounded-lg overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-800 text-gray-500 text-xs">
              <th className="text-left px-5 py-3">Name</th>
              <th className="text-left px-5 py-3">Hostname / IP</th>
              <th className="text-left px-5 py-3">Status</th>
              <th className="text-left px-5 py-3">MySQL</th>
              <th className="text-left px-5 py-3">PostgreSQL</th>
              <th className="px-5 py-3" />
            </tr>
          </thead>
          <tbody>
            {isLoading && (
              <tr><td colSpan={6} className="px-5 py-8 text-center text-gray-600">Loading…</td></tr>
            )}
            {data?.map((srv: any) => (
              <tr key={srv.id} className="border-b border-gray-800/50 hover:bg-gray-800/30">
                <td className="px-5 py-3 text-gray-200 font-medium">{srv.name}</td>
                <td className="px-5 py-3 text-gray-400">{srv.hostname}<br/><span className="text-xs">{srv.ip_address}</span></td>
                <td className="px-5 py-3">
                  <StatusDot status={srv.status} />
                </td>
                <td className="px-5 py-3 text-gray-400">{srv.mysql_available ? srv.mysql_version : '–'}</td>
                <td className="px-5 py-3 text-gray-400">{srv.postgresql_available ? srv.postgresql_version : '–'}</td>
                <td className="px-5 py-3 text-right">
                  <button
                    onClick={() => { if (confirm(`Delete server ${srv.name}?`)) deleteMut.mutate(srv.id) }}
                    className="text-gray-600 hover:text-red-400 transition-colors"
                  >
                    <Trash2 size={14} />
                  </button>
                </td>
              </tr>
            ))}
            {!isLoading && !data?.length && (
              <tr><td colSpan={6} className="px-5 py-8 text-center text-gray-600">No servers. Add one above.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function StatusDot({ status }: { status: string }) {
  const colors: Record<string, string> = {
    online: 'text-green-400', offline: 'text-red-400', unknown: 'text-gray-500',
    provisioning: 'text-blue-400', deleting: 'text-yellow-400',
  }
  return <span className={`text-xs ${colors[status] ?? 'text-gray-500'}`}>● {status}</span>
}
