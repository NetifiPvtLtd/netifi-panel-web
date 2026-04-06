'use client'
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { adminApi } from '@/lib/api'
import { Plus, Trash2, RefreshCw, ShieldAlert, ShieldCheck } from 'lucide-react'

type IPPool = {
  id: string
  ip_address: string
  label: string
  enabled: boolean
  score: number
  bounce_rate: number
  complaint_rate: number
  blacklisted: boolean
  blacklist_detail: string | null
  postmaster_rep: string
  snds_status: string
  last_checked_at: string | null
}

export default function MailIPPoolPage() {
  const qc = useQueryClient()
  const [serverId, setServerId] = useState('')
  const [showAdd, setShowAdd] = useState(false)
  const [form, setForm] = useState({ ip_address: '', label: '' })
  const [err, setErr] = useState('')

  const { data: servers = [] } = useQuery({
    queryKey: ['admin-servers-list'],
    queryFn: () => adminApi.get('/admin/servers').then(r => r.data?.servers ?? []),
  })

  const { data: pool = [], isLoading, refetch } = useQuery({
    queryKey: ['admin-mail-ip-pool', serverId],
    queryFn: () => adminApi.get(`/admin/servers/${serverId}/mail/ip-pool`).then(r => r.data as IPPool[]),
    enabled: !!serverId,
  })

  const addIP = useMutation({
    mutationFn: () => adminApi.post(`/admin/servers/${serverId}/mail/ip-pool`, form),
    onSuccess: () => { setShowAdd(false); setForm({ ip_address: '', label: '' }); qc.invalidateQueries({ queryKey: ['admin-mail-ip-pool', serverId] }) },
    onError: (e: any) => setErr(e?.response?.data || 'Error'),
  })

  const removeIP = useMutation({
    mutationFn: (id: string) => adminApi.delete(`/admin/servers/${serverId}/mail/ip-pool/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-mail-ip-pool', serverId] }),
  })

  const checkBL = useMutation({
    mutationFn: (id: string) => adminApi.post(`/admin/servers/${serverId}/mail/ip-pool/${id}/check-blacklists`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-mail-ip-pool', serverId] }),
  })

  const scoreColor = (s: number) =>
    s < 0.3 ? 'text-green-400' : s < 0.6 ? 'text-yellow-400' : 'text-red-400'

  return (
    <div className="p-8 max-w-5xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold text-gray-100">Mail IP Pool</h1>
          <p className="text-sm text-gray-400 mt-1">Manage outbound mail IPs. Lower score = better reputation.</p>
        </div>
        <button onClick={() => refetch()} className="flex items-center gap-2 px-3 py-1.5 bg-gray-800 text-gray-300 text-xs rounded hover:bg-gray-700">
          <RefreshCw size={13} /> Refresh
        </button>
      </div>

      {/* Server selector */}
      <div className="mb-5">
        <select
          className="bg-gray-900 border border-gray-700 rounded px-3 py-2 text-sm text-gray-100 outline-none focus:border-indigo-500"
          value={serverId} onChange={e => setServerId(e.target.value)}
        >
          <option value="">Select server…</option>
          {servers.map((s: any) => <option key={s.id} value={s.id}>{s.name} ({s.hostname})</option>)}
        </select>
      </div>

      {!serverId ? null : (
        <div className="bg-gray-900 border border-gray-800 rounded-lg overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-gray-800">
            <span className="text-sm font-medium text-gray-100">IP Addresses</span>
            <button onClick={() => setShowAdd(v => !v)} className="flex items-center gap-1 text-xs text-indigo-400 hover:text-indigo-300">
              <Plus size={13} /> Add IP
            </button>
          </div>

          {showAdd && (
            <div className="p-4 border-b border-gray-800 bg-gray-950/50 flex gap-3 items-end">
              <div>
                <label className="block text-xs text-gray-400 mb-1">IP Address</label>
                <input className="bg-gray-900 border border-gray-700 rounded px-3 py-1.5 text-sm text-gray-100 outline-none focus:border-indigo-500 w-44"
                  placeholder="1.2.3.4" value={form.ip_address} onChange={e => setForm(f => ({ ...f, ip_address: e.target.value }))} />
              </div>
              <div>
                <label className="block text-xs text-gray-400 mb-1">Label</label>
                <input className="bg-gray-900 border border-gray-700 rounded px-3 py-1.5 text-sm text-gray-100 outline-none focus:border-indigo-500 w-44"
                  placeholder="Primary outbound" value={form.label} onChange={e => setForm(f => ({ ...f, label: e.target.value }))} />
              </div>
              {err && <p className="text-xs text-red-400 self-center">{err}</p>}
              <button onClick={() => addIP.mutate()} disabled={!form.ip_address || addIP.isPending}
                className="px-3 py-1.5 bg-indigo-600 text-white text-xs rounded hover:bg-indigo-500 disabled:opacity-50">
                {addIP.isPending ? 'Adding…' : 'Add'}
              </button>
              <button onClick={() => setShowAdd(false)} className="px-3 py-1.5 bg-gray-800 text-gray-300 text-xs rounded hover:bg-gray-700">Cancel</button>
            </div>
          )}

          {isLoading ? (
            <div className="px-4 py-6 text-sm text-gray-400">Loading…</div>
          ) : pool.length === 0 ? (
            <div className="px-4 py-10 text-center text-xs text-gray-500">No IPs in pool. Add at least one outbound IP.</div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-800 text-xs text-gray-500">
                  <th className="px-4 py-2.5 text-left font-medium">IP Address</th>
                  <th className="px-4 py-2.5 text-left font-medium">Label</th>
                  <th className="px-4 py-2.5 text-left font-medium">Score</th>
                  <th className="px-4 py-2.5 text-left font-medium">Bounce</th>
                  <th className="px-4 py-2.5 text-left font-medium">Complaint</th>
                  <th className="px-4 py-2.5 text-left font-medium">Blacklist</th>
                  <th className="px-4 py-2.5 text-left font-medium">Google Rep</th>
                  <th className="px-4 py-2.5 text-left font-medium">Last Check</th>
                  <th className="px-4 py-2.5 text-left font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {pool.map(ip => (
                  <tr key={ip.id} className="border-b border-gray-800 last:border-0 hover:bg-gray-800/30">
                    <td className="px-4 py-3 font-mono text-sm text-gray-200">{ip.ip_address}</td>
                    <td className="px-4 py-3 text-xs text-gray-400">{ip.label || '—'}</td>
                    <td className={`px-4 py-3 text-xs font-semibold ${scoreColor(ip.score)}`}>
                      {(ip.score * 100).toFixed(0)}%
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-400">{(ip.bounce_rate * 100).toFixed(1)}%</td>
                    <td className="px-4 py-3 text-xs text-gray-400">{(ip.complaint_rate * 100).toFixed(2)}%</td>
                    <td className="px-4 py-3">
                      {ip.blacklisted ? (
                        <span className="flex items-center gap-1 text-xs text-red-400">
                          <ShieldAlert size={12} /> Listed
                          {ip.blacklist_detail && <span className="text-gray-500" title={ip.blacklist_detail}>({ip.blacklist_detail})</span>}
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-xs text-green-400"><ShieldCheck size={12} /> Clean</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <span className={`capitalize ${
                        ip.postmaster_rep === 'high'   ? 'text-green-400' :
                        ip.postmaster_rep === 'medium' ? 'text-yellow-400' :
                        ip.postmaster_rep === 'low'    ? 'text-orange-400' :
                        ip.postmaster_rep === 'bad'    ? 'text-red-400' : 'text-gray-500'
                      }`}>{ip.postmaster_rep}</span>
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-500">
                      {ip.last_checked_at ? new Date(ip.last_checked_at).toLocaleString() : 'Never'}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <button onClick={() => checkBL.mutate(ip.id)} disabled={checkBL.isPending}
                          title="Check blacklists now"
                          className="text-xs text-indigo-400 hover:text-indigo-300 px-2 py-1 rounded hover:bg-indigo-900/20 disabled:opacity-50">
                          {checkBL.isPending ? '…' : 'Check'}
                        </button>
                        <button onClick={() => removeIP.mutate(ip.id)}
                          className="text-xs text-red-400 hover:text-red-300 px-2 py-1 rounded hover:bg-red-900/20">
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {pool.length > 0 && (
        <div className="mt-4 text-xs text-gray-500 space-y-1">
          <p>Score = 0.4 × bounce rate + 0.3 × complaint rate + 0.3 × blacklisted</p>
          <p>The lowest-score non-blacklisted IP is used for all outbound mail. Scores are updated on each blacklist check.</p>
        </div>
      )}
    </div>
  )
}
