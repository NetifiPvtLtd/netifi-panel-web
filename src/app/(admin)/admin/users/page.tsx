'use client'
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { domains, adminUsers } from '@/lib/api'
import { Users, Edit2, X, Plus } from 'lucide-react'

const PERM_LABELS: Record<string, string> = {
  can_manage_files:      'Manage Files',
  can_manage_databases:  'Manage Databases',
  can_manage_dns:        'Manage DNS',
  can_manage_ssl:        'Manage SSL',
  can_manage_subdomains: 'Manage Subdomains',
  can_manage_cron:       'Manage Cron Jobs',
  can_manage_backups:    'Manage Backups',
  can_view_logs:         'View Logs',
}

type Perms = {
  can_manage_files: boolean
  can_manage_databases: boolean
  can_manage_dns: boolean
  can_manage_ssl: boolean
  can_manage_subdomains: boolean
  can_manage_cron: boolean
  can_manage_backups: boolean
  can_view_logs: boolean
}

function defaultPerms(): Perms {
  return {
    can_manage_files: false, can_manage_databases: false, can_manage_dns: false,
    can_manage_ssl: false, can_manage_subdomains: false, can_manage_cron: false,
    can_manage_backups: false, can_view_logs: false,
  }
}

function PermissionsModal({
  domainId, user, onClose,
}: { domainId: string; user: any; onClose: () => void }) {
  const qc = useQueryClient()
  const [perms, setPerms] = useState<Perms>({
    can_manage_files:      user.can_manage_files,
    can_manage_databases:  user.can_manage_databases,
    can_manage_dns:        user.can_manage_dns,
    can_manage_ssl:        user.can_manage_ssl,
    can_manage_subdomains: user.can_manage_subdomains,
    can_manage_cron:       user.can_manage_cron,
    can_manage_backups:    user.can_manage_backups,
    can_view_logs:         user.can_view_logs,
  })

  const mut = useMutation({
    mutationFn: () => adminUsers.updatePermissions(domainId, user.id, perms),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['domain-users', domainId] })
      onClose()
    },
  })

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
      <div className="bg-gray-900 border border-gray-700 rounded-xl w-full max-w-md shadow-2xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-800">
          <div>
            <p className="text-sm font-semibold text-white">Edit Permissions</p>
            <p className="text-xs text-gray-500 mt-0.5">{user.username}</p>
          </div>
          <button onClick={onClose} className="text-gray-500 hover:text-white"><X size={16} /></button>
        </div>

        <div className="px-5 py-4 space-y-3">
          {(Object.keys(PERM_LABELS) as (keyof Perms)[]).map(key => (
            <label key={key} className="flex items-center gap-3 cursor-pointer group">
              <input
                type="checkbox"
                checked={perms[key]}
                onChange={e => setPerms(p => ({ ...p, [key]: e.target.checked }))}
                className="w-4 h-4 rounded border-gray-600 bg-gray-800 accent-brand-500"
              />
              <span className="text-sm text-gray-300 group-hover:text-white">{PERM_LABELS[key]}</span>
            </label>
          ))}
        </div>

        <div className="flex gap-3 px-5 py-4 border-t border-gray-800">
          <button
            onClick={() => mut.mutate()}
            disabled={mut.isPending}
            className="bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white text-sm px-4 py-2 rounded"
          >
            {mut.isPending ? 'Saving…' : 'Save Permissions'}
          </button>
          <button onClick={onClose} className="text-gray-400 text-sm px-4 py-2">Cancel</button>
        </div>

        {mut.isError && (
          <p className="px-5 pb-4 text-xs text-red-400">Failed to update permissions.</p>
        )}
        <p className="px-5 pb-4 text-[10px] text-gray-600">
          Changes take effect on next login (up to 15-minute JWT window). Use Suspend for immediate revocation.
        </p>
      </div>
    </div>
  )
}

