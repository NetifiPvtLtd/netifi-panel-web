'use client'
import { useState } from 'react'
import { useParams } from 'next/navigation'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { adminCron, domains } from '@/lib/api'
import { Plus, Trash2, Play, Pause } from 'lucide-react'

const SCHEDULE_PRESETS = [
  { label: 'Every minute',   value: '* * * * *' },
  { label: 'Every 5 min',    value: '*/5 * * * *' },
  { label: 'Every hour',     value: '0 * * * *' },
  { label: 'Daily midnight', value: '0 0 * * *' },
  { label: 'Weekly Sunday',  value: '0 0 * * 0' },
  { label: 'Custom…',        value: '' },
]

export default function DomainCronPage() {
  const { id: domainId } = useParams<{ id: string }>()
  const qc = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [preset, setPreset] = useState(SCHEDULE_PRESETS[3].value)
  const [form, setForm] = useState({ schedule: '0 0 * * *', command: '', system_user: '' })

  const { data: domain } = useQuery({
    queryKey: ['domain', domainId],
    queryFn: () => domains.get(domainId).then(r => r.data),
  })

  const { data: jobs = [], isLoading } = useQuery({
    queryKey: ['cron-jobs', domainId],
    queryFn: () => adminCron.list(domainId).then(r => r.data ?? []),
  })

  const createMut = useMutation({
    mutationFn: () => adminCron.create(domainId, form),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['cron-jobs', domainId] })
      setShowForm(false)
      setForm({ schedule: '0 0 * * *', command: '', system_user: '' })
    },
  })

  const toggleMut = useMutation({
    mutationFn: ({ id, enabled }: { id: string; enabled: boolean }) =>
      adminCron.setEnabled(domainId, id, enabled),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['cron-jobs', domainId] }),
  })

  const deleteMut = useMutation({
    mutationFn: (id: string) => adminCron.delete(domainId, id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['cron-jobs', domainId] }),
  })

  function handlePresetChange(val: string) {
    setPreset(val)
    if (val) setForm(p => ({ ...p, schedule: val }))
  }

  return (
    <div className="p-6 max-w-3xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold text-white">Cron Jobs</h1>
          {domain && <p className="text-sm text-gray-500 mt-0.5">{domain.domain_name}</p>}
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 bg-brand-600 hover:bg-brand-700 text-white text-sm px-4 py-2 rounded"
        >
          <Plus size={14} /> Add Job
        </button>
      </div>

      {showForm && (
        <div className="mb-5 bg-gray-900 border border-gray-800 rounded-lg p-5 space-y-4">
          <h3 className="text-sm font-medium text-gray-300">New Cron Job</h3>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-gray-500 mb-1">Schedule Preset</label>
              <select
                className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white"
                value={preset}
                onChange={e => handlePresetChange(e.target.value)}
              >
                {SCHEDULE_PRESETS.map(p => (
                  <option key={p.label} value={p.value}>{p.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Cron Expression</label>
              <input
                className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white font-mono"
                placeholder="* * * * *"
                value={form.schedule}
                onChange={e => { setForm(p => ({ ...p, schedule: e.target.value })); setPreset('') }}
              />
            </div>
            <div className="col-span-2">
              <label className="block text-xs text-gray-500 mb-1">Command</label>
              <input
                className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white font-mono"
                placeholder="/usr/bin/php /var/www/example.com/artisan schedule:run"
                value={form.command}
                onChange={e => setForm(p => ({ ...p, command: e.target.value }))}
              />
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">System User</label>
              <input
                className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white font-mono"
                placeholder="www-data"
                value={form.system_user}
                onChange={e => setForm(p => ({ ...p, system_user: e.target.value }))}
              />
            </div>
          </div>

          {createMut.isError && (
            <p className="text-xs text-red-400">Failed to create job.</p>
          )}

          <div className="flex gap-3">
            <button
              onClick={() => createMut.mutate()}
              disabled={createMut.isPending || !form.schedule || !form.command || !form.system_user}
              className="bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white text-sm px-4 py-2 rounded"
            >
              {createMut.isPending ? 'Creating…' : 'Create Job'}
            </button>
            <button onClick={() => setShowForm(false)} className="text-gray-400 text-sm px-4">Cancel</button>
          </div>
        </div>
      )}

      <div className="bg-gray-900 border border-gray-800 rounded-lg overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-800 text-gray-500 text-xs">
              <th className="text-left px-5 py-3">Schedule</th>
              <th className="text-left px-5 py-3">Command</th>
              <th className="text-left px-5 py-3 hidden md:table-cell">Last Run</th>
              <th className="text-left px-5 py-3">Status</th>
              <th className="px-5 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {isLoading && (
              <tr><td colSpan={5} className="px-5 py-8 text-center text-gray-600">Loading…</td></tr>
            )}
            {jobs.map((job: any) => (
              <tr key={job.id} className="border-b border-gray-800/50 hover:bg-gray-800/30">
                <td className="px-5 py-3 font-mono text-xs text-brand-300">{job.schedule}</td>
                <td className="px-5 py-3">
                  <p className="font-mono text-xs text-gray-200 truncate max-w-xs">{job.command}</p>
                  <p className="text-xs text-gray-600">{job.system_user}</p>
                </td>
                <td className="px-5 py-3 text-xs text-gray-500 hidden md:table-cell">
                  {job.last_run_at
                    ? <span title={job.last_run_output ?? ''}>{new Date(job.last_run_at).toLocaleString()}</span>
                    : '—'}
                </td>
                <td className="px-5 py-3">
                  {job.last_run_status ? (
                    <span className={`text-xs px-2 py-0.5 rounded-full ${
                      job.last_run_status === 'success'
                        ? 'bg-green-900 text-green-300'
                        : 'bg-red-900 text-red-300'
                    }`}>
                      {job.last_run_status}
                    </span>
                  ) : (
                    <span className="text-xs text-gray-600">never run</span>
                  )}
                </td>
                <td className="px-5 py-3 text-right">
                  <div className="flex items-center justify-end gap-3">
                    <button
                      onClick={() => toggleMut.mutate({ id: job.id, enabled: !job.is_enabled })}
                      title={job.is_enabled ? 'Disable' : 'Enable'}
                      className={`transition-colors ${job.is_enabled ? 'text-green-500 hover:text-yellow-400' : 'text-gray-600 hover:text-green-400'}`}
                    >
                      {job.is_enabled ? <Pause size={14} /> : <Play size={14} />}
                    </button>
                    <button
                      onClick={() => { if (confirm('Delete this cron job?')) deleteMut.mutate(job.id) }}
                      className="text-gray-600 hover:text-red-400"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {!isLoading && jobs.length === 0 && (
              <tr><td colSpan={5} className="px-5 py-8 text-center text-gray-600">No cron jobs configured.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
