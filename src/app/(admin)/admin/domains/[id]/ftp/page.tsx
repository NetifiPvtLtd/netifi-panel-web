'use client'
import { useState } from 'react'
import { useParams } from 'next/navigation'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { adminFTP } from '@/lib/api'
import { Server, Plus, Trash2, Eye, EyeOff } from 'lucide-react'

interface FTPUser {
  id: string
  username: string
  home_dir: string
  created_at: string
}

export default function DomainFTPPage() {
  const { id: domainId } = useParams<{ id: string }>()
  const qc = useQueryClient()

  const { data, isLoading } = useQuery<FTPUser[]>({
    queryKey: ['ftp-users', domainId],
    queryFn: () => adminFTP.list(domainId).then(r => r.data),
  })

  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ username: '', password: '' })
  const [showPass, setShowPass] = useState(false)
  const [deleteId, setDeleteId] = useState<string | null>(null)

  const createMut = useMutation({
    mutationFn: () => adminFTP.create(domainId, form),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['ftp-users', domainId] })
      setShowForm(false)
      setForm({ username: '', password: '' })
    },
  })

  const deleteMut = useMutation({
    mutationFn: (id: string) => adminFTP.delete(domainId, id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['ftp-users', domainId] })
      setDeleteId(null)
    },
  })

  return (
    <div className="p-6 max-w-2xl">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <Server size={18} className="text-indigo-400" />
          <h1 className="text-xl font-semibold text-white">FTP Users</h1>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm px-4 py-2 rounded transition-colors"
        >
          <Plus size={13} /> Add User
        </button>
      </div>

      {/* Create form */}
      {showForm && (
        <div className="bg-gray-900 border border-gray-800 rounded-lg p-5 mb-5">
          <h2 className="text-sm font-medium text-white mb-4">New FTP User</h2>
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-xs text-gray-400 mb-1.5">Username</label>
              <input
                type="text"
                value={form.username}
                onChange={e => setForm(f => ({ ...f, username: e.target.value }))}
                className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1.5">Password</label>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  value={form.password}
                  onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                  className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500 pr-9"
                />
                <button
                  type="button"
                  onClick={() => setShowPass(p => !p)}
                  className="absolute right-2.5 top-2.5 text-gray-500 hover:text-gray-300"
                >
                  {showPass ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
            </div>
          </div>
          {createMut.isError && (
            <p className="text-red-400 text-xs mb-3">{(createMut.error as any)?.response?.data?.error ?? 'Failed to create'}</p>
          )}
          <div className="flex gap-3">
            <button
              onClick={() => createMut.mutate()}
              disabled={!form.username || !form.password || createMut.isPending}
              className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm px-4 py-2 rounded"
            >
              {createMut.isPending ? 'Creating…' : 'Create'}
            </button>
            <button onClick={() => setShowForm(false)} className="text-gray-400 hover:text-gray-200 text-sm px-3 py-2">Cancel</button>
          </div>
        </div>
      )}

      {/* Info box */}
      <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-5 text-xs text-gray-500">
        FTP users are managed via ProFTPD with virtual users. Home directory is set to the domain's
        <code className="bg-gray-800 px-1 mx-0.5 rounded">public_html</code> folder.
        Connection info: host = server IP, port = 21, FTPS recommended.
      </div>

      {/* User list */}
      {isLoading ? (
        <div className="text-gray-500 text-sm">Loading…</div>
      ) : !data?.length ? (
        <div className="bg-gray-900 border border-gray-800 rounded-lg p-8 text-center">
          <Server size={24} className="text-gray-600 mx-auto mb-2" />
          <p className="text-gray-400 text-sm">No FTP users yet.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {data.map(u => (
            <div key={u.id} className="bg-gray-900 border border-gray-800 rounded-lg px-4 py-3 flex items-center gap-3">
              <Server size={14} className="text-indigo-400 flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-white">{u.username}</div>
                <div className="text-xs text-gray-500 truncate">{u.home_dir}</div>
              </div>
              <span className="text-xs text-gray-500">{u.created_at.slice(0, 10)}</span>
              <button
                onClick={() => setDeleteId(u.id)}
                className="text-gray-600 hover:text-red-400 transition-colors p-1"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Delete confirm */}
      {deleteId && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
          <div className="bg-gray-900 border border-gray-800 rounded-lg p-6 w-80">
            <h3 className="text-white font-medium mb-2">Delete FTP user?</h3>
            <p className="text-gray-400 text-sm mb-5">The user will be removed from the ProFTPD config immediately.</p>
            <div className="flex gap-3 justify-end">
              <button onClick={() => setDeleteId(null)} className="text-gray-400 text-sm px-3 py-1.5">Cancel</button>
              <button
                onClick={() => deleteMut.mutate(deleteId)}
                disabled={deleteMut.isPending}
                className="bg-red-700 hover:bg-red-600 disabled:opacity-50 text-white text-sm px-4 py-1.5 rounded"
              >
                {deleteMut.isPending ? 'Deleting…' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
