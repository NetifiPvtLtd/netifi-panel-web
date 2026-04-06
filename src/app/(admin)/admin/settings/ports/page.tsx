'use client'
import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Settings2 } from 'lucide-react'

interface PortConfig {
  admin_port: number
  panel_port: number
  agent_port: number
}

const DEFAULTS: PortConfig = { admin_port: 8080, panel_port: 8081, agent_port: 8181 }

export default function ConfigurePortsPage() {
  const [config, setConfig] = useState<PortConfig>(DEFAULTS)
  const [saved, setSaved] = useState(false)

  const mut = useMutation({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    mutationFn: async () => { await fetch('/api/v1/admin/settings/ports', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(config) }) },
    onSuccess: () => setSaved(true),
  })

  const ports = [
    { key: 'admin_port' as const,  label: 'Admin API Port',  desc: 'Port for the admin control plane API (core)' },
    { key: 'panel_port' as const,  label: 'Panel API Port',  desc: 'Port for the domain user panel API (core)' },
    { key: 'agent_port' as const,  label: 'Agent Port',      desc: 'Default port agents listen on (per-server override possible)' },
  ]

  return (
    <div className="p-6 max-w-lg">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: 'var(--nc-bg-hover)' }}>
          <Settings2 size={16} strokeWidth={1.5} style={{ color: '#6366f1' }} />
        </div>
        <div>
          <h1 className="text-base font-semibold" style={{ color: 'var(--nc-text)' }}>Configure Ports</h1>
          <p className="text-xs" style={{ color: 'var(--nc-text-3)' }}>Admin API, Panel API, and Agent port settings</p>
        </div>
      </div>

      <div className="alert alert-warn">Changes take effect after restarting the core service.</div>

      {saved && <div className="alert alert-success">Port configuration saved.</div>}

      <div className="card p-5 space-y-5">
        {ports.map(p => (
          <div key={p.key}>
            <label className="block text-xs font-medium mb-0.5" style={{ color: 'var(--nc-text)' }}>{p.label}</label>
            <p className="text-xs mb-2" style={{ color: 'var(--nc-text-3)' }}>{p.desc}</p>
            <input
              type="number"
              className="input"
              min={1024} max={65535}
              value={config[p.key]}
              onChange={e => { setSaved(false); setConfig(prev => ({ ...prev, [p.key]: Number(e.target.value) })) }}
            />
          </div>
        ))}

        <div className="flex items-center gap-3 pt-2" style={{ borderTop: '1px solid var(--nc-border)' }}>
          <button
            className="btn btn-primary btn-sm"
            disabled={mut.isPending}
            onClick={() => mut.mutate()}
          >
            {mut.isPending ? 'Saving…' : 'Save Configuration'}
          </button>
          <button className="btn btn-ghost btn-sm" onClick={() => { setConfig(DEFAULTS); setSaved(false) }}>
            Reset to defaults
          </button>
        </div>
      </div>
    </div>
  )
}
