'use client'
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { panelBackups } from '@/lib/api'
import { ChevronDown, ChevronRight, Play, Archive, CheckCircle, XCircle, Clock } from 'lucide-react'

interface BackupPolicy {
  id: string
  scope: string
  schedule: string
  retention_days: number
  destination: string
  is_enabled: boolean
  created_at: string
}

interface BackupRun {
  id: string
  policy_id: string
  status: string
  started_at: string
  finished_at: string | null
  error_message: string | null
  size_bytes: number | null
}

function StatusIcon({ status }: { status: string }) {
  if (status === 'success') return <CheckCircle size={14} className="text-green-400" />
  if (status === 'failed') return <XCircle size={14} className="text-red-400" />
  return <Clock size={14} className="text-yellow-400 animate-pulse" />
}

function formatBytes(bytes: number | null) {
  if (!bytes) return '–'
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`
}

export default function PanelBackupsPage() {
  const qc = useQueryClient()
  const [expandedPolicy, setExpandedPolicy] = useState<string | null>(null)

  const { data: policies, isLoading } = useQuery<BackupPolicy[]>({
    queryKey: ['panel-backups'],
    queryFn: () => panelBackups.listPolicies().then(r => r.data),
  })

  const { data: runs } = useQuery<BackupRun[]>({
    queryKey: ['panel-backup-runs', expandedPolicy],
    queryFn: () => panelBackups.listRuns(expandedPolicy!).then(r => r.data),
    enabled: !!expandedPolicy,
  })

  const runNowMut = useMutation({
    mutationFn: (policyId: string) => panelBackups.runNow(policyId),
    onSuccess: (_, policyId) => {
      qc.invalidateQueries({ queryKey: ['panel-backup-runs', policyId] })
    },
  })

  if (isLoading) return <div className="p-6 text-gray-500 text-sm">Loading…</div>

  if (!policies?.length) {
    return (
      <div className="p-6">
        <h1 className="text-xl font-semibold text-white mb-6">Backups</h1>
        <div className="bg-gray-900 border border-gray-800 rounded-lg p-12 text-center">
          <Archive size={32} className="text-gray-600 mx-auto mb-4" />
          <p className="text-gray-400 text-sm font-medium">No backup policies configured</p>
          <p className="text-gray-600 text-xs mt-2 max-w-sm mx-auto">
            Contact your administrator to set up automated backups for your domain.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold text-white">Backups</h1>
          <p className="text-gray-500 text-xs mt-1">View backup policies and trigger manual runs</p>
        </div>
      </div>

      <div className="space-y-3">
        {policies.map(policy => (
          <div key={policy.id} className="bg-gray-900 border border-gray-800 rounded-lg overflow-hidden">
            {/* Policy header */}
            <div
              className="flex items-center justify-between px-5 py-4 cursor-pointer hover:bg-gray-800/40 transition-colors"
              onClick={() => setExpandedPolicy(expandedPolicy === policy.id ? null : policy.id)}
            >
              <div className="flex items-center gap-3">
                {expandedPolicy === policy.id
                  ? <ChevronDown size={15} className="text-gray-400" />
                  : <ChevronRight size={15} className="text-gray-400" />}
                <Archive size={15} className="text-gray-500" />
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-white text-sm font-medium font-mono">{policy.schedule}</span>
                    <span className={`text-xs px-1.5 py-0.5 rounded-full ${
                      policy.is_enabled ? 'bg-green-900 text-green-300' : 'bg-gray-800 text-gray-500'
                    }`}>
                      {policy.is_enabled ? 'enabled' : 'disabled'}
                    </span>
                  </div>
                  <div className="text-xs text-gray-500 mt-0.5">
                    {policy.scope} · {policy.retention_days}d retention · {policy.destination}
                  </div>
                </div>
              </div>
              <button
                onClick={e => {
                  e.stopPropagation()
                  if (confirm('Trigger a manual backup now?')) {
                    runNowMut.mutate(policy.id)
                  }
                }}
                disabled={runNowMut.isPending}
                className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-brand-400 disabled:opacity-50 transition-colors bg-gray-800 hover:bg-gray-700 px-3 py-1.5 rounded"
              >
                <Play size={11} />
                {runNowMut.isPending ? 'Queuing…' : 'Run Now'}
              </button>
            </div>

            {/* Runs */}
            {expandedPolicy === policy.id && (
              <div className="border-t border-gray-800">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-gray-800 text-gray-600">
                      <th className="text-left px-5 py-2.5">Status</th>
                      <th className="text-left px-5 py-2.5">Started</th>
                      <th className="text-left px-5 py-2.5">Finished</th>
                      <th className="text-left px-5 py-2.5">Size</th>
                      <th className="text-left px-5 py-2.5">Error</th>
                    </tr>
                  </thead>
                  <tbody>
                    {runs?.slice(0, 10).map(run => (
                      <tr key={run.id} className="border-b border-gray-800/40">
                        <td className="px-5 py-2.5">
                          <div className="flex items-center gap-1.5">
                            <StatusIcon status={run.status} />
                            <span className={
                              run.status === 'success' ? 'text-green-400'
                              : run.status === 'failed' ? 'text-red-400'
                              : 'text-yellow-400'
                            }>{run.status}</span>
                          </div>
                        </td>
                        <td className="px-5 py-2.5 text-gray-400">
                          {new Date(run.started_at).toLocaleString()}
                        </td>
                        <td className="px-5 py-2.5 text-gray-400">
                          {run.finished_at ? new Date(run.finished_at).toLocaleString() : '–'}
                        </td>
                        <td className="px-5 py-2.5 text-gray-400">{formatBytes(run.size_bytes)}</td>
                        <td className="px-5 py-2.5 text-red-400 max-w-xs truncate">
                          {run.error_message ?? '–'}
                        </td>
                      </tr>
                    ))}
                    {!runs?.length && (
                      <tr>
                        <td colSpan={5} className="px-5 py-4 text-center text-gray-600">
                          No backup runs yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
