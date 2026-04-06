'use client'
import { useState } from 'react'
import { useParams } from 'next/navigation'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { adminPHPExt } from '@/lib/api'
import { Plus, Trash2 } from 'lucide-react'

type Ext = { name: string; installed: boolean; version?: string }
type ApacheMod = { name: string; static?: boolean }

const PHP_VERSIONS = ['8.3', '8.2', '8.1', '8.0', '7.4']

export default function ExtensionsPage() {
  const { id: serverId } = useParams<{ id: string }>()
  const qc = useQueryClient()
  const [tab, setTab] = useState<'php' | 'apache' | 'nginx'>('php')
  const [phpVer, setPhpVer] = useState('8.3')
  const [newExt, setNewExt] = useState('')

  const { data: phpExts = [], isLoading: phpLoading } = useQuery<Ext[]>({
    queryKey: ['php-ext', serverId, phpVer],
    queryFn: () => adminPHPExt.listExtensions(serverId, phpVer).then(r => r.data ?? []),
    enabled: tab === 'php',
  })

  const { data: apacheMods = [], isLoading: apacheLoading } = useQuery<ApacheMod[]>({
    queryKey: ['apache-mods', serverId],
    queryFn: () => adminPHPExt.listApacheModules(serverId).then(r => r.data ?? []),
    enabled: tab === 'apache',
  })

  const { data: nginxMods = [], isLoading: nginxLoading } = useQuery<string[]>({
    queryKey: ['nginx-mods', serverId],
    queryFn: () => adminPHPExt.listNginxModules(serverId).then(r => r.data ?? []),
    enabled: tab === 'nginx',
  })

  const installExt = useMutation({
    mutationFn: () => adminPHPExt.installExtension(serverId, phpVer, newExt),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['php-ext', serverId, phpVer] }); setNewExt('') },
  })

  const removeExt = useMutation({
    mutationFn: (ext: string) => adminPHPExt.removeExtension(serverId, ext, phpVer),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['php-ext', serverId, phpVer] }),
  })

  const installed = phpExts.filter(e => e.installed)
  const available = phpExts.filter(e => !e.installed)

  return (
    <div className="p-6 max-w-3xl">
      <h2 className="text-base font-semibold text-white mb-4">Extensions &amp; Modules</h2>

      {/* Sub-tabs */}
      <div className="flex gap-1 mb-5 bg-gray-900 border border-gray-800 rounded-lg p-1 w-fit">
        {(['php', 'apache', 'nginx'] as const).map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-1.5 text-xs rounded-md font-medium transition-colors ${
              tab === t ? 'bg-indigo-600 text-white' : 'text-gray-400 hover:text-white'
            }`}
          >
            {t === 'php' ? 'PHP Extensions' : t === 'apache' ? 'Apache Modules' : 'Nginx Modules'}
          </button>
        ))}
      </div>

      {/* PHP Extensions */}
      {tab === 'php' && (
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <label className="text-xs text-gray-500">PHP Version</label>
            <select
              value={phpVer}
              onChange={e => setPhpVer(e.target.value)}
              className="bg-gray-800 border border-gray-700 text-sm text-white rounded px-3 py-1.5 focus:outline-none focus:border-indigo-500"
            >
              {PHP_VERSIONS.map(v => <option key={v}>{v}</option>)}
            </select>
          </div>

          <div className="bg-gray-900 border border-gray-800 rounded-lg overflow-hidden">
            <div className="px-4 py-2 border-b border-gray-800 text-xs text-gray-500 uppercase tracking-wide">
              Installed ({installed.length})
            </div>
            <table className="w-full text-sm">
              <tbody>
                {phpLoading && <tr><td className="px-4 py-3 text-gray-600 text-xs">Loading…</td></tr>}
                {installed.map(ext => (
                  <tr key={ext.name} className="border-b border-gray-800/50 last:border-0 hover:bg-gray-800/20">
                    <td className="px-4 py-2.5 font-mono text-xs text-gray-200">{ext.name}</td>
                    <td className="px-4 py-2.5 text-xs text-gray-500">{ext.version ?? ''}</td>
                    <td className="px-4 py-2.5 text-right">
                      <button onClick={() => removeExt.mutate(ext.name)} className="text-gray-600 hover:text-red-400 transition-colors"><Trash2 size={13} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {available.length > 0 && (
            <div className="bg-gray-900 border border-gray-800 rounded-lg overflow-hidden">
              <div className="px-4 py-2 border-b border-gray-800 text-xs text-gray-500 uppercase tracking-wide">
                Available ({available.length})
              </div>
              <table className="w-full text-sm">
                <tbody>
                  {available.map(ext => (
                    <tr key={ext.name} className="border-b border-gray-800/50 last:border-0 hover:bg-gray-800/20">
                      <td className="px-4 py-2.5 font-mono text-xs text-gray-400">{ext.name}</td>
                      <td className="px-4 py-2.5 text-right">
                        <button
                          onClick={() => { setNewExt(ext.name); installExt.mutate() }}
                          disabled={installExt.isPending}
                          className="text-xs text-indigo-400 hover:text-indigo-300"
                        >
                          Install
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="flex gap-2">
            <input
              value={newExt}
              onChange={e => setNewExt(e.target.value)}
              placeholder="e.g. imagick"
              className="flex-1 bg-gray-800 border border-gray-700 text-sm text-white rounded px-3 py-1.5 focus:outline-none focus:border-indigo-500"
            />
            <button
              onClick={() => installExt.mutate()}
              disabled={installExt.isPending || !newExt}
              className="flex items-center gap-1 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs px-3 py-1.5 rounded"
            >
              <Plus size={13} /> Install
            </button>
          </div>
        </div>
      )}

      {/* Apache Modules */}
      {tab === 'apache' && (
        <div className="bg-gray-900 border border-gray-800 rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs text-gray-500 uppercase tracking-wide border-b border-gray-800">
                <th className="text-left px-4 py-2.5">Module</th>
                <th className="text-left px-4 py-2.5">Type</th>
              </tr>
            </thead>
            <tbody>
              {apacheLoading && <tr><td colSpan={2} className="px-4 py-4 text-gray-600 text-xs">Loading…</td></tr>}
              {apacheMods.map(m => (
                <tr key={m.name} className="border-b border-gray-800/50 last:border-0 hover:bg-gray-800/20">
                  <td className="px-4 py-2.5 font-mono text-xs text-gray-200">{m.name}</td>
                  <td className="px-4 py-2.5">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${m.static ? 'bg-blue-950 text-blue-400' : 'bg-gray-800 text-gray-400'}`}>
                      {m.static ? 'static' : 'shared'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Nginx Modules */}
      {tab === 'nginx' && (
        <div className="bg-gray-900 border border-gray-800 rounded-lg p-4">
          <p className="text-xs text-gray-500 mb-3">Modules compiled into nginx (from <code className="font-mono">nginx -V</code>).</p>
          {nginxLoading && <p className="text-xs text-gray-600">Loading…</p>}
          <div className="flex flex-wrap gap-2">
            {nginxMods.map(m => (
              <span key={m} className="font-mono text-xs bg-gray-800 text-gray-300 px-2 py-1 rounded">{m}</span>
            ))}
          </div>
          <p className="text-xs text-gray-600 mt-3">Nginx modules are compiled in at build time and cannot be added/removed without rebuilding nginx.</p>
        </div>
      )}
    </div>
  )
}
