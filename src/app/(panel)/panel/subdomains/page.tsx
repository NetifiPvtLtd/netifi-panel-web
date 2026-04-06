'use client'
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { panelSubdomains } from '@/lib/api'
import { Plus, Trash2, Globe } from 'lucide-react'

export default function SubdomainsPage() {
  const qc = useQueryClient()
  const { data, isLoading } = useQuery({
    queryKey: ['panel-subdomains'],
    queryFn: () => panelSubdomains.list().then(r => r.data),
  })

  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ subdomain: '', php_version: '8.2', web_mode: 'nginx' })
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null)

  const createMut = useMutation({
    mutationFn: () => panelSubdomains.create(form),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['panel-subdomains'] })
      setShowForm(false)
      setForm({ subdomain: '', php_version: '8.2', web_mode: 'nginx' })
    },
  })

  const deleteMut = useMutation({
    mutationFn: (id: string) => panelSubdomains.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['panel-subdomains'] })
      setDeleteConfirm(null)
    },
  })

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-semibold text-white">Subdomains</h1>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm px-4 py-2 rounded transition-colors"
        >
          <Plus size={14} /> Add Subdomain
        </button>
      </div>

      {/* Create form */}
      {showForm && (
        <div className="bg-gray-900 border border-gray-800 rounded-lg p-5 mb-6">
          <h2 className="text-sm font-medium text-white mb-4">New Subdomain</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            <div>
              <label className="block text-xs text-gray-400 mb-1.5">Subdomain prefix</label>
              <input
                type="text"
                value={form.subdomain}
                onChange={e => setForm(f => ({ ...f, subdomain: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '') }))}
                placeholder="e.g. blog"
                className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
              />
              <p className="text-xs text-gray-500 mt-1">Results in: {form.subdomain || 'prefix'}.yourdomain.com</p>
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1.5">Web server</label>
              <select
                value={form.web_mode}
                onChange={e => setForm(f => ({ ...f, web_mode: e.target.value }))}
                className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
              >
                <option value="nginx">Nginx</option>
                <option value="apache">Apache</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1.5">PHP version</label>
              <select
                value={form.php_version}
                onChange={e => setForm(f => ({ ...f, php_version: e.target.value }))}
                className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
              >
                <option value="8.3">PHP 8.3</option>
                <option value="8.2">PHP 8.2</option>
                <option value="8.1">PHP 8.1</option>
                <option value="7.4">PHP 7.4</option>
              </select>
            </div>
          </div>
          {createMut.isError && (
            <p className="text-red-400 text-xs mb-3">{(createMut.error as any)?.response?.data?.error ?? 'Failed to create subdomain'}</p>
          )}
          <div className="flex gap-3">
            <button
              onClick={() => createMut.mutate()}
              disabled={!form.subdomain || createMut.isPending}
              className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm px-4 py-2 rounded transition-colors"
            >
              {createMut.isPending ? 'Creating…' : 'Create'}
            </button>
            <button
              onClick={() => setShowForm(false)}
              className="text-gray-400 hover:text-gray-200 text-sm px-4 py-2 transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* List */}
      {isLoading ? (
        <div className="text-gray-500 text-sm">Loading…</div>
      ) : data?.length === 0 ? (
        <div className="bg-gray-900 border border-gray-800 rounded-lg p-10 text-center">
          <Globe size={28} className="text-gray-600 mx-auto mb-3" />
          <p className="text-gray-400 text-sm">No subdomains yet.</p>
          <p className="text-gray-600 text-xs mt-1">Add a subdomain to create a separate web root.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {data?.map((sub: any) => (
            <div key={sub.id} className="bg-gray-900 border border-gray-800 rounded-lg px-4 py-3 flex items-center gap-3">
              <Globe size={16} className="text-indigo-400 flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-white truncate">{sub.subdomain}</div>
                <div className="text-xs text-gray-500 mt-0.5">{sub.root_path} · PHP {sub.php_version} · {sub.web_mode}</div>
              </div>
              <span className={`text-xs px-2 py-0.5 rounded-full ${
                sub.status === 'active' ? 'bg-green-900 text-green-300' : 'bg-yellow-900 text-yellow-300'
              }`}>{sub.status}</span>
              <button
                onClick={() => setDeleteConfirm(sub.id)}
                className="text-gray-600 hover:text-red-400 transition-colors p-1 rounded"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Delete confirmation modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
          <div className="bg-gray-900 border border-gray-800 rounded-lg p-6 w-80">
            <h3 className="text-white font-medium mb-2">Delete subdomain?</h3>
            <p className="text-gray-400 text-sm mb-5">This will remove the vhost and webroot. This cannot be undone.</p>
            <div className="flex gap-3 justify-end">
              <button onClick={() => setDeleteConfirm(null)} className="text-gray-400 hover:text-gray-200 text-sm px-3 py-1.5">Cancel</button>
              <button
                onClick={() => deleteMut.mutate(deleteConfirm)}
                disabled={deleteMut.isPending}
                className="bg-red-700 hover:bg-red-600 text-white text-sm px-4 py-1.5 rounded"
              >
                {deleteMut.isPending ? 'Deleting…' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
