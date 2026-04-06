'use client'
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { adminResellers } from '@/lib/api'

export default function ResellersPage() {
  const qc = useQueryClient()
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState({ company_name: '', domain_limit: '', server_limit: '', disk_quota_gb: '' })

  const { data: resellers = [], isLoading } = useQuery({
    queryKey: ['admin-resellers'],
    queryFn: () => adminResellers.list().then(r => r.data ?? []),
  })

  const createMut = useMutation({
    mutationFn: () => adminResellers.create({
      company_name: form.company_name,
      domain_limit: form.domain_limit ? Number(form.domain_limit) : null,
      server_limit: form.server_limit ? Number(form.server_limit) : null,
      disk_quota_gb: form.disk_quota_gb ? Number(form.disk_quota_gb) : null,
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-resellers'] })
      setShowModal(false)
      setForm({ company_name: '', domain_limit: '', server_limit: '', disk_quota_gb: '' })
    },
  })

  const deleteMut = useMutation({
    mutationFn: (id: string) => adminResellers.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-resellers'] }),
  })

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Resellers</h1>
          <p className="text-sm text-gray-400 mt-1">Manage reseller accounts and their resource limits</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium rounded-lg transition-colors"
        >
          + Add Reseller
        </button>
      </div>

      <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
        {isLoading ? (
          <div className="p-8 text-center text-gray-500">Loading…</div>
        ) : resellers.length === 0 ? (
          <div className="p-12 text-center text-gray-500">No resellers yet. Add your first reseller.</div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-800">
                <th className="text-left px-6 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Company</th>
                <th className="text-left px-6 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Domains</th>
                <th className="text-left px-6 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Servers</th>
                <th className="text-left px-6 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Disk Quota</th>
                <th className="px-6 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800">
              {resellers.map((r: any) => (
                <tr key={r.id} className="hover:bg-gray-800/50 transition-colors">
                  <td className="px-6 py-4 font-medium text-white">{r.company_name}</td>
                  <td className="px-6 py-4 text-gray-300">
                    {r.domain_count ?? 0} / {r.domain_limit ?? '∞'}
                  </td>
                  <td className="px-6 py-4 text-gray-300">
                    {r.server_count ?? 0} / {r.server_limit ?? '∞'}
                  </td>
                  <td className="px-6 py-4 text-gray-300">
                    {r.disk_quota_gb ? `${r.disk_quota_gb} GB` : 'Unlimited'}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button
                      onClick={() => deleteMut.mutate(r.id)}
                      className="text-xs px-3 py-1 text-red-400 border border-red-900 hover:bg-red-900/30 rounded-md transition-colors"
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
          <div className="bg-gray-900 border border-gray-700 rounded-xl p-6 w-full max-w-md shadow-2xl">
            <h2 className="text-lg font-semibold text-white mb-4">Add Reseller</h2>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">Company Name</label>
                <input
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-brand-500"
                  value={form.company_name}
                  onChange={e => setForm(f => ({ ...f, company_name: e.target.value }))}
                  placeholder="Acme Hosting"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">Domain Limit</label>
                  <input
                    type="number"
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-brand-500"
                    value={form.domain_limit}
                    onChange={e => setForm(f => ({ ...f, domain_limit: e.target.value }))}
                    placeholder="10"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">Server Limit</label>
                  <input
                    type="number"
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-brand-500"
                    value={form.server_limit}
                    onChange={e => setForm(f => ({ ...f, server_limit: e.target.value }))}
                    placeholder="3"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">Disk Quota (GB)</label>
                <input
                  type="number"
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-brand-500"
                  value={form.disk_quota_gb}
                  onChange={e => setForm(f => ({ ...f, disk_quota_gb: e.target.value }))}
                  placeholder="100"
                />
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowModal(false)}
                className="flex-1 px-4 py-2 text-sm text-gray-400 border border-gray-700 rounded-lg hover:bg-gray-800 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => createMut.mutate()}
                disabled={!form.company_name || createMut.isPending}
                className="flex-1 px-4 py-2 text-sm bg-brand-600 hover:bg-brand-700 text-white rounded-lg transition-colors disabled:opacity-50"
              >
                {createMut.isPending ? 'Creating…' : 'Create Reseller'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
