'use client'
import { useParams } from 'next/navigation'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { adminServices } from '@/lib/api'
import { RotateCcw, Play, Pause } from 'lucide-react'

type Service = {
  name: string
  loaded: boolean
  active: string
  running: boolean
  description: string
}

export default function ServicesPage() {
  const { id: serverId } = useParams<{ id: string }>()
  const qc = useQueryClient()

  const { data: services = [], isLoading, error } = useQuery<Service[]>({
    queryKey: ['services', serverId],
    queryFn: () => adminServices.list(serverId).then(r => r.data ?? []),
    refetchInterval: 30_000,
  })

  const restart = useMutation({ mutationFn: (name: string) => adminServices.restart(serverId, name), onSuccess: () => qc.invalidateQueries({ queryKey: ['services', serverId] }) })
  const enable  = useMutation({ mutationFn: (name: string) => adminServices.enable(serverId, name),  onSuccess: () => qc.invalidateQueries({ queryKey: ['services', serverId] }) })
  const disable = useMutation({ mutationFn: (name: string) => adminServices.disable(serverId, name), onSuccess: () => qc.invalidateQueries({ queryKey: ['services', serverId] }) })

  return (
    <div className="p-6">
      <h2 className="text-base font-semibold text-white mb-4">System Services</h2>

      {isLoading && <p className="text-sm text-gray-500">Loading…</p>}
      {error && <p className="text-sm text-red-400">Failed to load services — agent may be offline.</p>}

      {!isLoading && services.length === 0 && !error && (
        <p className="text-sm text-gray-500">No services reported by agent.</p>
      )}

      {services.length > 0 && (
        <div className="bg-gray-900 border border-gray-800 rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-800 text-xs text-gray-500 uppercase tracking-wide">
                <th className="text-left px-4 py-3">Service</th>
                <th className="text-left px-4 py-3">State</th>
                <th className="text-left px-4 py-3">Description</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {services.map(svc => (
                <tr key={svc.name} className="border-b border-gray-800/60 last:border-0 hover:bg-gray-800/20">
                  <td className="px-4 py-3 font-mono text-xs text-gray-200">{svc.name}</td>
                  <td className="px-4 py-3">
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                      svc.running ? 'bg-emerald-950 text-emerald-400' : 'bg-gray-800 text-gray-500'
                    }`}>
                      {svc.active ?? (svc.running ? 'active' : 'inactive')}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-500 text-xs">{svc.description ?? '—'}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center gap-2 justify-end">
                      <button
                        onClick={() => restart.mutate(svc.name)}
                        disabled={restart.isPending}
                        title="Restart"
                        className="text-gray-500 hover:text-indigo-400 transition-colors"
                      >
                        <RotateCcw size={13} />
                      </button>
                      <button
                        onClick={() => (svc.running ? disable : enable).mutate(svc.name)}
                        title={svc.running ? 'Disable' : 'Enable'}
                        className={svc.running ? 'text-gray-500 hover:text-yellow-400' : 'text-gray-500 hover:text-emerald-400'}
                      >
                        {svc.running ? <Pause size={13} /> : <Play size={13} />}
                      </button>
                    </div>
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
