'use client'
import { useState } from 'react'
import { useParams } from 'next/navigation'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { adminSysUpdate } from '@/lib/api'
import { RefreshCw, ArrowUpCircle, CheckCircle } from 'lucide-react'

type UpdateInfo = {
  packages: { name: string; current: string; available: string; security: boolean }[]
  netifi_update?: { current: string; latest: string; available: boolean }
}

export default function UpdatesPage() {
  const { id: serverId } = useParams<{ id: string }>()
  const qc = useQueryClient()
  const [done, setDone] = useState(false)

  const { data, isLoading, refetch } = useQuery<UpdateInfo>({
    queryKey: ['updates', serverId],
    queryFn: () => adminSysUpdate.check(serverId).then(r => r.data),
  })

  const updateAll = useMutation({
    mutationFn: (security: boolean) => adminSysUpdate.updateAll(serverId, security),
    onSuccess: () => { setDone(true); qc.invalidateQueries({ queryKey: ['updates', serverId] }) },
  })

  const updateNetifi = useMutation({
    mutationFn: () => adminSysUpdate.updateNetifi(serverId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['updates', serverId] }),
  })

  const updatePkg = useMutation({
    mutationFn: (pkg: string) => adminSysUpdate.updatePackage(serverId, pkg),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['updates', serverId] }),
  })

  const pkgs = data?.packages ?? []
  const security = pkgs.filter(p => p.security)

  return (
    <div className="p-6 max-w-3xl space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold text-white">System Updates</h2>
        <button
          onClick={() => refetch()}
          className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-white bg-gray-800 px-3 py-1.5 rounded transition-colors"
        >
          <RefreshCw size={12} /> Check Now
        </button>
      </div>

      {/* Netifi agent update */}
      {data?.netifi_update?.available && (
        <div className="bg-indigo-950/40 border border-indigo-800/40 rounded-lg p-4 flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-indigo-300">Netifi Agent Update Available</p>
            <p className="text-xs text-gray-500 mt-0.5">
              {data.netifi_update.current} → {data.netifi_update.latest}
            </p>
          </div>
          <button
            onClick={() => updateNetifi.mutate()}
            disabled={updateNetifi.isPending}
            className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs px-3 py-1.5 rounded"
          >
            {updateNetifi.isPending ? 'Updating…' : 'Update Agent'}
          </button>
        </div>
      )}

      {/* Bulk actions */}
      {pkgs.length > 0 && (
        <div className="flex gap-3">
          <button
            onClick={() => updateAll.mutate(false)}
            disabled={updateAll.isPending}
            className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm px-4 py-2 rounded transition-colors"
          >
            <ArrowUpCircle size={14} />
            {updateAll.isPending ? 'Updating…' : `Update All (${pkgs.length})`}
          </button>
          {security.length > 0 && (
            <button
              onClick={() => updateAll.mutate(true)}
              disabled={updateAll.isPending}
              className="flex items-center gap-2 bg-red-700/80 hover:bg-red-700 disabled:opacity-50 text-white text-sm px-4 py-2 rounded transition-colors"
            >
              Security Only ({security.length})
            </button>
          )}
          {done && <span className="flex items-center gap-1 text-green-400 text-sm"><CheckCircle size={13} /> Done</span>}
        </div>
      )}

      {isLoading && <p className="text-sm text-gray-500">Checking for updates…</p>}

      {!isLoading && pkgs.length === 0 && (
        <div className="bg-gray-900 border border-gray-800 rounded-lg p-8 text-center text-gray-500 text-sm">
          <CheckCircle size={24} className="text-emerald-500 mx-auto mb-2" />
          System is up to date.
        </div>
      )}

      {pkgs.length > 0 && (
        <div className="bg-gray-900 border border-gray-800 rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-800 text-xs text-gray-500 uppercase tracking-wide">
                <th className="text-left px-4 py-3">Package</th>
                <th className="text-left px-4 py-3">Current</th>
                <th className="text-left px-4 py-3">Available</th>
                <th className="text-left px-4 py-3">Type</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {pkgs.map(pkg => (
                <tr key={pkg.name} className="border-b border-gray-800/60 last:border-0 hover:bg-gray-800/20">
                  <td className="px-4 py-3 font-mono text-xs text-gray-200">{pkg.name}</td>
                  <td className="px-4 py-3 font-mono text-xs text-gray-500">{pkg.current}</td>
                  <td className="px-4 py-3 font-mono text-xs text-emerald-400">{pkg.available}</td>
                  <td className="px-4 py-3">
                    {pkg.security
                      ? <span className="text-xs bg-red-950 text-red-400 px-2 py-0.5 rounded-full">Security</span>
                      : <span className="text-xs text-gray-600">Regular</span>}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => updatePkg.mutate(pkg.name)}
                      className="text-xs text-indigo-400 hover:text-indigo-300"
                    >
                      Update
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
