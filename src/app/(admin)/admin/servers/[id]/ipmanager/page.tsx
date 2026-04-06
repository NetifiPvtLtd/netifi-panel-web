'use client'
import { useState } from 'react'
import { useParams } from 'next/navigation'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { adminIPManager } from '@/lib/api'
import { Plus, Trash2 } from 'lucide-react'

type IPEntry = { interface: string; address: string; cidr: string; type: string }
type IPMap = Record<string, IPEntry[]>

export default function IPManagerPage() {
  const { id: serverId } = useParams<{ id: string }>()
  const qc = useQueryClient()
  const [cidr, setCidr] = useState('')
  const [iface, setIface] = useState('eth0')
  const [err, setErr] = useState('')

  const { data: ipMap = {}, isLoading } = useQuery<IPMap>({
    queryKey: ['ips', serverId],
    queryFn: () => adminIPManager.list(serverId).then(r => r.data ?? {}),
  })

  const allIfaces = Object.keys(ipMap)

  const addMut = useMutation({
    mutationFn: () => adminIPManager.add(serverId, cidr, iface),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['ips', serverId] }); setCidr(''); setErr('') },
    onError: (e: any) => setErr(e?.response?.data?.error ?? 'Failed to add IP'),
  })

  const removeMut = useMutation({
    mutationFn: ({ cidr, iface }: { cidr: string; iface: string }) =>
      adminIPManager.remove(serverId, cidr, iface),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['ips', serverId] }),
  })

  return (
    <div className="p-6 max-w-3xl space-y-5">
      <h2 className="text-base font-semibold text-white">IP Manager</h2>
      <p className="text-xs text-yellow-400 bg-yellow-900/20 border border-yellow-900/40 rounded px-3 py-2">
        ⚠ IP changes apply immediately via NetworkManager and persist across reboots.
      </p>

      {isLoading && <p className="text-sm text-gray-500">Loading…</p>}

      {/* Interface tables */}
      {allIfaces.map(ifaceName => (
        <div key={ifaceName} className="bg-gray-900 border border-gray-800 rounded-lg overflow-hidden">
          <div className="px-4 py-2.5 border-b border-gray-800 flex items-center gap-2">
            <span className="font-mono text-sm text-gray-200">{ifaceName}</span>
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs text-gray-500 uppercase tracking-wide border-b border-gray-800">
                <th className="text-left px-4 py-2">Address / CIDR</th>
                <th className="text-left px-4 py-2">Type</th>
                <th className="px-4 py-2" />
              </tr>
            </thead>
            <tbody>
              {ipMap[ifaceName].map(entry => (
                <tr key={entry.cidr} className="border-b border-gray-800/50 last:border-0 hover:bg-gray-800/20">
                  <td className="px-4 py-2.5 font-mono text-xs text-gray-200">{entry.cidr}</td>
                  <td className="px-4 py-2.5">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${
                      entry.type === 'primary' ? 'bg-blue-950 text-blue-400' :
                      entry.type === 'private'  ? 'bg-emerald-950 text-emerald-400' :
                      'bg-gray-800 text-gray-400'
                    }`}>{entry.type}</span>
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    {entry.type !== 'primary' && (
                      <button
                        onClick={() => removeMut.mutate({ cidr: entry.cidr, iface: ifaceName })}
                        disabled={removeMut.isPending}
                        className="text-gray-600 hover:text-red-400 transition-colors"
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}

      {/* Add IP */}
      <div className="bg-gray-900 border border-gray-800 rounded-lg p-5">
        <h3 className="text-sm font-medium text-white mb-4">Add IP Address</h3>
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div>
            <label className="block text-xs text-gray-500 mb-1">IP / CIDR</label>
            <input
              value={cidr}
              onChange={e => setCidr(e.target.value)}
              placeholder="1.2.3.4/24"
              className="w-full bg-gray-800 border border-gray-700 text-sm text-white rounded px-3 py-2 focus:outline-none focus:border-indigo-500"
            />
            <p className="text-[10px] text-gray-600 mt-1">e.g. 95.179.210.55/24</p>
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">Interface</label>
            <select
              value={iface}
              onChange={e => setIface(e.target.value)}
              className="w-full bg-gray-800 border border-gray-700 text-sm text-white rounded px-3 py-2 focus:outline-none focus:border-indigo-500"
            >
              {allIfaces.length > 0
                ? allIfaces.map(i => <option key={i}>{i}</option>)
                : <><option>eth0</option><option>eth1</option></>
              }
            </select>
          </div>
        </div>
        {err && <p className="text-xs text-red-400 mb-3">{err}</p>}
        <button
          onClick={() => addMut.mutate()}
          disabled={addMut.isPending || !cidr}
          className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm px-4 py-2 rounded transition-colors"
        >
          <Plus size={14} />
          {addMut.isPending ? 'Adding…' : 'Add IP'}
        </button>
        <p className="text-xs text-gray-600 mt-3">
          Changes persist via NetworkManager. New IPs immediately appear in Domain → Change IP.
        </p>
      </div>
    </div>
  )
}
