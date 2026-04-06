'use client'
import { useState } from 'react'
import { useParams } from 'next/navigation'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { adminParked, domains } from '@/lib/api'
import { Plus, Trash2, Globe } from 'lucide-react'

export default function ParkedDomainsPage() {
  const { id: domainId } = useParams<{ id: string }>()
  const qc = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [parkedName, setParkedName] = useState('')

  const { data: domain } = useQuery({
    queryKey: ['domain', domainId],
    queryFn: () => domains.get(domainId).then(r => r.data),
  })

  const { data: list = [], isLoading } = useQuery({
    queryKey: ['parked', domainId],
    queryFn: () => adminParked.list(domainId).then(r => r.data),
  })

  const createMut = useMutation({
    mutationFn: () => adminParked.create(domainId, parkedName.trim()),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['parked', domainId] })
      setParkedName('')
      setShowForm(false)
    },
  })

  const deleteMut = useMutation({
    mutationFn: (parkedId: string) => adminParked.delete(domainId, parkedId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['parked', domainId] }),
  })

  const statusColor: Record<string, string> = {
    active: 'bg-emerald-950 text-emerald-400',
    pending: 'bg-indigo-950 text-indigo-300',
    error: 'bg-red-950 text-red-400',
    deleting: 'bg-yellow-950 text-yellow-400',
  }

  return (
    <div className="p-6 max-w-3xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold">Parked Domains</h1>
          {domain && <p className="text-sm text-gray-500 mt-1">{domain.domain_name}</p>}
        </div>
        <button
          onClick={() => setShowForm(s => !s)}
          className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium px-3 py-2 rounded-md"
        >
          <Plus size={14} /> Add Parked Domain
        </button>
      </div>

      {showForm && (
        <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-6">
          <p className="text-sm font-semibold mb-3">Park a domain name</p>
          <p className="text-xs text-gray-500 mb-3">
            A parked domain shares the same web root as <strong>{domain?.domain_name}</strong>. The domain must already point to this server via DNS.
          </p>
          <div className="flex gap-2">
            <input
              className="flex-1 bg-gray-950 border border-gray-700 rounded-md px-3 py-2 text-sm text-white placeholder-gray-600"
              placeholder="alias.com"
              value={parkedName}
              onChange={e => setParkedName(e.target.value)}
            />
            <button
              onClick={() => createMut.mutate()}
              disabled={!parkedName.trim() || createMut.isPending}
              className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-sm px-4 py-2 rounded-md"
            >
              {createMut.isPending ? 'Adding…' : 'Add'}
            </button>
            <button
              onClick={() => setShowForm(false)}
              className="text-sm text-gray-500 hover:text-white px-3 py-2"
            >
              Cancel
            </button>
          </div>
          {createMut.isError && (
            <p className="text-red-400 text-xs mt-2">Failed to add parked domain.</p>
          )}
        </div>
      )}

      {isLoading ? (
        <p className="text-sm text-gray-500">Loading…</p>
      ) : list.length === 0 ? (
        <div className="bg-gray-900 border border-gray-800 rounded-lg p-8 text-center text-gray-500 text-sm">
          No parked domains yet. Add one to alias another domain to this site.
        </div>
      ) : (
        <div className="bg-gray-900 border border-gray-800 rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-800 text-xs text-gray-500 uppercase tracking-wide">
                <th className="text-left px-4 py-3">Domain</th>
                <th className="text-left px-4 py-3">Status</th>
                <th className="text-left px-4 py-3">Created</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {list.map((pd: { id: string; parked_name: string; status: string; created_at: string }) => (
                <tr key={pd.id} className="border-b border-gray-800/60 last:border-0 hover:bg-gray-800/30">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <Globe size={14} className="text-gray-500" />
                      <span className="font-mono font-medium text-white">{pd.parked_name}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${statusColor[pd.status] ?? 'bg-gray-800 text-gray-400'}`}>
                      {pd.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-400 text-xs">
                    {new Date(pd.created_at).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => deleteMut.mutate(pd.id)}
                      disabled={deleteMut.isPending}
                      className="text-gray-500 hover:text-red-400 disabled:opacity-40"
                      title="Remove"
                    >
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
