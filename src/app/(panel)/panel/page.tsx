'use client'
import { useQuery } from '@tanstack/react-query'
import { panelDatabases, panelSubdomains } from '@/lib/api'
import { usePanelAuth } from '@/stores/panelAuthStore'

export default function PanelDashboard() {
  const { user } = usePanelAuth()
  const { data: dbs } = useQuery({
    queryKey: ['panel-databases'],
    queryFn: () => panelDatabases.list().then(r => r.data),
    enabled: user?.permissions.can_manage_databases,
  })
  const { data: subs } = useQuery({
    queryKey: ['panel-subdomains'],
    queryFn: () => panelSubdomains.list().then(r => r.data),
    enabled: user?.permissions.can_manage_subdomains,
  })

  const stats = [
    { label: 'Databases',  value: dbs?.length  ?? '–', enabled: user?.permissions.can_manage_databases },
    { label: 'Subdomains', value: subs?.length  ?? '–', enabled: user?.permissions.can_manage_subdomains },
  ]

  return (
    <div className="p-6">
      <h1 className="text-xl font-semibold text-white mb-2">Welcome back</h1>
      <p className="text-gray-400 text-sm mb-6">{user?.username}</p>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {stats.filter(s => s.enabled !== false).map(s => (
          <div key={s.label} className="bg-gray-900 border border-gray-800 rounded-lg p-5">
            <p className="text-3xl font-bold text-white">{s.value}</p>
            <p className="text-sm text-gray-400 mt-1">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Quick links */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        {user?.permissions.can_manage_databases && (
          <QuickCard href="/panel/databases" title="Databases" desc="Manage MySQL & PostgreSQL databases" />
        )}
        {user?.permissions.can_manage_files && (
          <QuickCard href="/panel/files" title="File Manager" desc="Browse and edit your website files" />
        )}
        {user?.permissions.can_manage_subdomains && (
          <QuickCard href="/panel/subdomains" title="Subdomains" desc="Add or remove subdomains" />
        )}
        {user?.permissions.can_manage_ssl && (
          <QuickCard href="/panel/ssl" title="SSL Certificates" desc="Issue and renew Let's Encrypt certs" />
        )}
        {user?.permissions.can_manage_dns && (
          <QuickCard href="/panel/dns" title="DNS Records" desc="Manage your DNS zone" />
        )}
        {user?.permissions.can_manage_cron && (
          <QuickCard href="/panel/cron" title="Cron Jobs" desc="Schedule automated tasks" />
        )}
      </div>
    </div>
  )
}

function QuickCard({ href, title, desc }: { href: string; title: string; desc: string }) {
  return (
    <a
      href={href}
      className="block bg-gray-900 border border-gray-800 rounded-lg p-5 hover:border-brand-600 transition-colors"
    >
      <p className="text-white font-medium text-sm">{title}</p>
      <p className="text-gray-500 text-xs mt-1">{desc}</p>
    </a>
  )
}
