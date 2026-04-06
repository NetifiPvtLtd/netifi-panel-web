'use client'
import { useState } from 'react'
import { useParams } from 'next/navigation'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { adminPHPVersions, adminNodeVersionsNVM } from '@/lib/api'
import { Plus, Trash2, Star, RefreshCw } from 'lucide-react'

type PHPVersion = { version: string; installed: boolean; active: boolean }
type NodeVersion = { version: string; lts?: string; installed: boolean; default: boolean }

export default function PHPNodePage() {
  const { id: serverId } = useParams<{ id: string }>()
  const qc = useQueryClient()
  const [phpInput, setPhpInput] = useState('')
  const [nodeInput, setNodeInput] = useState('')

  const { data: phpVersions = [], isLoading: phpLoading } = useQuery<PHPVersion[]>({
    queryKey: ['php-versions', serverId],
    queryFn: () => adminPHPVersions.list(serverId).then(r => r.data ?? []),
  })

  const { data: nodeVersions = [], isLoading: nodeLoading } = useQuery<NodeVersion[]>({
    queryKey: ['node-versions', serverId],
    queryFn: () => adminNodeVersionsNVM.list(serverId).then(r => r.data ?? []),
  })

  const { data: nodeRemote = [], isFetching: remoteLoading, refetch: fetchRemote } = useQuery<string[]>({
    queryKey: ['node-remote', serverId],
    queryFn: () => adminNodeVersionsNVM.listRemote(serverId).then(r => r.data ?? []),
    enabled: false,
  })

  const phpInstall = useMutation({ mutationFn: () => adminPHPVersions.install(serverId, phpInput), onSuccess: () => { qc.invalidateQueries({ queryKey: ['php-versions', serverId] }); setPhpInput('') } })
  const phpRemove  = useMutation({ mutationFn: (v: string) => adminPHPVersions.remove(serverId, v), onSuccess: () => qc.invalidateQueries({ queryKey: ['php-versions', serverId] }) })

  const nodeInstall  = useMutation({ mutationFn: (v: string) => adminNodeVersionsNVM.install(serverId, v), onSuccess: () => { qc.invalidateQueries({ queryKey: ['node-versions', serverId] }); setNodeInput('') } })
  const nodeRemove   = useMutation({ mutationFn: (v: string) => adminNodeVersionsNVM.remove(serverId, v),  onSuccess: () => qc.invalidateQueries({ queryKey: ['node-versions', serverId] }) })
  const nodeDefault  = useMutation({ mutationFn: (v: string) => adminNodeVersionsNVM.setDefault(serverId, v), onSuccess: () => qc.invalidateQueries({ queryKey: ['node-versions', serverId] }) })

  return (
    <div className="p-6 grid grid-cols-2 gap-6 max-w-4xl">
      {/* PHP Versions */}
      <div className="space-y-4">
        <h2 className="text-sm font-semibold text-white">PHP Versions</h2>
        <p className="text-xs text-gray-500">Installed via Remi repository. Each version runs its own PHP-FPM pool.</p>

        <div className="bg-gray-900 border border-gray-800 rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs text-gray-500 uppercase tracking-wide border-b border-gray-800">
                <th className="text-left px-4 py-2.5">Version</th>
                <th className="text-left px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5" />
              </tr>
            </thead>
            <tbody>
              {phpLoading && (
                <tr><td colSpan={3} className="px-4 py-4 text-gray-600 text-xs">Loading…</td></tr>
              )}
              {phpVersions.map(v => (
                <tr key={v.version} className="border-b border-gray-800/50 last:border-0">
                  <td className="px-4 py-2.5 font-mono text-xs text-gray-200">PHP {v.version}</td>
                  <td className="px-4 py-2.5">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${v.installed ? 'bg-emerald-950 text-emerald-400' : 'bg-gray-800 text-gray-500'}`}>
                      {v.installed ? 'Installed' : 'Available'}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    {v.installed ? (
                      <button onClick={() => phpRemove.mutate(v.version)} className="text-gray-600 hover:text-red-400 transition-colors"><Trash2 size={13} /></button>
                    ) : (
                      <button onClick={() => phpInstall.mutate()} disabled={phpInstall.isPending} className="text-xs text-indigo-400 hover:text-indigo-300">Install</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex gap-2">
          <input
            value={phpInput}
            onChange={e => setPhpInput(e.target.value)}
            placeholder="8.4"
            className="flex-1 bg-gray-800 border border-gray-700 text-sm text-white rounded px-3 py-1.5 focus:outline-none focus:border-indigo-500"
          />
          <button
            onClick={() => phpInstall.mutate()}
            disabled={phpInstall.isPending || !phpInput}
            className="flex items-center gap-1 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs px-3 py-1.5 rounded"
          >
            <Plus size={13} /> Install
          </button>
        </div>
      </div>

      {/* Node.js Versions */}
      <div className="space-y-4">
        <h2 className="text-sm font-semibold text-white">Node.js Versions</h2>
        <p className="text-xs text-gray-500">Managed via NVM. <Star size={10} className="inline text-yellow-400" /> = system default.</p>

        <div className="bg-gray-900 border border-gray-800 rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs text-gray-500 uppercase tracking-wide border-b border-gray-800">
                <th className="text-left px-4 py-2.5">Version</th>
                <th className="text-left px-4 py-2.5">LTS</th>
                <th className="px-4 py-2.5" />
              </tr>
            </thead>
            <tbody>
              {nodeLoading && (
                <tr><td colSpan={3} className="px-4 py-4 text-gray-600 text-xs">Loading…</td></tr>
              )}
              {nodeVersions.map(v => (
                <tr key={v.version} className="border-b border-gray-800/50 last:border-0">
                  <td className="px-4 py-2.5 font-mono text-xs text-gray-200 flex items-center gap-1.5">
                    {v.default && <Star size={11} className="text-yellow-400" />}
                    {v.version}
                  </td>
                  <td className="px-4 py-2.5 text-xs text-gray-500">{v.lts ?? '—'}</td>
                  <td className="px-4 py-2.5 text-right flex items-center gap-2 justify-end">
                    {!v.default && (
                      <button onClick={() => nodeDefault.mutate(v.version)} title="Set as default" className="text-gray-600 hover:text-yellow-400 transition-colors"><Star size={12} /></button>
                    )}
                    <button onClick={() => nodeRemove.mutate(v.version)} disabled={v.default} title={v.default ? 'Cannot remove default' : 'Remove'} className="text-gray-600 hover:text-red-400 disabled:opacity-30 transition-colors"><Trash2 size={13} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex gap-2">
          <input
            value={nodeInput}
            onChange={e => setNodeInput(e.target.value)}
            placeholder="v20.18.0"
            className="flex-1 bg-gray-800 border border-gray-700 text-sm text-white rounded px-3 py-1.5 focus:outline-none focus:border-indigo-500"
          />
          <button
            onClick={() => nodeInstall.mutate(nodeInput)}
            disabled={nodeInstall.isPending || !nodeInput}
            className="flex items-center gap-1 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs px-3 py-1.5 rounded"
          >
            <Plus size={13} /> Install
          </button>
        </div>

        <button
          onClick={() => fetchRemote()}
          disabled={remoteLoading}
          className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-white"
        >
          <RefreshCw size={11} className={remoteLoading ? 'animate-spin' : ''} /> Browse LTS versions
        </button>
        {nodeRemote.length > 0 && (
          <div className="bg-gray-900 border border-gray-800 rounded p-3 flex flex-wrap gap-2">
            {nodeRemote.map(v => (
              <button
                key={v}
                onClick={() => { setNodeInput(v); nodeInstall.mutate(v) }}
                className="text-xs bg-gray-800 hover:bg-indigo-600/20 text-gray-300 px-2 py-1 rounded transition-colors"
              >
                {v}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
