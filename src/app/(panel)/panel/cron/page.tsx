'use client'
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { panelCron } from '@/lib/api'
import { Plus, Trash2, Clock } from 'lucide-react'

interface CronJob {
  id: string
  schedule: string
  command: string
  is_enabled: boolean
  last_run_at: string | null
  last_run_status: string | null
  created_at: string
}

const PRESETS = [
  { label: 'Every minute',  value: '* * * * *' },
  { label: 'Hourly',        value: '0 * * * *' },
  { label: 'Daily (midnight)', value: '0 0 * * *' },
  { label: 'Weekly (Sunday)',  value: '0 0 * * 0' },
  { label: 'Monthly (1st)',    value: '0 0 1 * *' },
  { label: 'Custom',           value: 'custom' },
]

export default function PanelCronPage() {
  const qc = useQueryClient()
  const { data, isLoading } = useQuery<CronJob[]>({
    queryKey: ['panel-cron'],
    queryFn: () => panelCron.list().then(r => r.data),
  })

  const [showForm, setShowForm] = useState(false)
  const [preset, setPreset] = useState('0 0 * * *')
  const [customSchedule, setCustomSchedule] = useState('')
  const [command, setCommand] = useState('')

  const schedule = preset === 'custom' ? customSchedule : preset

  const createMut = useMutation({
    mutationFn: () => panelCron.create({ schedule, command }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['panel-cron'] })
      setShowForm(false)
      setCommand('')
      setPreset('0 0 * * *')
      setCustomSchedule('')
    },
  })

  const toggleMut = useMutation({
    mutationFn: ({ id, enabled }: { id: string; enabled: boolean }) =>
      panelCron.setEnabled(id, enabled),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['panel-cron'] }),
  })

  const deleteMut = useMutation({
    mutationFn: (id: string) => panelCron.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['panel-cron'] }),
  })

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold text-white">Cron Jobs</h1>
          <p className="text-gray-500 text-xs mt-1">Schedule automated tasks for your domain</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 bg-brand-600 hover:bg-brand-700 text-white text-sm px-4 py-2 rounded"
        >
          <Plus size={14} /> Add Cron Job
        </button>
      </div>

      {showForm && (
        <div className="mb-6 bg-gray-900 border border-gray-800 rounded-lg p-5">
          <h2 className="text-sm font-medium text-gray-300 mb-4">New Cron Job</h2>
          <div className="space-y-4">
            <div>
              <label className="block text-xs text-gray-500 mb-1">Schedule</label>
              <select
                className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white mb-2"
                value={preset}
                onChange={e => setPreset(e.target.value)}
              >
                {PRESETS.map(p => (
                  <option key={p.value} value={p.value}>{p.label}{p.value !== 'custom' ? ` (${p.value})` : ''}</option>
                ))}
              </select>
              {preset === 'custom' && (
                <input
                  className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white font-mono"
                  placeholder="*/5 * * * *"
                  value={customSchedule}
                  onChange={e => setCustomSchedule(e.target.value)}
                />
              )}
              {schedule && preset !== 'custom' && (
                <p className="text-xs text-gray-600 mt-1 font-mono">{schedule}</p>
              )}
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Command</label>
              <input
                className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white font-mono"
                placeholder="/usr/bin/php /home/user/public_html/artisan schedule:run"
                value={command}
                onChange={e => setCommand(e.target.value)}
              />
            </div>
          </div>
          <div className="flex gap-3 mt-4">
            <button
              onClick={() => createMut.mutate()}
              disabled={createMut.isPending || !command || !schedule}
              className="bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white text-sm px-4 py-2 rounded"
            >
              {createMut.isPending ? 'Saving…' : 'Save'}
            </button>
            <button onClick={() => setShowForm(false)} className="text-gray-400 text-sm px-4 py-2">Cancel</button>
          </div>
          {createMut.isError && (
            <p className="text-red-400 text-xs mt-2">
              {(createMut.error as any)?.response?.data?.error ?? 'Failed to create cron job'}
            </p>
          )}
        </div>
      )}

      <div className="bg-gray-900 border border-gray-800 rounded-lg overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-800 text-gray-500 text-xs">
              <th className="text-left px-5 py-3">Schedule</th>
              <th className="text-left px-5 py-3">Command</th>
              <th className="text-left px-5 py-3">Last Run</th>
              <th className="text-left px-5 py-3">Enabled</th>
              <th className="px-5 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {isLoading && (
              <tr><td colSpan={5} className="px-5 py-8 text-center text-gray-600">Loading…</td></tr>
            )}
            {data?.map(job => (
              <tr key={job.id} className="border-b border-gray-800/50">
                <td className="px-5 py-3 font-mono text-xs text-brand-400 whitespace-nowrap">{job.schedule}</td>
                <td className="px-5 py-3 text-gray-300 font-mono text-xs max-w-xs truncate">{job.command}</td>
                <td className="px-5 py-3 text-xs">
                  {job.last_run_at ? (
                    <span className="text-gray-400">
                      {new Date(job.last_run_at).toLocaleString()}
                      {job.last_run_status && (
                        <span className={`ml-2 ${job.last_run_status === 'success' ? 'text-green-400' : 'text-red-400'}`}>
                          {job.last_run_status}
                        </span>
                      )}
                    </span>
                  ) : (
                    <span className="text-gray-600">Never</span>
                  )}
                </td>
                <td className="px-5 py-3">
                  <button
                    onClick={() => toggleMut.mutate({ id: job.id, enabled: !job.is_enabled })}
                    className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                      job.is_enabled ? 'bg-brand-600' : 'bg-gray-700'
                    }`}
                  >
                    <span className={`inline-block h-3.5 w-3.5 rounded-full bg-white transition-transform ${
                      job.is_enabled ? 'translate-x-4' : 'translate-x-1'
                    }`} />
                  </button>
                </td>
                <td className="px-5 py-3 text-right">
                  <button
                    onClick={() => { if (confirm('Delete this cron job?')) deleteMut.mutate(job.id) }}
                    className="text-gray-600 hover:text-red-400 transition-colors"
                  >
                    <Trash2 size={14} />
                  </button>
                </td>
              </tr>
            ))}
            {!isLoading && !data?.length && (
              <tr>
                <td colSpan={5} className="px-5 py-10 text-center">
                  <Clock size={24} className="text-gray-700 mx-auto mb-2" />
                  <p className="text-gray-600 text-sm">No cron jobs yet.</p>
                  <p className="text-gray-700 text-xs mt-1">Add a job to schedule automated tasks.</p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
