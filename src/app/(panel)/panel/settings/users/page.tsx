'use client'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { panelTeamUsers } from '@/lib/api'
import { Users, UserCheck, UserX } from 'lucide-react'

export default function PanelUsersPage() {
  const qc = useQueryClient()

  const { data: users = [], isLoading } = useQuery({
    queryKey: ['panel-team-users'],
    queryFn: () => panelTeamUsers.list().then(r => r.data ?? []),
  })

  const toggleSuspend = useMutation({
    mutationFn: ({ uid, suspended }: { uid: string; suspended: boolean }) =>
      panelTeamUsers.suspend(uid, suspended),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['panel-team-users'] }),
  })

  if (isLoading) return <div className="p-6 text-sm" style={{ color: 'var(--nc-text-3)' }}>Loading…</div>

  return (
    <div className="p-6 max-w-2xl">
      <div className="mb-6">
        <h1 className="text-lg font-semibold text-gray-100">Team Members</h1>
        <p className="text-xs mt-0.5 text-gray-500">Users with access to this domain's panel</p>
      </div>

      <div className="rounded-lg border border-gray-800 overflow-hidden">
        <table className="w-full text-xs">
          <thead>
            <tr className="bg-gray-900 border-b border-gray-800">
              <th className="px-4 py-2.5 text-left font-medium text-gray-500">User</th>
              <th className="px-4 py-2.5 text-left font-medium text-gray-500">Role</th>
              <th className="px-4 py-2.5 text-left font-medium text-gray-500">2FA</th>
              <th className="px-4 py-2.5 text-left font-medium text-gray-500">Status</th>
              <th className="px-4 py-2.5" />
            </tr>
          </thead>
          <tbody>
            {users.length === 0 ? (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-gray-500">
                <Users size={24} className="mx-auto mb-2 opacity-30" />No team members
              </td></tr>
            ) : users.map((u: any) => (
              <tr key={u.id} className="border-b border-gray-800/50">
                <td className="px-4 py-3">
                  <p className="font-medium text-gray-200">{u.username}</p>
                  {u.email && <p className="text-gray-500 text-[11px]">{u.email}</p>}
                </td>
                <td className="px-4 py-3">
                  {u.is_primary
                    ? <span className="px-1.5 py-0.5 rounded text-[10px] bg-indigo-900/40 text-indigo-400 font-medium">Primary</span>
                    : <span className="text-gray-500">Member</span>
                  }
                </td>
                <td className="px-4 py-3">
                  {u.totp_enabled
                    ? <span className="text-green-400">Enabled</span>
                    : <span className="text-gray-600">Off</span>
                  }
                </td>
                <td className="px-4 py-3">
                  {u.is_active
                    ? <span className="text-green-400">Active</span>
                    : <span className="text-red-400">Suspended</span>
                  }
                </td>
                <td className="px-4 py-3 text-right">
                  {!u.is_primary && (
                    <button
                      onClick={() => toggleSuspend.mutate({ uid: u.id, suspended: u.is_active })}
                      className={`flex items-center gap-1 px-2 py-1 rounded text-[11px] transition-colors ${
                        u.is_active
                          ? 'text-yellow-400 hover:bg-yellow-900/20'
                          : 'text-green-400 hover:bg-green-900/20'
                      }`}
                    >
                      {u.is_active ? <><UserX size={12} /> Suspend</> : <><UserCheck size={12} /> Restore</>}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
