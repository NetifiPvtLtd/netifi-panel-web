'use client'
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { panelApi } from '@/lib/api'

type SSHKey = {
  id: string
  label: string
  key_type: string
  key_fingerprint: string
  created_at: string
  last_used_at: string | null
}

type SSHStatus = {
  enabled: boolean
  ssh_user: string
  ssh_host: string
  ssh_command: string
  keys: SSHKey[]
}

const sshApi = {
  get:     ()                          => panelApi.get('/ssh'),
  enable:  ()                          => panelApi.post('/ssh/enable'),
  disable: ()                          => panelApi.post('/ssh/disable'),
  addKey:  (label: string, key: string) => panelApi.post('/ssh/keys', { label, public_key: key }),
  deleteKey: (id: string)              => panelApi.delete(`/ssh/keys/${id}`),
}

export default function SSHPage() {
  const qc = useQueryClient()
  const [showAdd, setShowAdd]   = useState(false)
  const [label, setLabel]       = useState('')
  const [pubKey, setPubKey]     = useState('')
  const [keyError, setKeyError] = useState('')

  const { data, isLoading } = useQuery<SSHStatus>({
    queryKey: ['panel-ssh'],
    queryFn: () => sshApi.get().then(r => r.data),
  })

  const toggleSSH = useMutation({
    mutationFn: () => data?.enabled ? sshApi.disable() : sshApi.enable(),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['panel-ssh'] }),
  })

  const addKey = useMutation({
    mutationFn: () => sshApi.addKey(label, pubKey),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['panel-ssh'] })
      setShowAdd(false)
      setLabel('')
      setPubKey('')
      setKeyError('')
    },
    onError: (e: any) => setKeyError(e?.response?.data || 'Invalid key'),
  })

  const deleteKey = useMutation({
    mutationFn: (id: string) => sshApi.deleteKey(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['panel-ssh'] }),
  })

  if (isLoading) return <div className="p-8 text-gray-400 text-sm">Loading…</div>

  return (
    <div className="p-8 max-w-2xl">
      <div className="mb-8">
        <h1 className="text-xl font-semibold text-gray-100">SSH Access</h1>
        <p className="text-sm text-gray-400 mt-1">
          Connect to your site files via terminal. Key-only — no passwords.
        </p>
      </div>

      {/* Enable / disable card */}
      <div className="bg-gray-900 border border-gray-800 rounded-lg p-5 mb-6">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm font-medium text-gray-100">SSH Shell Access</div>
            <div className="text-xs text-gray-400 mt-1">
              {data?.enabled
                ? 'SSH is active. Add your public key below to connect.'
                : 'Enable to get restricted shell access to your webroot.'}
            </div>
          </div>
          <button
            onClick={() => toggleSSH.mutate()}
            disabled={toggleSSH.isPending}
            className={`px-4 py-1.5 rounded text-xs font-medium transition-colors ${
              data?.enabled
                ? 'bg-red-900/40 text-red-300 border border-red-800 hover:bg-red-900/60'
                : 'bg-indigo-600 text-white hover:bg-indigo-500'
            }`}
          >
            {toggleSSH.isPending ? '…' : data?.enabled ? 'Disable SSH' : 'Enable SSH'}
          </button>
        </div>

        {data?.enabled && (
          <div className="mt-4 bg-gray-950 rounded p-3 border border-gray-800">
            <div className="text-xs text-gray-400 mb-1">Connect with:</div>
            <code className="text-xs text-green-400 font-mono">{data.ssh_command}</code>
            <div className="mt-3 text-xs text-gray-500 space-y-0.5">
              <div>✓ Restricted to your webroot only</div>
              <div>✓ Cannot install packages or change system files</div>
              <div>✓ Available tools: git, php, composer, wp-cli, node, npm</div>
            </div>
          </div>
        )}
      </div>

      {/* SSH Keys */}
      {data?.enabled && (
        <div className="bg-gray-900 border border-gray-800 rounded-lg overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-gray-800">
            <span className="text-sm font-medium text-gray-100">SSH Keys</span>
            <button
              onClick={() => setShowAdd(v => !v)}
              className="text-xs text-indigo-400 hover:text-indigo-300"
            >
              + Add Key
            </button>
          </div>

          {/* Add key form */}
          {showAdd && (
            <div className="p-4 border-b border-gray-800 bg-gray-950/50">
              <div className="mb-3">
                <label className="block text-xs text-gray-400 mb-1">Label (optional)</label>
                <input
                  className="w-full bg-gray-900 border border-gray-700 rounded px-3 py-1.5 text-sm text-gray-100 outline-none focus:border-indigo-500"
                  placeholder="e.g. MacBook Pro"
                  value={label}
                  onChange={e => setLabel(e.target.value)}
                />
              </div>
              <div className="mb-3">
                <label className="block text-xs text-gray-400 mb-1">Public Key</label>
                <textarea
                  className="w-full bg-gray-900 border border-gray-700 rounded px-3 py-2 text-xs text-gray-100 font-mono outline-none focus:border-indigo-500 resize-none"
                  rows={3}
                  placeholder="ssh-ed25519 AAAA... or ssh-rsa AAAA..."
                  value={pubKey}
                  onChange={e => { setPubKey(e.target.value); setKeyError('') }}
                />
                {keyError && <p className="text-xs text-red-400 mt-1">{keyError}</p>}
                <p className="text-xs text-gray-500 mt-1">
                  Paste the contents of your <code className="text-gray-400">~/.ssh/id_ed25519.pub</code> or <code className="text-gray-400">id_rsa.pub</code>
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => addKey.mutate()}
                  disabled={!pubKey.trim() || addKey.isPending}
                  className="px-3 py-1.5 bg-indigo-600 text-white text-xs rounded hover:bg-indigo-500 disabled:opacity-50"
                >
                  {addKey.isPending ? 'Adding…' : 'Add Key'}
                </button>
                <button
                  onClick={() => { setShowAdd(false); setKeyError('') }}
                  className="px-3 py-1.5 bg-gray-800 text-gray-300 text-xs rounded hover:bg-gray-700"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {/* Key list */}
          {(!data.keys || data.keys.length === 0) ? (
            <div className="px-4 py-6 text-center text-xs text-gray-500">
              No keys added yet. Add your public key to connect.
            </div>
          ) : (
            <div>
              {data.keys.map(k => (
                <div key={k.id} className="flex items-center gap-3 px-4 py-3 border-b border-gray-800 last:border-0">
                  <div className="flex-1 min-w-0">
                    <div className="text-sm text-gray-100 font-medium truncate">{k.label || 'Unnamed key'}</div>
                    <div className="text-xs text-gray-500 font-mono mt-0.5">{k.key_type} · {k.key_fingerprint}</div>
                    <div className="text-xs text-gray-600 mt-0.5">
                      Added {new Date(k.created_at).toLocaleDateString()}
                      {k.last_used_at && ` · Last used ${new Date(k.last_used_at).toLocaleDateString()}`}
                    </div>
                  </div>
                  <button
                    onClick={() => deleteKey.mutate(k.id)}
                    className="text-xs text-red-400 hover:text-red-300 px-2 py-1 rounded hover:bg-red-900/20 flex-shrink-0"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
