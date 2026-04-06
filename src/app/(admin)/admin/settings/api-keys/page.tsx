'use client'
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { adminAPIKeys } from '@/lib/api'
import { Key, Plus, Trash2, Copy, Check } from 'lucide-react'

const ALL_SCOPES = ['servers:read', 'servers:write', 'domains:read', 'domains:write', 'users:read', 'audit:read']

export default function APIKeysPage() {
  const qc = useQueryClient()
  const [showCreate, setShowCreate] = useState(false)
  const [name, setName] = useState('')
  const [scopes, setScopes] = useState<string[]>([])
  const [newKey, setNewKey] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  const { data: keys = [] } = useQuery({
    queryKey: ['admin-api-keys'],
    queryFn: () => adminAPIKeys.list().then(r => r.data ?? []),
  })

  const create = useMutation({
    mutationFn: () => adminAPIKeys.create({ name, scopes }),
    onSuccess: (r) => {
      setNewKey(r.data.key)
      setName(''); setScopes([]); setShowCreate(false)
      qc.invalidateQueries({ queryKey: ['admin-api-keys'] })
    },
  })

  const revoke = useMutation({
    mutationFn: (id: string) => adminAPIKeys.revoke(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-api-keys'] }),
  })

  function copyKey() {
    if (newKey) { navigator.clipboard.writeText(newKey); setCopied(true); setTimeout(() => setCopied(false), 2000) }
  }

  function toggleScope(s: string) {
    setScopes(prev => prev.includes(s) ? prev.filter(x => x !== s) : [...prev, s])
  }

  return (
    <div className="p-6 max-w-3xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-lg font-semibold" style={{ color: 'var(--nc-text)' }}>API Keys</h1>
          <p className="text-xs mt-0.5" style={{ color: 'var(--nc-text-3)' }}>Bearer tokens for external automation and CLI access</p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium bg-indigo-600 text-white hover:bg-indigo-700"
        >
          <Plus size={13} /> New Key
        </button>
      </div>

      {newKey && (
        <div className="mb-4 p-4 rounded-lg border border-yellow-600/40 bg-yellow-900/20">
          <p className="text-xs font-medium text-yellow-400 mb-2">Copy your API key now — it won't be shown again.</p>
          <div className="flex items-center gap-2">
            <code className="flex-1 text-xs font-mono bg-gray-900 px-3 py-2 rounded truncate text-green-400">{newKey}</code>
            <button onClick={copyKey} className="p-2 rounded bg-gray-700 hover:bg-gray-600 text-gray-200">
              {copied ? <Check size={14} /> : <Copy size={14} />}
            </button>
          </div>
          <button onClick={() => setNewKey(null)} className="mt-2 text-xs text-gray-500 hover:text-gray-300">Dismiss</button>
        </div>
      )}

      {showCreate && (
        <div className="mb-4 p-4 rounded-lg border" style={{ background: 'var(--nc-bg-card)', borderColor: 'var(--nc-border)' }}>
          <p className="text-sm font-medium mb-3" style={{ color: 'var(--nc-text)' }}>Create API Key</p>
          <div className="space-y-3">
            <div>
              <label className="block text-xs mb-1" style={{ color: 'var(--nc-text-3)' }}>Name</label>
              <input
                value={name} onChange={e => setName(e.target.value)}
                placeholder="e.g. CI/CD pipeline"
                className="w-full px-3 py-2 rounded text-xs border outline-none"
                style={{ background: 'var(--nc-bg)', borderColor: 'var(--nc-border)', color: 'var(--nc-text)' }}
              />
            </div>
            <div>
              <label className="block text-xs mb-2" style={{ color: 'var(--nc-text-3)' }}>Scopes</label>
              <div className="flex flex-wrap gap-2">
                {ALL_SCOPES.map(s => (
                  <button
                    key={s}
                    onClick={() => toggleScope(s)}
                    className="px-2 py-0.5 rounded text-xs border transition-colors"
                    style={{
                      background: scopes.includes(s) ? 'rgba(99,102,241,0.15)' : 'var(--nc-bg)',
                      borderColor: scopes.includes(s) ? '#6366f1' : 'var(--nc-border)',
                      color: scopes.includes(s) ? '#818cf8' : 'var(--nc-text-3)',
                    }}
                  >{s}</button>
                ))}
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => create.mutate()}
                disabled={!name || scopes.length === 0 || create.isPending}
                className="px-3 py-1.5 rounded text-xs font-medium bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                {create.isPending ? 'Creating…' : 'Create'}
              </button>
              <button onClick={() => setShowCreate(false)} className="px-3 py-1.5 rounded text-xs" style={{ color: 'var(--nc-text-3)' }}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="rounded-lg border overflow-hidden" style={{ borderColor: 'var(--nc-border)' }}>
        <table className="w-full text-xs">
          <thead>
            <tr style={{ background: 'var(--nc-bg-card)', borderBottom: '1px solid var(--nc-border)' }}>
              <th className="px-4 py-2.5 text-left font-medium" style={{ color: 'var(--nc-text-3)' }}>Name</th>
              <th className="px-4 py-2.5 text-left font-medium" style={{ color: 'var(--nc-text-3)' }}>Prefix</th>
              <th className="px-4 py-2.5 text-left font-medium" style={{ color: 'var(--nc-text-3)' }}>Scopes</th>
              <th className="px-4 py-2.5 text-left font-medium" style={{ color: 'var(--nc-text-3)' }}>Created</th>
              <th className="px-4 py-2.5" />
            </tr>
          </thead>
          <tbody>
            {keys.length === 0 ? (
              <tr><td colSpan={5} className="px-4 py-8 text-center" style={{ color: 'var(--nc-text-3)' }}>
                <Key size={24} className="mx-auto mb-2 opacity-30" />No API keys yet
              </td></tr>
            ) : keys.map((k: any) => (
              <tr key={k.id} style={{ borderBottom: '1px solid var(--nc-border)' }}>
                <td className="px-4 py-3 font-medium" style={{ color: 'var(--nc-text)' }}>{k.name}</td>
                <td className="px-4 py-3 font-mono" style={{ color: 'var(--nc-text-2)' }}>{k.key_prefix}…</td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-1">
                    {(k.scopes ?? []).map((s: string) => (
                      <span key={s} className="px-1.5 py-0.5 rounded text-[10px] bg-indigo-900/30 text-indigo-400">{s}</span>
                    ))}
                  </div>
                </td>
                <td className="px-4 py-3" style={{ color: 'var(--nc-text-3)' }}>{new Date(k.created_at).toLocaleDateString()}</td>
                <td className="px-4 py-3 text-right">
                  <button
                    onClick={() => revoke.mutate(k.id)}
                    className="p-1.5 rounded hover:bg-red-900/30 text-gray-500 hover:text-red-400"
                    title="Revoke"
                  ><Trash2 size={13} /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
