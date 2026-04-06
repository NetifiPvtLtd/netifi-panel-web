'use client'
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { adminAuditLog } from '@/lib/api'

const ACTION_TYPES = ['', 'login', 'logout', 'create', 'update', 'delete', 'suspend', 'revoke']
const RESOURCE_TYPES = ['', 'domain', 'server', 'domain_user', 'admin_user', 'database', 'ssl_certificate', 'dns_record', 'cron_job']

export default function AuditLogPage() {
  const [action, setAction] = useState('')
  const [resourceType, setResourceType] = useState('')
  const [page, setPage] = useState(0)
  const limit = 50

  const { data, isLoading } = useQuery({
    queryKey: ['audit-log', action, resourceType, page],
    queryFn: () => adminAuditLog.list({ action, resource_type: resourceType, limit, offset: page * limit }).then(r => r.data),
  })

  const logs: { id: number; actor_type: string; action: string; resource_type: string; resource_id: string; ip_address: string; status: string; created_at: string }[] = data?.items ?? []
  const total: number = data?.total ?? 0

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-semibold">Audit Log</h1>
        <p className="text-sm text-gray-500">{total} total entries</p>
      </div>

      <div className="flex gap-3 mb-4">
        <select className="bg-gray-900 border border-gray-700 rounded px-2 py-1.5 text-sm text-white" value={action} onChange={e => { setAction(e.target.value); setPage(0) }}>
          {ACTION_TYPES.map(a => <option key={a} value={a}>{a || 'All actions'}</option>)}
        </select>
        <select className="bg-gray-900 border border-gray-700 rounded px-2 py-1.5 text-sm text-white" value={resourceType} onChange={e => { setResourceType(e.target.value); setPage(0) }}>
          {RESOURCE_TYPES.map(r => <option key={r} value={r}>{r || 'All resources'}</option>)}
        </select>
      </div>

      {isLoading ? <p className="text-sm text-gray-500">Loading…</p> : (
        <div className="bg-gray-900 border border-gray-800 rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-gray-800 text-xs text-gray-500 uppercase tracking-wide">
              <th className="text-left px-4 py-3">Time</th>
              <th className="text-left px-4 py-3">Actor</th>
              <th className="text-left px-4 py-3">Action</th>
              <th className="text-left px-4 py-3">Resource</th>
              <th className="text-left px-4 py-3">IP</th>
              <th className="text-left px-4 py-3">Status</th>
            </tr></thead>
            <tbody>
              {logs.map(log => (
                <tr key={log.id} className="border-b border-gray-800/50 last:border-0 hover:bg-gray-800/30">
                  <td className="px-4 py-2 text-xs text-gray-500 whitespace-nowrap">{new Date(log.created_at).toLocaleString()}</td>
                  <td className="px-4 py-2 text-xs"><span className={`px-1.5 py-0.5 rounded text-xs ${log.actor_type === 'admin' ? 'bg-indigo-950 text-indigo-300' : 'bg-emerald-950 text-emerald-400'}`}>{log.actor_type}</span></td>
                  <td className="px-4 py-2 text-xs font-mono">{log.action}</td>
                  <td className="px-4 py-2 text-xs text-gray-400">{log.resource_type}{log.resource_id ? ` · ${log.resource_id.slice(0, 8)}` : ''}</td>
                  <td className="px-4 py-2 text-xs font-mono text-gray-500">{log.ip_address || '—'}</td>
                  <td className="px-4 py-2"><span className={`text-xs ${log.status === 'success' ? 'text-emerald-400' : 'text-red-400'}`}>{log.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
          {total > limit && (
            <div className="flex justify-between items-center px-4 py-3 border-t border-gray-800 text-xs text-gray-500">
              <button disabled={page === 0} onClick={() => setPage(p => p - 1)} className="disabled:opacity-40 hover:text-white">← Prev</button>
              <span>Page {page + 1} of {Math.ceil(total / limit)}</span>
              <button disabled={(page + 1) * limit >= total} onClick={() => setPage(p => p + 1)} className="disabled:opacity-40 hover:text-white">Next →</button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
