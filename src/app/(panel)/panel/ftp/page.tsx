'use client'
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { panelFTP } from '@/lib/api'
import { Plus, Trash2, Copy, Check, FolderOpen, Server } from 'lucide-react'

interface FTPUser {
  id: string
  username: string
  home_dir: string
  created_at: string
}

export default function PanelFTPPage() {
  const qc = useQueryClient()
  const { data, isLoading } = useQuery<FTPUser[]>({
    queryKey: ['panel-ftp'],
    queryFn: () => panelFTP.list().then(r => r.data),
  })

  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState({ username: '', home_dir: '' })
  const [createdPassword, setCreatedPassword] = useState<{ username: string; password: string } | null>(null)
  const [copied, setCopied] = useState(false)

  const createMut = useMutation({
    mutationFn: () => panelFTP.create(form),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['panel-ftp'] })
      setShowModal(false)
      setCreatedPassword({ username: res.data.username, password: res.data.password })
      setForm({ username: '', home_dir: '' })
    },
  })

  const deleteMut = useMutation({
    mutationFn: (id: string) => panelFTP.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['panel-ftp'] }),
  })

  function copyPassword() {
    if (!createdPassword) return
    navigator.clipboard.writeText(createdPassword.password)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold text-white">FTP Users</h1>
          <p className="text-gray-500 text-xs mt-1">Manage FTP access accounts for your domain</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 bg-brand-600 hover:bg-brand-700 text-white text-sm px-4 py-2 rounded"
        >
          <Plus size={14} /> Add FTP User
        </button>
      </div>

      {/* Connection info */}
      <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-6 flex items-start gap-4">
        <Server size={16} className="text-gray-500 mt-0.5 flex-shrink-0" />
        <div className="grid grid-cols-3 gap-6 text-xs">
          <div>
            <p className="text-gray-600 mb-0.5">Protocol</p>
            <p className="text-gray-300 font-medium">FTP / SFTP</p>
          </div>
          <div>
            <p className="text-gray-600 mb-0.5">Port</p>
            <p className="text-gray-300 font-medium font-mono">21 (FTP) / 22 (SFTP)</p>
          </div>
          <div>
            <p className="text-gray-600 mb-0.5">Host</p>
            <p className="text-gray-300 font-medium">your domain name / server IP</p>
          </div>
        </div>
      </div>

      <div className="bg-gray-900 border border-gray-800 rounded-lg overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-800 text-gray-500 text-xs">
              <th className="text-left px-5 py-3">Username</th>
              <th className="text-left px-5 py-3">Home Directory</th>
              <th className="text-left px-5 py-3">Created</th>
              <th className="px-5 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {isLoading && (
              <tr><td colSpan={4} className="px-5 py-8 text-center text-gray-600">Loading…</td></tr>
            )}
            {data?.map(user => (
              <tr key={user.id} className="border-b border-gray-800/50">
                <td className="px-5 py-3 text-gray-200 font-medium font-mono text-sm">{user.username}</td>
                <td className="px-5 py-3 text-gray-500 font-mono text-xs">
                  <span className="flex items-center gap-1.5">
                    <FolderOpen size={12} className="text-gray-600" />
                    {user.home_dir}
                  </span>
                </td>
                <td className="px-5 py-3 text-gray-500 text-xs">
                  {new Date(user.created_at).toLocaleDateString()}
                </td>
                <td className="px-5 py-3 text-right">
                  <button
                    onClick={() => {
                      if (confirm(`Delete FTP user "${user.username}"?`)) deleteMut.mutate(user.id)
                    }}
                    className="text-gray-600 hover:text-red-400 transition-colors"
                  >
                    <Trash2 size={14} />
                  </button>
                </td>
              </tr>
            ))}
            {!isLoading && !data?.length && (
              <tr>
                <td colSpan={4} className="px-5 py-10 text-center text-gray-600 text-sm">
                  No FTP users yet. Add one to enable FTP access.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Add FTP user modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
          <div className="bg-gray-900 border border-gray-800 rounded-lg p-6 w-96">
            <h3 className="text-white font-medium mb-4">Add FTP User</h3>
            <div className="space-y-4 mb-5">
              <div>
                <label className="block text-xs text-gray-400 mb-1">Username</label>
                <input
                  className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white"
                  placeholder="ftpuser"
                  value={form.username}
                  onChange={e => setForm(f => ({ ...f, username: e.target.value }))}
                />
              </div>
              <div>
                <label className="block text-xs text-gray-400 mb-1">
                  Home Directory <span className="text-gray-600">(leave blank for domain root)</span>
                </label>
                <input
                  className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white font-mono"
                  placeholder="/home/user/public_html"
                  value={form.home_dir}
                  onChange={e => setForm(f => ({ ...f, home_dir: e.target.value }))}
                />
              </div>
              <p className="text-xs text-gray-600">
                A random password will be generated and shown once after creation.
              </p>
            </div>
            {createMut.isError && (
              <p className="text-red-400 text-xs mb-3">
                {(createMut.error as any)?.response?.data?.error ?? 'Failed to create FTP user'}
              </p>
            )}
            <div className="flex gap-3 justify-end">
              <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-200 text-sm px-3 py-1.5">
                Cancel
              </button>
              <button
                onClick={() => createMut.mutate()}
                disabled={createMut.isPending || !form.username}
                className="bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white text-sm px-4 py-1.5 rounded"
              >
                {createMut.isPending ? 'Creating…' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Created password modal */}
      {createdPassword && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
          <div className="bg-gray-900 border border-gray-800 rounded-lg p-6 w-[420px]">
            <h3 className="text-white font-medium mb-1">FTP User Created — {createdPassword.username}</h3>
            <p className="text-yellow-400 text-xs mb-4">
              This password is shown once. Save it now — it cannot be retrieved later.
            </p>
            <div className="flex items-center gap-2 bg-gray-800 rounded px-3 py-2 mb-5">
              <code className="flex-1 text-green-400 text-sm font-mono break-all">{createdPassword.password}</code>
              <button onClick={copyPassword} className="text-gray-400 hover:text-white transition-colors flex-shrink-0">
                {copied ? <Check size={15} className="text-green-400" /> : <Copy size={15} />}
              </button>
            </div>
            <div className="flex justify-end">
              <button
                onClick={() => { setCreatedPassword(null); setCopied(false) }}
                className="bg-brand-600 hover:bg-brand-700 text-white text-sm px-4 py-2 rounded"
              >
                I have saved the password
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
