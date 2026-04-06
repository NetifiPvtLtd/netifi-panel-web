'use client'
import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { adminDomains } from '@/lib/api'
import { Gauge, Cpu, MemoryStick, HardDrive, GitFork, Info } from 'lucide-react'

interface ResourceLimits {
  cpu_limit_pct:   number | null
  memory_limit_mb: number | null
  io_limit_mbps:   number | null
  proc_limit:      number | null
}

interface LimitField {
  key:         keyof ResourceLimits
  label:       string
  icon:        React.ElementType
  unit:        string
  placeholder: string
  min:         number
  max:         number
  hint:        string
}

const FIELDS: LimitField[] = [
  {
    key: 'cpu_limit_pct', label: 'CPU Limit', icon: Cpu,
    unit: '%', placeholder: 'e.g. 50', min: 1, max: 100,
    hint: 'Max percentage of one CPU core. 50 = half a core.',
  },
  {
    key: 'memory_limit_mb', label: 'Memory Limit', icon: MemoryStick,
    unit: 'MB', placeholder: 'e.g. 512', min: 64, max: 65536,
    hint: 'Hard memory cap in megabytes. Minimum 64 MB.',
  },
  {
    key: 'io_limit_mbps', label: 'Disk I/O Limit', icon: HardDrive,
    unit: 'MB/s', placeholder: 'e.g. 50', min: 1, max: 10000,
    hint: 'Read + write throughput cap per second.',
  },
  {
    key: 'proc_limit', label: 'Process Limit', icon: GitFork,
    unit: 'procs', placeholder: 'e.g. 100', min: 10, max: 32768,
    hint: 'Maximum number of processes/threads (TasksMax). Minimum 10.',
  },
]

export default function ResourceLimitsPage() {
  const { id: domainId } = useParams<{ id: string }>()
  const qc = useQueryClient()
  const [form, setForm] = useState<Record<string, string>>({})
  const [saved, setSaved] = useState(false)

  const { data, isLoading } = useQuery<ResourceLimits>({
    queryKey: ['resource-limits', domainId],
    queryFn: () => adminDomains.getResourceLimits(domainId).then((r: any) => r.data),
  })

  useEffect(() => {
    if (!data) return
    const init: Record<string, string> = {}
    FIELDS.forEach(f => {
      const v = data[f.key]
      init[f.key] = v !== null && v !== undefined ? String(v) : ''
    })
    setForm(init)
  }, [data])

  const saveMut = useMutation({
    mutationFn: () => {
      const payload: Record<string, number | null> = {}
      FIELDS.forEach(f => {
        const v = form[f.key]
        payload[f.key] = v !== '' ? parseInt(v, 10) : null
      })
      return adminDomains.setResourceLimits(domainId, payload)
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['resource-limits', domainId] })
      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
    },
  })

  if (isLoading) {
    return (
      <div className="p-6 flex items-center gap-2 text-sm" style={{ color: 'var(--nc-text-3)' }}>
        <span className="animate-spin inline-block w-4 h-4 border-2 border-current border-t-transparent rounded-full" />
        Loading limits…
      </div>
    )
  }

  return (
    <div className="p-6 max-w-lg">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: 'var(--nc-bg-hover)' }}>
          <Gauge size={16} strokeWidth={1.5} style={{ color: '#6366f1' }} />
        </div>
        <div>
          <h1 className="text-base font-semibold" style={{ color: 'var(--nc-text)' }}>Resource Limits</h1>
          <p className="text-xs" style={{ color: 'var(--nc-text-3)' }}>
            Isolate domain resource usage via cgroups v2. Leave blank for unlimited.
          </p>
        </div>
      </div>

      {/* Info banner */}
      <div className="alert alert-info mb-5 flex items-start gap-2">
        <Info size={14} className="flex-shrink-0 mt-0.5" />
        <span>
          Limits are enforced at the OS level using systemd slice units (cgroups v2).
          Changes apply within seconds — no restart required.
        </span>
      </div>

      <div className="card p-5 space-y-5">
        {FIELDS.map(field => {
          const Icon = field.icon
          const val = form[field.key] ?? ''
          return (
            <div key={field.key}>
              <label className="flex items-center gap-1.5 text-xs font-medium mb-1.5"
                     style={{ color: 'var(--nc-text-3)' }}>
                <Icon size={12} strokeWidth={1.5} />
                {field.label}
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  className="input flex-1"
                  value={val}
                  min={field.min}
                  max={field.max}
                  placeholder={`${field.placeholder} (blank = unlimited)`}
                  onChange={e => setForm(f => ({ ...f, [field.key]: e.target.value }))}
                />
                <span className="text-xs font-mono px-2 py-1 rounded" style={{
                  background: 'var(--nc-bg-hover)', color: 'var(--nc-text-3)', whiteSpace: 'nowrap',
                }}>
                  {val ? `${val} ${field.unit}` : '∞ unlimited'}
                </span>
              </div>
              <p className="text-[11px] mt-1" style={{ color: 'var(--nc-text-3)' }}>{field.hint}</p>
            </div>
          )
        })}

        {saveMut.isError && (
          <div className="alert alert-danger">Failed to save limits. Check values and try again.</div>
        )}

        <button
          className="btn btn-primary w-full"
          disabled={saveMut.isPending}
          onClick={() => { setSaved(false); saveMut.mutate() }}
        >
          {saveMut.isPending ? 'Applying…' : saved ? '✓ Applied' : 'Apply Limits'}
        </button>
      </div>

      {/* Current limits summary */}
      {data && (
        <div className="card p-4 mt-4">
          <p className="text-[10px] font-semibold uppercase tracking-widest mb-3"
             style={{ color: 'var(--nc-text-3)' }}>Current Active Limits</p>
          <div className="grid grid-cols-2 gap-2">
            {FIELDS.map(f => {
              const v = data[f.key]
              return (
                <div key={f.key} className="flex items-center gap-2 p-2 rounded"
                     style={{ background: 'var(--nc-bg-hover)' }}>
                  <f.icon size={12} strokeWidth={1.5} style={{ color: '#6366f1' }} />
                  <div>
                    <p className="text-[10px]" style={{ color: 'var(--nc-text-3)' }}>{f.label}</p>
                    <p className="text-xs font-mono font-semibold" style={{ color: 'var(--nc-text)' }}>
                      {v !== null && v !== undefined ? `${v} ${f.unit}` : '∞'}
                    </p>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
