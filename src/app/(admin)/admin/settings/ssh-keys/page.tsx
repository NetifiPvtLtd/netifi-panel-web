'use client'
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { adminSSHKeys } from '@/lib/api'
import { Plus, Trash2, Key } from 'lucide-react'

export default function SSHKeysPage() {
  const qc = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [name, setName] = useState('')
  const [pubKey, setPubKey] = useState('')

  const { data: keys = [], isLoading } = useQuery({ queryKey: ['ssh-keys'], queryFn: () => adminSSHKeys.list().then(r => r.data) })
  const createMut = useMutation({ mutationFn: () => adminSSHKeys.create(name, pubKey), onSuccess: () => { qc.invalidateQueries({ queryKey: ['ssh-keys'] }); setName(''); setPubKey(''); setShowForm(false) } })
  const deleteMut = useMutation({ mutationFn: (id: string) => adminSSHKeys.delete(id), onSuccess: () => qc.invalidateQueries({ queryKey: ['ssh-keys'] }) })

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-semibold">SSH Keys</h1>
        <button onClick={() => setShowForm(s => !s)} className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium px-3 py-2 rounded-md"><Plus size={14} /> Add Key</button>
      </div>

      {showForm && (
        <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-6 space-y-3">
          <p className="text-sm font-semibold">Add Public Key</p>
          <div><label className="text-xs text-gray-500 block mb-1">Key Name</label>
            <input className="w-full bg-gray-950 border border-gray-700 rounded px-3 py-2 text-sm text-white" placeholder="My Laptop" value={name} onChange={e => setName(e.target.value)} />
          </div>
          <div><label className="text-xs text-gray-500 block mb-1">Public Key</label>
            <textarea className="w-full bg-gray-950 border border-gray-700 rounded px-3 py-2 text-xs text-white font-mono h-24 resize-none" placeholder="ssh-rsa AAAA..." value={pubKey} onChange={e => setPubKey(e.target.value)} />
          </div>
          {createMut.isError && <p className="text-red-400 text-xs">Invalid key or duplicate.</p>}
          <div className="flex gap-2">
            <button onClick={() => createMut.mutate()} disabled={!name || !pubKey || createMut.isPending} className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-sm px-3 py-1.5 rounded">{createMut.isPending ? 'Adding…' : 'Add'}</button>
            <button onClick={() => setShowForm(false)} className="text-gray-500 text-sm px-3 py-1.5">Cancel</button>
          </div>
        </div>
      )}

      {isLoading ? <p className="text-sm text-gray-500">Loading…</p> : keys.length === 0 ? (
        <div className="bg-gray-900 border border-gray-800 rounded-lg p-8 text-center text-gray-500 text-sm">No SSH keys added yet.</div>
      ) : (
        <div className="space-y-2">
          {keys.map((k: { id: string; name: string; fingerprint: string; created_at: string }) => (
            <div key={k.id} className="bg-gray-900 border border-gray-800 rounded-lg px-4 py-3 flex items-center gap-3">
              <Key size={16} className="text-gray-500 flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="font-medium text-sm">{k.name}</div>
                <div className="font-mono text-xs text-gray-500 truncate">{k.fingerprint}</div>
                <div className="text-xs text-gray-600">{new Date(k.created_at).toLocaleDateString()}</div>
              </div>
              <button onClick={() => deleteMut.mutate(k.id)} className="text-gray-500 hover:text-red-400 flex-shrink-0"><Trash2 size={14} /></button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
