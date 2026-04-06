'use client'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { adminAdmins } from '@/lib/api'
import { UserCog, ShieldCheck, ShieldOff } from 'lucide-react'

const ROLE_COLORS: Record<string, string> = {
  root:   'bg-purple-900 text-purple-300',
  admin:  'bg-brand-900 text-brand-300',
  viewer: 'bg-gray-700 text-gray-300',
}

export default function AdminsPage() {
  const qc = useQueryClient()

  const { data, isLoading } = useQuery({
    queryKey: ['admin-users'],
    queryFn: () => adminAdmins.list().then(r => r.data ?? []),
  })

  const toggleMut = useMutation({
    mutationFn: ({ id, active }: { id: string; active: boolean }) =>
      adminAdmins.setActive(id, active),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-users'] }),
  })

  return (
    <div className="p-6">
      <div className="flex items-center gap-3 mb-6">
        <UserCog size={20} className="text-gray-400" />
        <h1 className="text-xl font-semibold text-white">Admin Users</h1>
      </div>

      <div className="bg-gray-900 border border-gray-800 rounded-lg overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-800 text-gray-500 text-xs">
              <th className="text-left px-5 py-3">User</th>
              <th className="text-left px-5 py-3">Role</th>
              <th className="text-left px-5 py-3 hidden md:table-cell">2FA</th>
              <th className="text-left px-5 py-3 hidden lg:table-cell">Last Login</th>
              <th className="text-left px-5 py-3">Status</th>
              <th className="px-5 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {isLoading && (
              <tr><td colSpan={6} className="px-5 py-8 text-center text-gray-600">Loading…</td></tr>
            )}
            {data?.map((u: any) => (
              <tr key={u.id} className="border-b border-gray-800/50 hover:bg-gray-800/30">
                <td className="px-5 py-3">
                  <p className="text-gray-200 font-medium">{u.username}</p>
                  <p className="text-xs text-gray-500">{u.email}</p>
                </td>
                <td className="px-5 py-3">
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${ROLE_COLORS[u.role] ?? 'bg-gray-700 text-gray-300'}`}>
                    {u.role}
                  </span>
                </td>
                <td className="px-5 py-3 hidden md:table-cell">
                  {u.totp_enabled
                    ? <span className="text-xs text-green-400">Enabled</span>
                    : <span className="text-xs text-gray-600">Off</span>}
                </td>
                <td className="px-5 py-3 text-xs text-gray-500 hidden lg:table-cell">
                  {u.last_login_at
                    ? new Date(u.last_login_at).toLocaleString()
                    : '—'}
                </td>
                <td className="px-5 py-3">
                  <span className={`text-xs px-2 py-0.5 rounded-full ${
                    u.is_active ? 'bg-green-900 text-green-300' : 'bg-red-900 text-red-300'
                  }`}>
                    {u.is_active ? 'active' : 'inactive'}
                  </span>
                </td>
                <td className="px-5 py-3 text-right">
                  {u.role !== 'root' && (
                    <button
                      onClick={() => toggleMut.mutate({ id: u.id, active: !u.is_active })}
                      disabled={toggleMut.isPending}
                      title={u.is_active ? 'Deactivate' : 'Activate'}
                      className={`disabled:opacity-50 transition-colors ${
                        u.is_active
                          ? 'text-gray-500 hover:text-red-400'
                          : 'text-gray-500 hover:text-green-400'
                      }`}
                    >
                      {u.is_active
                        ? <ShieldOff size={15} />
                        : <ShieldCheck size={15} />}
                    </button>
                  )}
                </td>
              </tr>
            ))}
            {!isLoading && !data?.length && (
              <tr><td colSpan={6} className="px-5 py-8 text-center text-gray-600">No admin users found.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <p className="mt-3 text-xs text-gray-600">
        Root users cannot be deactivated. Permission changes require a new login session.
      </p>
    </div>
  )
}
