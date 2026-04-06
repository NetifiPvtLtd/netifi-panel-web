'use client'
import { useQuery } from '@tanstack/react-query'
import { servers, domains } from '@/lib/api'

export default function AdminDashboard() {
  const { data: serverData } = useQuery({ queryKey: ['servers'], queryFn: () => servers.list().then(r => r.data) })
  const { data: domainData } = useQuery({ queryKey: ['domains'], queryFn: () => domains.list().then(r => r.data) })

  const stats = [
    { label: 'Servers',    value: serverData?.length ?? '–' },
    { label: 'Domains',    value: domainData?.length ?? '–' },
    { label: 'Online',     value: serverData?.filter((s: any) => s.status === 'online').length ?? '–' },
    { label: 'Suspended',  value: domainData?.filter((d: any) => d.status === 'suspended').length ?? '–' },
  ]

  return (
    <div className="p-6">
      <h1 className="text-xl font-semibold text-white mb-6">Dashboard</h1>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {stats.map(s => (
          <div key={s.label} className="bg-gray-900 border border-gray-800 rounded-lg p-5">
            <p className="text-3xl font-bold text-white">{s.value}</p>
            <p className="text-sm text-gray-400 mt-1">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Recent servers */}
        <div className="bg-gray-900 border border-gray-800 rounded-lg p-5">
          <h2 className="text-sm font-medium text-gray-300 mb-4">Servers</h2>
          {serverData?.length === 0 && <p className="text-sm text-gray-600">No servers added yet.</p>}
          <ul className="space-y-2">
            {serverData?.slice(0, 5).map((srv: any) => (
              <li key={srv.id} className="flex items-center justify-between text-sm">
                <span className="text-gray-200">{srv.name}</span>
                <StatusBadge status={srv.status} />
              </li>
            ))}
          </ul>
        </div>

        {/* Recent domains */}
        <div className="bg-gray-900 border border-gray-800 rounded-lg p-5">
          <h2 className="text-sm font-medium text-gray-300 mb-4">Recent Domains</h2>
          {domainData?.length === 0 && <p className="text-sm text-gray-600">No domains yet.</p>}
          <ul className="space-y-2">
            {domainData?.slice(0, 5).map((d: any) => (
              <li key={d.id} className="flex items-center justify-between text-sm">
                <span className="text-gray-200">{d.domain_name}</span>
                <StatusBadge status={d.status} />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}

function StatusBadge({ status }: { status: string }) {
  const colors: Record<string, string> = {
    online: 'bg-green-900 text-green-300',
    active: 'bg-green-900 text-green-300',
    offline: 'bg-red-900 text-red-300',
    suspended: 'bg-yellow-900 text-yellow-300',
    unknown: 'bg-gray-800 text-gray-400',
    provisioning: 'bg-blue-900 text-blue-300',
    pending: 'bg-blue-900 text-blue-300',
  }
  return (
    <span className={`text-xs px-2 py-0.5 rounded-full ${colors[status] ?? 'bg-gray-800 text-gray-400'}`}>
      {status}
    </span>
  )
}