function CreateUserModal({
  domainId, onClose,
}: { domainId: string; onClose: () => void }) {
  const qc = useQueryClient()
  const [form, setForm] = useState({ username: '', email: '', password: '' })

  const mut = useMutation({
    mutationFn: () => adminUsers.create(domainId, form),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['domain-users', domainId] })
      onClose()
    },
  })

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
      <div className="bg-gray-900 border border-gray-700 rounded-xl w-full max-w-sm shadow-2xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-800">
          <p className="text-sm font-semibold text-white">Create Panel User</p>
          <button onClick={onClose} className="text-gray-500 hover:text-white"><X size={16} /></button>
        </div>

        <div className="px-5 py-4 space-y-3">
          {(['username', 'email', 'password'] as const).map(field => (
            <div key={field}>
              <label className="block text-xs text-gray-500 mb-1 capitalize">{field}</label>
              <input
                type={field === 'password' ? 'password' : 'text'}
                className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white"
                value={form[field]}
                onChange={e => setForm(p => ({ ...p, [field]: e.target.value }))}
              />
            </div>
          ))}
        </div>

        <div className="flex gap-3 px-5 py-4 border-t border-gray-800">
          <button
            onClick={() => mut.mutate()}
            disabled={mut.isPending || !form.username || !form.password}
            className="bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white text-sm px-4 py-2 rounded"
          >
            {mut.isPending ? 'Creating…' : 'Create User'}
          </button>
          <button onClick={onClose} className="text-gray-400 text-sm px-4 py-2">Cancel</button>
        </div>
        {mut.isError && (
          <p className="px-5 pb-4 text-xs text-red-400">Failed to create user (username may already exist).</p>
        )}
      </div>
    </div>
  )
}

export default function UsersPage() {
  const [selectedDomainId, setSelectedDomainId] = useState<string>('')
  const [editUser, setEditUser] = useState<any>(null)
  const [showCreate, setShowCreate] = useState(false)

  const { data: domainList } = useQuery({
    queryKey: ['domains'],
    queryFn: () => domains.list().then(r => r.data ?? []),
  })

  const { data: userList, isLoading } = useQuery({
    queryKey: ['domain-users', selectedDomainId],
    queryFn: () => adminUsers.list(selectedDomainId).then(r => r.data ?? []),
    enabled: !!selectedDomainId,
  })

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-semibold text-white">Panel Users</h1>
        {selectedDomainId && (
          <button
            onClick={() => setShowCreate(true)}
            className="flex items-center gap-2 bg-brand-600 hover:bg-brand-700 text-white text-sm px-4 py-2 rounded"
          >
            <Plus size={14} /> Add User
          </button>
        )}
      </div>

      {/* Domain selector */}
      <div className="mb-5">
        <label className="block text-xs text-gray-500 mb-1">Select Domain</label>
        <select
          className="bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white w-72"
          value={selectedDomainId}
          onChange={e => setSelectedDomainId(e.target.value)}
        >
          <option value="">— choose a domain —</option>
          {domainList?.map((d: any) => (
            <option key={d.id} value={d.id}>{d.domain_name}</option>
          ))}
        </select>
      </div>

      {/* Users table */}
      {selectedDomainId && (
        <div className="bg-gray-900 border border-gray-800 rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-800 text-gray-500 text-xs">
                <th className="text-left px-5 py-3">Username</th>
                <th className="text-left px-5 py-3">Status</th>
                <th className="text-left px-5 py-3 hidden md:table-cell">Permissions</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading && (
                <tr><td colSpan={4} className="px-5 py-8 text-center text-gray-600">Loading…</td></tr>
              )}
              {userList?.map((u: any) => {
                const permCount = Object.keys(PERM_LABELS).filter(k => u[k]).length
                return (
                  <tr key={u.id} className="border-b border-gray-800/50 hover:bg-gray-800/30">
                    <td className="px-5 py-3 text-gray-200 font-medium">
                      <div className="flex items-center gap-2">
                        <Users size={14} className="text-gray-500" />
                        {u.username}
                      </div>
                    </td>
                    <td className="px-5 py-3">
                      <span className={`text-xs px-2 py-0.5 rounded-full ${
                        u.is_active ? 'bg-green-900 text-green-300' : 'bg-red-900 text-red-300'
                      }`}>
                        {u.is_active ? 'active' : 'suspended'}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-gray-500 text-xs hidden md:table-cell">
                      {permCount} / {Object.keys(PERM_LABELS).length} permissions
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button
                        onClick={() => setEditUser(u)}
                        className="flex items-center gap-1.5 ml-auto text-gray-400 hover:text-brand-400 text-xs"
                      >
                        <Edit2 size={13} /> Edit Permissions
                      </button>
                    </td>
                  </tr>
                )
              })}
              {!isLoading && !userList?.length && (
                <tr><td colSpan={4} className="px-5 py-8 text-center text-gray-600">No users for this domain.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {editUser && (
        <PermissionsModal
          domainId={selectedDomainId}
          user={editUser}
          onClose={() => setEditUser(null)}
        />
      )}
      {showCreate && (
        <CreateUserModal
          domainId={selectedDomainId}
          onClose={() => setShowCreate(false)}
        />
      )}
    </div>
  )
}
