'use client'
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { domains, servers } from '@/lib/api'
import { Plus, Pause, Trash2 } from 'lucide-react'

export default function DomainsPage() {
  const qc = useQueryClient()
  const { data, isLoading } = useQuery({
    queryKey: ['domains'],
    queryFn: () => domains.list().then(r => r.data),
  })
  const { data: serverList } = useQuery({
    queryKey: ['servers'],
    queryFn: () => servers.list().then(r => r.data),
  })

  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({
    server_id: '', domain_name: '', web_mode: 'hybrid', php_version: '8.2',
  })

  const createMut = useMutation({
    mutationFn: () => domains.create(form),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['domains'] }); setShowForm(false) },
  })
  const suspendMut = useMutation({
    mutationFn: (id: string) => domains.suspend(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['domains'] }),
  })
  const deleteMut = useMutation({
    mutationFn: (id: string) => domains.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['domains'] }),
  })

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-semibold text-white">Domains</h1>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 bg-brand-600 hover:bg-brand-700 text-white text-sm px-4 py-2 rounded"
        >
          <Plus size={14} /> Add Domain
        </button>
      </div>

      {showForm && (
        <div className="mb-6 bg-gray-900 border border-gray-800 rounded-lg p-5">
          <h2 className="text-sm font-medium text-gray-300 mb-4">Add Domain</h2>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-gray-500 mb-1">Server</label>
              <select
                className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white"
                value={form.server_id}
                onChange={e => setForm(p => ({ ...p, server_id: e.target.value }))}
              >
                <option value="">Select server…</option>
                {serverList?.map((s: any) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Domain Name</label>
              <input
                className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white"
                placeholder="example.com"
                value={form.domain_name}
                onChange={e => setForm(p => ({ ...p, domain_name: e.target.value }))}
              />
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Web Mode</label>
              <select
                className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white"
                value={form.web_mode}
                onChange={e => setForm(p => ({ ...p, web_mode: e.target.value }))}
              >
                <option value="hybrid">Hybrid (Nginx + Apache)</option>
                <option value="nginx">Nginx only</option>
                <option value="apache">Apache only</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">PHP Version</label>
              <select
                className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white"
                value={form.php_version}
                onChange={e => setForm(p => ({ ...p, php_version: e.target.value }))}
              >
                {['8.3','8.2','8.1','8.0','7.4'].map(v => (
                  <option key={v} value={v}>{v}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex gap-3 mt-4">
            <button
              onClick={() => createMut.mutate()}
              disabled={createMut.isPending || !form.server_id || !form.domain_name}
              className="bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white text-sm px-4 py-2 rounded"
            >
              {createMut.isPending ? 'Creating…' : 'Create'}
            </button>
            <button onClick={() => setShowForm(false)} className="text-gray-400 text-sm px-4 py-2">Cancel</button>
          </div>
        </div>
      )}

      <div className="bg-gray-900 border border-gray-800 rounded-lg overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-800 text-gray-500 text-xs">
              <th className="text-left px-5 py-3">Domain</th>
              <th className="text-left px-5 py-3">Status</th>
              <th className="text-left px-5 py-3">PHP</th>
              <th className="text-left px-5 py-3">Web Mode</th>
              <th className="px-5 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {isLoading && <tr><td colSpan={5} className="px-5 py-8 text-center text-gray-600">Loading…</td></tr>}
            {data?.map((d: any) => (
              <tr key={d.id} className="border-b border-gray-800/50 hover:bg-gray-800/30">
                <td className="px-5 py-3 text-gray-200 font-medium">{d.domain_name}</td>
                <td className="px-5 py-3">
                  <span className={`text-xs px-2 py-0.5 rounded-full ${
                    d.status === 'active' ? 'bg-green-900 text-green-300' :
                    d.status === 'suspended' ? 'bg-yellow-900 text-yellow-300' :
                    'bg-gray-800 text-gray-400'}`}>
                    {d.status}
                  </span>
                </td>
                <td className="px-5 py-3 text-gray-400">{d.php_version}</td>
                <td className="px-5 py-3 text-gray-400">{d.web_mode}</td>
                <td className="px-5 py-3 text-right flex items-center justify-end gap-3">
                  {d.status === 'active' && (
                    <button
                      onClick={() => suspendMut.mutate(d.id)}
                      className="text-gray-500 hover:text-yellow-400"
                      title="Suspend"
                    >
                      <Pause size={14} />
                    </button>
                  )}
                  <button
                    onClick={() => { if (confirm(`Delete ${d.domain_name}?`)) deleteMut.mutate(d.id) }}
                    className="text-gray-500 hover:text-red-400"
                    title="Delete"
                  >
                    <Trash2 size={14} />
                  </button>
                </td>
              </tr>
            ))}
            {!isLoading && !data?.length && (
              <tr><td colSpan={5} className="px-5 py-8 text-center text-gray-600">No domains yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
