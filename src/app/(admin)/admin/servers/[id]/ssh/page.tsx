'use client'
import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import { useQuery, useMutation } from '@tanstack/react-query'
import { adminSSHConfig } from '@/lib/api'
import { Save, CheckCircle } from 'lucide-react'

type SSHConfig = {
  port?: number
  permit_root_login?: string
  password_authentication?: string
  pubkey_authentication?: string
  max_auth_tries?: number
  allow_users?: string
}

export default function SSHPage() {
  const { id: serverId } = useParams<{ id: string }>()
  const [cfg, setCfg] = useState<SSHConfig>({})
  const [saved, setSaved] = useState(false)
  const [err, setErr] = useState('')

  const { data, isLoading } = useQuery<SSHConfig>({
    queryKey: ['ssh-config', serverId],
    queryFn: () => adminSSHConfig.get(serverId).then(r => r.data),
  })

  useEffect(() => { if (data) setCfg(data) }, [data])

  const saveMut = useMutation({
    mutationFn: () => adminSSHConfig.set(serverId, cfg),
    onSuccess: () => { setSaved(true); setErr(''); setTimeout(() => setSaved(false), 3000) },
    onError: (e: any) => setErr(e?.response?.data?.error ?? 'Save failed'),
  })

  const portMut = useMutation({
    mutationFn: () => adminSSHConfig.setPort(serverId, cfg.port ?? 22),
    onSuccess: () => { setSaved(true); setTimeout(() => setSaved(false), 3000) },
  })

  function field(label: string, key: keyof SSHConfig, type: 'text' | 'number' | 'select', opts?: string[]) {
    return (
      <div className="flex items-center gap-3" key={key}>
        <label className="w-52 text-xs text-gray-400 shrink-0">{label}</label>
        {type === 'select' ? (
          <select
            value={(cfg[key] as string) ?? ''}
            onChange={e => setCfg(p => ({ ...p, [key]: e.target.value }))}
            className="flex-1 bg-gray-800 border border-gray-700 text-sm text-white rounded px-3 py-1.5 focus:outline-none focus:border-indigo-500"
          >
            {opts?.map(o => <option key={o}>{o}</option>)}
          </select>
        ) : (
          <input
            type={type}
            value={(cfg[key] as string | number) ?? ''}
            onChange={e => setCfg(p => ({ ...p, [key]: type === 'number' ? Number(e.target.value) : e.target.value }))}
            className="flex-1 bg-gray-800 border border-gray-700 text-sm text-white font-mono rounded px-3 py-1.5 focus:outline-none focus:border-indigo-500"
          />
        )}
      </div>
    )
  }

  return (
    <div className="p-6 max-w-xl">
      <h2 className="text-base font-semibold text-white mb-2">SSH Configuration</h2>
      <p className="text-xs text-gray-500 mb-5">
        Modifies <code className="font-mono text-gray-400">/etc/ssh/sshd_config</code>.
        Config is tested before reload. Changes take effect immediately.
      </p>

      {isLoading && <p className="text-sm text-gray-500">Loading…</p>}

      {!isLoading && (
        <div className="space-y-3">
          {field('SSH Port', 'port', 'number')}
          {field('Permit Root Login', 'permit_root_login', 'select', ['yes', 'no', 'prohibit-password', 'forced-commands-only'])}
          {field('Password Authentication', 'password_authentication', 'select', ['yes', 'no'])}
          {field('Pubkey Authentication', 'pubkey_authentication', 'select', ['yes', 'no'])}
          {field('Max Auth Tries', 'max_auth_tries', 'number')}
          {field('Allow Users', 'allow_users', 'text')}

          {err && <p className="text-xs text-red-400">{err}</p>}

          <div className="flex items-center gap-3 pt-2">
            <button
              onClick={() => saveMut.mutate()}
              disabled={saveMut.isPending}
              className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm px-4 py-2 rounded"
            >
              <Save size={14} />
              {saveMut.isPending ? 'Saving…' : 'Save & Reload SSH'}
            </button>
            {saved && <span className="flex items-center gap-1 text-green-400 text-sm"><CheckCircle size={13} /> Saved</span>}
          </div>

          <div className="mt-4 p-3 bg-yellow-900/20 border border-yellow-900/40 rounded text-xs text-yellow-400">
            ⚠ Changing the SSH port or disabling password auth may lock you out.
            Ensure you have an authorized SSH key before making changes.
          </div>
        </div>
      )}
    </div>
  )
}
