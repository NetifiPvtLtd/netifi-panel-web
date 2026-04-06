'use client'
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { panelDatabases } from '@/lib/api'
import { useRouter } from 'next/navigation'
import { Plus, Trash2, Terminal } from 'lucide-react'

export default function PanelDatabasesPage() {
  const router = useRouter()
  const qc = useQueryClient()
  const { data, isLoading } = useQuery({
    queryKey: ['panel-databases'],
    queryFn: () => panelDatabases.list().then(r => r.data),
  })

  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ db_name: '', db_type: 'mysql' })

  const createMut = useMutation({
    mutationFn: () => panelDatabases.create(form),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['panel-databases'] }); setShowForm(false) },
  })

  const deleteMut = useMutation({
    mutationFn: (id: string) => panelDatabases.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['panel-databases'] }),
  })

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-semibold text-white">Databases</h1>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 bg-brand-600 hover:bg-brand-700 text-white text-sm px-4 py-2 rounded"
        >
          <Plus size={14} /> Create Database
        </button>
      </div>

      {showForm && (
        <div className="mb-6 bg-gray-900 border border-gray-800 rounded-lg p-5">
          <h2 className="text-sm font-medium text-gray-300 mb-4">New Database</h2>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-gray-500 mb-1">Database Name</label>
              <input
                className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white"
                placeholder="mydb"
                value={form.db_name}
                onChange={e => setForm(p => ({ ...p, db_name: e.target.value }))}
              />
              <p className="text-xs text-gray-600 mt-1">Physical name: panel_user_mydb</p>
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Engine</label>
              <select
                className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white"
                value={form.db_type}
                onChange={e => setForm(p => ({ ...p, db_type: e.target.value }))}
              >
                <option value="mysql">MySQL 8.0</option>
                <option value="postgresql">PostgreSQL 15</option>
              </select>
            </div>
          </div>
          <div className="flex gap-3 mt-4">
            <button
              onClick={() => createMut.mutate()}
              disabled={createMut.isPending || !form.db_name}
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
              <th className="text-left px-5 py-3">Name</th>
              <th className="text-left px-5 py-3">Engine</th>
              <th className="text-left px-5 py-3">Physical Name</th>
              <th className="text-left px-5 py-3">Status</th>
              <th className="text-left px-5 py-3">Size</th>
              <th className="px-5 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {isLoading && <tr><td colSpan={6} className="px-5 py-8 text-center text-gray-600">Loading…</td></tr>}
            {data?.map((db: any) => (
              <tr key={db.id} className="border-b border-gray-800/50">
                <td className="px-5 py-3 text-gray-200 font-medium">{db.db_name}</td>
                <td className="px-5 py-3">
                  <span className={`text-xs px-2 py-0.5 rounded ${
                    db.db_type === 'mysql' ? 'bg-orange-950 text-orange-300' : 'bg-blue-950 text-blue-300'
                  }`}>
                    {db.db_type === 'mysql' ? 'MySQL' : 'PostgreSQL'}
                  </span>
                </td>
                <td className="px-5 py-3 text-gray-500 font-mono text-xs">{db.physical_name}</td>
                <td className="px-5 py-3">
                  <span className={`text-xs ${db.status === 'active' ? 'text-green-400' : 'text-gray-500'}`}>
                    {db.status}
                  </span>
                </td>
                <td className="px-5 py-3 text-gray-400">{db.size_mb ? `${db.size_mb} MB` : '–'}</td>
                <td className="px-5 py-3 text-right flex items-center justify-end gap-3">
                  {db.status === 'active' && (
                    <button
                      onClick={() => router.push(`/panel/databases/${db.id}/query`)}
                      className="text-gray-500 hover:text-brand-400 transition-colors"
                      title="Query Runner"
                    >
                      <Terminal size={14} />
                    </button>
                  )}
                  <button
                    onClick={() => { if (confirm(`Drop database ${db.db_name}? This is irreversible.`)) deleteMut.mutate(db.id) }}
                    className="text-gray-600 hover:text-red-400 transition-colors"
                    title="Delete"
                  >
                    <Trash2 size={14} />
                  </button>
                </td>
              </tr>
            ))}
            {!isLoading && !data?.length && (
              <tr><td colSpan={6} className="px-5 py-8 text-center text-gray-600">No databases yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
