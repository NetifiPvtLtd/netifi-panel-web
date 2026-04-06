'use client'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { adminApprovals } from '@/lib/api'

const STATUS_COLORS: Record<string, string> = {
  pending:  'bg-yellow-900/50 text-yellow-400',
  approved: 'bg-green-900/50 text-green-400',
  rejected: 'bg-red-900/50 text-red-400',
}

function timeAgo(ts: string) {
  const diff = Date.now() - new Date(ts).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  return `${Math.floor(hrs / 24)}d ago`
}

export default function ApprovalsPage() {
  const qc = useQueryClient()

  const { data: approvals = [], isLoading } = useQuery({
    queryKey: ['admin-approvals'],
    queryFn: () => adminApprovals.list().then(r => r.data ?? []),
    refetchInterval: 30_000,
  })

  const approveMut = useMutation({
    mutationFn: (id: string) => adminApprovals.approve(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-approvals'] }),
  })

  const rejectMut = useMutation({
    mutationFn: (id: string) => adminApprovals.reject(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-approvals'] }),
  })

  const pending = approvals.filter((a: any) => a.status === 'pending')

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Pending Approvals</h1>
          <p className="text-sm text-gray-400 mt-1">
            Two-person authorization for sensitive operations
            {pending.length > 0 && (
              <span className="ml-2 px-2 py-0.5 bg-yellow-900/50 text-yellow-400 text-xs rounded-full">
                {pending.length} pending
              </span>
            )}
          </p>
        </div>
      </div>

      <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
        {isLoading ? (
          <div className="p-8 text-center text-gray-500">Loading…</div>
        ) : approvals.length === 0 ? (
          <div className="p-12 text-center text-gray-500">No approval requests found.</div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-800">
                <th className="text-left px-6 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Operation</th>
                <th className="text-left px-6 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Resource</th>
                <th className="text-left px-6 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Requested By</th>
                <th className="text-left px-6 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Time</th>
                <th className="text-left px-6 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800">
              {approvals.map((a: any) => (
                <tr key={a.id} className="hover:bg-gray-800/50 transition-colors">
                  <td className="px-6 py-4 font-medium text-white">{a.operation ?? a.action}</td>
                  <td className="px-6 py-4 text-gray-300">{a.resource ?? a.target}</td>
                  <td className="px-6 py-4 text-gray-300">{a.requested_by ?? a.requester}</td>
                  <td className="px-6 py-4 text-gray-500 text-xs">{timeAgo(a.created_at)}</td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${STATUS_COLORS[a.status] ?? 'bg-gray-800 text-gray-400'}`}>
                      {a.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    {a.status === 'pending' && (
                      <div className="flex gap-2 justify-end">
                        <button
                          onClick={() => approveMut.mutate(a.id)}
                          disabled={approveMut.isPending}
                          className="text-xs px-3 py-1 text-green-400 border border-green-900 hover:bg-green-900/30 rounded-md transition-colors disabled:opacity-50"
                        >
                          Approve
                        </button>
                        <button
                          onClick={() => rejectMut.mutate(a.id)}
                          disabled={rejectMut.isPending}
                          className="text-xs px-3 py-1 text-red-400 border border-red-900 hover:bg-red-900/30 rounded-md transition-colors disabled:opacity-50"
                        >
                          Reject
                        </button>
                      </div>
                    )}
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
