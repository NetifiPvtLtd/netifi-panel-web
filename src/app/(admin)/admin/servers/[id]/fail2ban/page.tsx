'use client'
import { useState } from 'react'
import { useParams } from 'next/navigation'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { adminFail2ban } from '@/lib/api'
import { ShieldOff } from 'lucide-react'

type BanEntry = {
  id: string
  ip: string
  jail?: string
  reason?: string
  created_at: string
}

export default function Fail2banPage() {
  const { id: serverId } = useParams<{ id: string }>()
  const qc = useQueryClient()

  const { data: bans = [], isLoading } = useQuery<BanEntry[]>({
    queryKey: ['fail2ban', serverId],
    queryFn: () => adminFail2ban.list(serverId).then(r => r.data ?? []),
    refetchInterval: 30_000,
  })

  const unban = useMutation({
    mutationFn: (id: string) => adminFail2ban.unban(serverId, id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['fail2ban', serverId] }),
  })

  const [showBan, setShowBan] = useState(false)
  const [banIp, setBanIp] = useState('')
  const [banJail, setBanJail] = useState('sshd')

  const ban = useMutation({
    mutationFn: () => adminFail2ban.ban(serverId, banIp, banJail),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['fail2ban', serverId] }); setBanIp(''); setShowBan(false) },
  })

  return (
    <div className="p-6 max-w-3xl space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold text-white">Fail2ban</h2>
        <button
          onClick={() => setShowBan(s => !s)}
          className="text-xs bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1.5 rounded"
        >
          + Ban IP
        </button>
      </div>

      {showBan && (
        <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 space-y-3">
          <p className="text-sm font-medium text-white">Manually Ban IP</p>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-gray-500 block mb-1">IP Address</label>
              <input
                value={banIp}
                onChange={e => setBanIp(e.target.value)}
                placeholder="1.2.3.4"
                className="w-full bg-gray-800 border border-gray-700 text-sm text-white rounded px-3 py-1.5 focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="text-xs text-gray-500 block mb-1">Jail</label>
              <input
                value={banJail}
                onChange={e => setBanJail(e.target.value)}
                placeholder="sshd"
                className="w-full bg-gray-800 border border-gray-700 text-sm text-white rounded px-3 py-1.5 focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => ban.mutate()}
              disabled={ban.isPending || !banIp}
              className="bg-red-700 hover:bg-red-600 disabled:opacity-50 text-white text-xs px-3 py-1.5 rounded"
            >
              {ban.isPending ? 'Banning…' : 'Ban'}
            </button>
            <button onClick={() => setShowBan(false)} className="text-gray-500 text-xs px-3 py-1.5">Cancel</button>
          </div>
        </div>
      )}

      <div className="bg-gray-900 border border-gray-800 rounded-lg overflow-hidden">
        <div className="px-4 py-2.5 border-b border-gray-800 flex items-center justify-between">
          <span className="text-xs text-gray-500 uppercase tracking-wide">Banned IPs</span>
          <span className="text-xs text-gray-600">{bans.length} total</span>
        </div>
        {isLoading && <p className="px-4 py-4 text-xs text-gray-600">Loading…</p>}
        {!isLoading && bans.length === 0 && (
          <p className="px-4 py-4 text-xs text-gray-600">No IPs currently banned.</p>
        )}
        {bans.length > 0 && (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs text-gray-500 uppercase tracking-wide border-b border-gray-800">
                <th className="text-left px-4 py-2.5">IP Address</th>
                <th className="text-left px-4 py-2.5">Jail</th>
                <th className="text-left px-4 py-2.5">Reason</th>
                <th className="text-left px-4 py-2.5">Banned At</th>
                <th className="px-4 py-2.5" />
              </tr>
            </thead>
            <tbody>
              {bans.map(b => (
                <tr key={b.id} className="border-b border-gray-800/50 last:border-0 hover:bg-gray-800/20">
                  <td className="px-4 py-2.5 font-mono text-xs text-gray-200">{b.ip}</td>
                  <td className="px-4 py-2.5 font-mono text-xs text-gray-400">{b.jail ?? '—'}</td>
                  <td className="px-4 py-2.5 text-xs text-gray-500">{b.reason ?? '—'}</td>
                  <td className="px-4 py-2.5 text-xs text-gray-500">{new Date(b.created_at).toLocaleString()}</td>
                  <td className="px-4 py-2.5 text-right">
                    <button
                      onClick={() => unban.mutate(b.id)}
                      disabled={unban.isPending}
                      className="flex items-center gap-1 text-xs text-gray-500 hover:text-emerald-400 transition-colors ml-auto"
                    >
                      <ShieldOff size={12} /> Unban
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
