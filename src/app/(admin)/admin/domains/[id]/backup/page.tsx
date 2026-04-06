'use client'
import { useState } from 'react'
import { useParams } from 'next/navigation'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { adminBackup, domains } from '@/lib/api'
import { Plus, Play, Pause, Trash2, RefreshCw } from 'lucide-react'

const PRESETS = [
  { label: 'Daily 2am',    value: '0 2 * * *' },
  { label: 'Weekly Sun',   value: '0 2 * * 0' },
  { label: 'Every 6h',     value: '0 */6 * * *' },
]

export default function DomainBackupPage() {
  const { id: domainId } = useParams<{ id: string }>()
  const qc = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ schedule: '0 2 * * *', retention_days: 7, destination: 'local', include_mysql: true, include_postgresql: true, include_files: true })
  const [expandedRuns, setExpandedRuns] = useState<string | null>(null)

  const { data: domain } = useQuery({ queryKey: ['domain', domainId], queryFn: () => domains.get(domainId).then(r => r.data) })
  const { data: policies = [], isLoading } = useQuery({ queryKey: ['backup', domainId], queryFn: () => adminBackup.listPolicies(domainId).then(r => r.data) })
  const { data: runs = [] } = useQuery({ queryKey: ['backup-runs', expandedRuns], queryFn: () => expandedRuns ? adminBackup.listRuns(domainId, expandedRuns).then(r => r.data) : [], enabled: !!expandedRuns })

  const createMut = useMutation({ mutationFn: () => adminBackup.createPolicy(domainId, form), onSuccess: () => { qc.invalidateQueries({ queryKey: ['backup', domainId] }); setShowForm(false) } })
  const toggleMut = useMutation({ mutationFn: ({ id, enabled }: { id: string; enabled: boolean }) => adminBackup.setEnabled(domainId, id, enabled), onSuccess: () => qc.invalidateQueries({ queryKey: ['backup', domainId] }) })
  const deleteMut = useMutation({ mutationFn: (id: string) => adminBackup.deletePolicy(domainId, id), onSuccess: () => qc.invalidateQueries({ queryKey: ['backup', domainId] }) })
  const runMut = useMutation({ mutationFn: (id: string) => adminBackup.runNow(domainId, id) })

  const statusColor: Record<string, string> = { success: 'text-emerald-400', failed: 'text-red-400', running: 'text-yellow-400', partial: 'text-orange-400' }

  return (
    <div className="p-6 max-w-3xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div><h1 className="text-xl font-semibold">Backup Policies</h1>{domain && <p className="text-sm text-gray-500 mt-1">{domain.domain_name}</p>}</div>
        <button onClick={() => setShowForm(s => !s)} className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium px-3 py-2 rounded-md"><Plus size={14} /> New Policy</button>
      </div>

      {showForm && (
        <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-6 space-y-3">
          <p className="text-sm font-semibold">New Backup Policy</p>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="text-xs text-gray-500 block mb-1">Schedule Preset</label>
              <select className="w-full bg-gray-950 border border-gray-700 rounded px-2 py-1.5 text-sm text-white" onChange={e => setForm(f => ({ ...f, schedule: e.target.value }))} value={form.schedule}>
                {PRESETS.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
              </select>
            </div>
            <div><label className="text-xs text-gray-500 block mb-1">Retention (days)</label>
              <input type="number" className="w-full bg-gray-950 border border-gray-700 rounded px-2 py-1.5 text-sm text-white" value={form.retention_days} onChange={e => setForm(f => ({ ...f, retention_days: +e.target.value }))} />
            </div>
          </div>
          <div className="flex gap-4 text-sm">
            {(['include_mysql', 'include_postgresql', 'include_files'] as const).map(k => (
              <label key={k} className="flex items-center gap-1.5 text-gray-400 cursor-pointer">
                <input type="checkbox" checked={form[k]} onChange={e => setForm(f => ({ ...f, [k]: e.target.checked }))} className="accent-indigo-500" />
                {k.replace('include_', '').replace('_', ' ')}
              </label>
            ))}
          </div>
          <div className="flex gap-2">
            <button onClick={() => createMut.mutate()} disabled={createMut.isPending} className="bg-indigo-600 hover:bg-indigo-500 text-white text-sm px-3 py-1.5 rounded">{createMut.isPending ? 'Saving…' : 'Create'}</button>
            <button onClick={() => setShowForm(false)} className="text-gray-500 text-sm px-3 py-1.5">Cancel</button>
          </div>
        </div>
      )}

      {isLoading ? <p className="text-sm text-gray-500">Loading…</p> : policies.length === 0 ? (
        <div className="bg-gray-900 border border-gray-800 rounded-lg p-8 text-center text-gray-500 text-sm">No backup policies yet.</div>
      ) : (
        <div className="space-y-3">
          {policies.map((p: { id: string; schedule: string; retention_days: number; destination: string; is_enabled: boolean; include_mysql: boolean; include_postgresql: boolean; include_files: boolean }) => (
            <div key={p.id} className="bg-gray-900 border border-gray-800 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div>
                  <span className="font-mono text-sm text-indigo-300">{p.schedule}</span>
                  <span className="text-xs text-gray-500 ml-2">· {p.retention_days}d · {p.destination}</span>
                  <div className="flex gap-2 mt-1">
                    {p.include_mysql && <span className="text-xs bg-gray-800 text-gray-400 px-1.5 py-0.5 rounded">MySQL</span>}
                    {p.include_postgresql && <span className="text-xs bg-gray-800 text-gray-400 px-1.5 py-0.5 rounded">PostgreSQL</span>}
                    {p.include_files && <span className="text-xs bg-gray-800 text-gray-400 px-1.5 py-0.5 rounded">Files</span>}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={() => runMut.mutate(p.id)} title="Run now" className="text-gray-400 hover:text-emerald-400"><RefreshCw size={14} /></button>
                  <button onClick={() => toggleMut.mutate({ id: p.id, enabled: !p.is_enabled })} title={p.is_enabled ? 'Disable' : 'Enable'} className={p.is_enabled ? 'text-emerald-400 hover:text-yellow-400' : 'text-gray-500 hover:text-emerald-400'}>{p.is_enabled ? <Pause size={14} /> : <Play size={14} />}</button>
                  <button onClick={() => deleteMut.mutate(p.id)} className="text-gray-500 hover:text-red-400"><Trash2 size={14} /></button>
                  <button onClick={() => setExpandedRuns(expandedRuns === p.id ? null : p.id)} className="text-xs text-indigo-400 hover:text-indigo-300">Runs</button>
                </div>
              </div>
              {expandedRuns === p.id && (
                <div className="mt-3 border-t border-gray-800 pt-3 space-y-1">
                  {runs.length === 0 ? <p className="text-xs text-gray-500">No runs yet.</p> : runs.map((run: { id: string; status: string; size_bytes: number; started_at: string; triggered_by: string }) => (
                    <div key={run.id} className="flex items-center justify-between text-xs">
                      <span className={statusColor[run.status] ?? 'text-gray-400'}>{run.status}</span>
                      <span className="text-gray-500">{run.size_bytes ? `${(run.size_bytes / 1024 / 1024).toFixed(1)} MB` : '—'}</span>
                      <span className="text-gray-500">{new Date(run.started_at).toLocaleString()}</span>
                      <span className="text-gray-600">{run.triggered_by}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
