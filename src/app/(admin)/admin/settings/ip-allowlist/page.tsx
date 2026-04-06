'use client'
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { adminIPAllowlist } from '@/lib/api'
import { Shield, Plus, Trash2, Info } from 'lucide-react'

export default function AdminIPAllowlistPage() {
  const qc = useQueryClient()
  const [newEntry, setNewEntry] = useState('')
  const [error, setError] = useState('')

  const { data, isLoading } = useQuery({
    queryKey: ['admin-ip-allowlist'],
    queryFn: () => adminIPAllowlist.get().then(r => r.data),
  })

  const ips: string[] = data?.allowed_ips ?? []

  const saveMut = useMutation({
    mutationFn: (list: string[]) => adminIPAllowlist.set(list),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-ip-allowlist'] }),
  })

  function addEntry() {
    const entry = newEntry.trim()
    if (!entry) return
    if (ips.includes(entry)) { setError('Already in list'); return }
    setError('')
    saveMut.mutate([...ips, entry], {
      onError: () => setError('Invalid IP or CIDR format'),
      onSuccess: () => setNewEntry(''),
    })
  }

  function removeEntry(entry: string) {
    saveMut.mutate(ips.filter(ip => ip !== entry))
  }

  function clearAll() {
    saveMut.mutate([])
  }

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <div className="flex items-center gap-3 mb-2">
        <Shield size={20} className="text-indigo-400" />
        <h1 className="text-xl font-semibold">Admin Portal IP Allowlist</h1>
      </div>
      <p className="text-sm text-gray-500 mb-6">
        Restrict access to your admin account to specific IP addresses or CIDR ranges.
        Leave empty to allow access from any IP.
      </p>

      {ips.length === 0 ? (
        <div className="bg-yellow-900/20 border border-yellow-900/40 rounded-lg p-4 flex gap-3 mb-6">
          <Info size={16} className="text-yellow-400 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-yellow-300">
            No IP restriction is active. Anyone with valid credentials can log in from any IP.
            Add entries below to enable allowlist enforcement.
          </p>
        </div>
      ) : (
        <div className="bg-green-900/20 border border-green-900/40 rounded-lg p-4 flex gap-3 mb-6">
          <Shield size={16} className="text-green-400 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-green-300">
            IP allowlist is active. Only the listed addresses can access your admin account.
          </p>
        </div>
      )}

      {/* Current list */}
      {isLoading ? (
        <p className="text-sm text-gray-500">Loading…</p>
      ) : ips.length > 0 ? (
        <div className="card mb-4 divide-y divide-gray-800">
          {ips.map(ip => (
            <div key={ip} className="flex items-center justify-between px-4 py-2.5">
              <span className="font-mono text-sm">{ip}</span>
              <button
                onClick={() => removeEntry(ip)}
                disabled={saveMut.isPending}
                className="text-gray-500 hover:text-red-400 transition-colors"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
      ) : null}

      {/* Add entry */}
      <div className="flex gap-2">
        <input
          type="text"
          value={newEntry}
          onChange={e => { setNewEntry(e.target.value); setError('') }}
          onKeyDown={e => e.key === 'Enter' && addEntry()}
          placeholder="e.g. 203.0.113.5  or  10.0.0.0/24"
          className="input flex-1"
        />
        <button
          onClick={addEntry}
          disabled={saveMut.isPending || !newEntry.trim()}
          className="btn btn-primary flex-shrink-0"
        >
          <Plus size={14} /> Add
        </button>
      </div>
      {error && <p className="text-xs text-red-400 mt-1.5">{error}</p>}

      {ips.length > 0 && (
        <button
          onClick={clearAll}
          disabled={saveMut.isPending}
          className="mt-4 text-xs text-gray-500 hover:text-red-400 transition-colors"
        >
          Remove all (disable restriction)
        </button>
      )}
    </div>
  )
}
