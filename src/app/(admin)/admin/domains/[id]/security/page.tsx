'use client'
import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { adminSiteSecurity } from '@/lib/api'
import { ShieldCheck, Save, CheckCircle } from 'lucide-react'

interface SiteSecurity {
  ip_block_list: string
  bot_block: boolean
  basic_auth: boolean
  basic_auth_user: string
  cloudflare_only: boolean
}

const defaultForm = (): SiteSecurity & { basic_auth_pass: string } => ({
  ip_block_list: '',
  bot_block: false,
  basic_auth: false,
  basic_auth_user: '',
  basic_auth_pass: '',
  cloudflare_only: false,
})

export default function DomainSecurityPage() {
  const { id: domainId } = useParams<{ id: string }>()
  const qc = useQueryClient()
  const [saved, setSaved] = useState(false)
  const [form, setForm] = useState(defaultForm())

  const { data, isLoading } = useQuery({
    queryKey: ['site-security', domainId],
    queryFn: () => adminSiteSecurity.get(domainId).then(r => r.data as SiteSecurity),
  })

  useEffect(() => {
    if (data) setForm(f => ({ ...f, ...data, basic_auth_pass: '' }))
  }, [data])

  const set = (key: string, value: unknown) =>
    setForm(f => ({ ...f, [key]: value }))

  const saveMut = useMutation({
    mutationFn: () => adminSiteSecurity.put(domainId, form),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['site-security', domainId] })
      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
    },
  })

  if (isLoading) return <div className="p-6 text-gray-500 text-sm">Loading…</div>

  return (
    <div className="p-6 max-w-2xl space-y-6">
      <div className="flex items-center gap-2 mb-2">
        <ShieldCheck size={18} className="text-indigo-400" />
        <h1 className="text-xl font-semibold text-white">Site Security</h1>
      </div>

      {/* IP Block List */}
      <div className="bg-gray-900 border border-gray-800 rounded-lg p-5">
        <h2 className="text-sm font-medium text-white mb-1">IP Block List</h2>
        <p className="text-xs text-gray-500 mb-3">One IP or CIDR per line (e.g. 1.2.3.4 or 10.0.0.0/8). Blocked IPs receive 403.</p>
        <textarea
          value={form.ip_block_list}
          onChange={e => set('ip_block_list', e.target.value)}
          rows={5}
          placeholder={"1.2.3.4\n10.0.0.0/8"}
          className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white font-mono focus:outline-none focus:border-indigo-500 resize-y"
        />
      </div>

      {/* Bot Blocking */}
      <div className="bg-gray-900 border border-gray-800 rounded-lg p-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-medium text-white">Bot Blocking</h2>
            <p className="text-xs text-gray-500 mt-0.5">Block common bad-bot user agents (Masscan, Nikto, Nmap, SQLMap, AhrefsBot, etc.)</p>
          </div>
          <label className="relative inline-flex items-center cursor-pointer">
            <input type="checkbox" className="sr-only peer" checked={form.bot_block}
              onChange={e => set('bot_block', e.target.checked)} />
            <div className="w-10 h-5 bg-gray-700 peer-checked:bg-indigo-600 rounded-full transition-colors peer-checked:after:translate-x-5 after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-transform" />
          </label>
        </div>
      </div>

      {/* Cloudflare-Only */}
      <div className="bg-gray-900 border border-gray-800 rounded-lg p-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-medium text-white">Cloudflare-Only Mode</h2>
            <p className="text-xs text-gray-500 mt-0.5">Allow traffic only from Cloudflare IP ranges. All other IPs receive 403.</p>
          </div>
          <label className="relative inline-flex items-center cursor-pointer">
            <input type="checkbox" className="sr-only peer" checked={form.cloudflare_only}
              onChange={e => set('cloudflare_only', e.target.checked)} />
            <div className="w-10 h-5 bg-gray-700 peer-checked:bg-indigo-600 rounded-full transition-colors peer-checked:after:translate-x-5 after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-transform" />
          </label>
        </div>
      </div>

      {/* Basic Auth */}
      <div className="bg-gray-900 border border-gray-800 rounded-lg p-5">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="text-sm font-medium text-white">HTTP Basic Authentication</h2>
            <p className="text-xs text-gray-500 mt-0.5">Prompt visitors for a username and password before accessing the site.</p>
          </div>
          <label className="relative inline-flex items-center cursor-pointer">
            <input type="checkbox" className="sr-only peer" checked={form.basic_auth}
              onChange={e => set('basic_auth', e.target.checked)} />
            <div className="w-10 h-5 bg-gray-700 peer-checked:bg-indigo-600 rounded-full transition-colors peer-checked:after:translate-x-5 after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-transform" />
          </label>
        </div>
        {form.basic_auth && (
          <div className="grid grid-cols-2 gap-3 mt-3">
            <div>
              <label className="block text-xs text-gray-400 mb-1.5">Username</label>
              <input type="text" value={form.basic_auth_user}
                onChange={e => set('basic_auth_user', e.target.value)}
                className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500" />
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1.5">Password <span className="text-gray-600">(leave blank to keep current)</span></label>
              <input type="password" value={form.basic_auth_pass}
                onChange={e => set('basic_auth_pass', e.target.value)}
                placeholder="••••••••"
                className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500" />
            </div>
          </div>
        )}
      </div>

      {saveMut.isError && (
        <p className="text-red-400 text-sm">{(saveMut.error as any)?.response?.data?.error ?? 'Failed to save'}</p>
      )}

      <div className="flex items-center gap-3">
        <button
          onClick={() => saveMut.mutate()}
          disabled={saveMut.isPending}
          className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm px-5 py-2 rounded transition-colors"
        >
          <Save size={13} /> {saveMut.isPending ? 'Applying…' : 'Save & Apply'}
        </button>
        {saved && (
          <span className="flex items-center gap-1.5 text-green-400 text-sm">
            <CheckCircle size={14} /> Applied
          </span>
        )}
      </div>
    </div>
  )
}
