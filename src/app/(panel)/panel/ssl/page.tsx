'use client'
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { panelSSL } from '@/lib/api'
import { Plus, Shield, Trash2, RefreshCw, AlertTriangle, CheckCircle } from 'lucide-react'

function daysUntil(dateStr: string | null) {
  if (!dateStr) return null
  const diff = new Date(dateStr).getTime() - Date.now()
  return Math.ceil(diff / (1000 * 60 * 60 * 24))
}

export default function SSLPage() {
  const qc = useQueryClient()
  const { data, isLoading } = useQuery({
    queryKey: ['panel-ssl'],
    queryFn: () => panelSSL.list().then(r => r.data),
  })

  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ hostname: '', email: '', webroot: '', cert_path: '', key_path: '', chain_path: '' })
  const [revokeId, setRevokeId] = useState<string | null>(null)

  const issueMut = useMutation({
    mutationFn: () => panelSSL.issue(form),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['panel-ssl'] })
      setShowForm(false)
      setForm({ hostname: '', email: '', webroot: '', cert_path: '', key_path: '', chain_path: '' })
    },
  })

  const revokeMut = useMutation({
    mutationFn: (id: string) => panelSSL.revoke(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['panel-ssl'] })
      setRevokeId(null)
    },
  })

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-semibold text-white">SSL Certificates</h1>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm px-4 py-2 rounded transition-colors"
        >
          <Plus size={14} /> Issue Certificate
        </button>
      </div>

      {/* Issue form */}
      {showForm && (
        <div className="bg-gray-900 border border-gray-800 rounded-lg p-5 mb-6">
          <h2 className="text-sm font-medium text-white mb-4">Issue Let's Encrypt Certificate (HTTP-01)</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-xs text-gray-400 mb-1.5">Hostname</label>
              <input type="text" value={form.hostname} onChange={e => setForm(f => ({ ...f, hostname: e.target.value }))}
                placeholder="example.com or sub.example.com"
                className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500" />
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1.5">Email (Let's Encrypt notifications)</label>
              <input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                placeholder="admin@example.com"
                className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500" />
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1.5">Webroot path <span className="text-gray-600">(optional, defaults to domain root)</span></label>
              <input type="text" value={form.webroot} onChange={e => setForm(f => ({ ...f, webroot: e.target.value }))}
                placeholder="/home/user/public_html"
                className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500" />
            </div>
          </div>
          {issueMut.isError && (
            <p className="text-red-400 text-xs mb-3">{(issueMut.error as any)?.response?.data?.error ?? 'Failed to issue certificate'}</p>
          )}
          <div className="flex gap-3">
            <button onClick={() => issueMut.mutate()} disabled={!form.hostname || !form.email || issueMut.isPending}
              className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm px-4 py-2 rounded">
              {issueMut.isPending ? 'Queuing…' : 'Issue'}
            </button>
            <button onClick={() => setShowForm(false)} className="text-gray-400 hover:text-gray-200 text-sm px-4 py-2">Cancel</button>
          </div>
        </div>
      )}

      {/* List */}
      {isLoading ? (
        <div className="text-gray-500 text-sm">Loading…</div>
      ) : data?.length === 0 ? (
        <div className="bg-gray-900 border border-gray-800 rounded-lg p-10 text-center">
          <Shield size={28} className="text-gray-600 mx-auto mb-3" />
          <p className="text-gray-400 text-sm">No SSL certificates yet.</p>
          <p className="text-gray-600 text-xs mt-1">Issue a free Let's Encrypt certificate above.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {data?.map((cert: any) => {
            const days = daysUntil(cert.expires_at)
            const expired = days !== null && days <= 0
            const expiringSoon = days !== null && days > 0 && days <= 14
            return (
              <div key={cert.id} className="bg-gray-900 border border-gray-800 rounded-lg px-4 py-3 flex items-center gap-3">
                {expired ? (
                  <AlertTriangle size={16} className="text-red-400 flex-shrink-0" />
                ) : expiringSoon ? (
                  <AlertTriangle size={16} className="text-yellow-400 flex-shrink-0" />
                ) : (
                  <CheckCircle size={16} className="text-green-400 flex-shrink-0" />
                )}
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-white truncate">{cert.hostname}</div>
                  <div className="text-xs text-gray-500 mt-0.5">
                    {cert.provider} ·{' '}
                    {cert.expires_at
                      ? expired
                        ? <span className="text-red-400">Expired</span>
                        : expiringSoon
                          ? <span className="text-yellow-400">Expires in {days} days</span>
                          : <span className="text-green-400">Expires in {days} days</span>
                      : 'Pending issuance'}
                  </div>
                </div>
                <span className={`text-xs px-2 py-0.5 rounded-full ${
                  cert.status === 'active' ? 'bg-green-900 text-green-300'
                  : cert.status === 'pending' ? 'bg-blue-900 text-blue-300'
                  : cert.status === 'expired' ? 'bg-red-900 text-red-300'
                  : 'bg-gray-800 text-gray-400'
                }`}>{cert.status}</span>
                <button onClick={() => setRevokeId(cert.id)} className="text-gray-600 hover:text-red-400 transition-colors p-1 rounded">
                  <Trash2 size={14} />
                </button>
              </div>
            )
          })}
        </div>
      )}

      {/* Revoke confirmation */}
      {revokeId && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
          <div className="bg-gray-900 border border-gray-800 rounded-lg p-6 w-80">
            <h3 className="text-white font-medium mb-2">Revoke certificate?</h3>
            <p className="text-gray-400 text-sm mb-5">The certificate record will be removed. You can re-issue it at any time.</p>
            <div className="flex gap-3 justify-end">
              <button onClick={() => setRevokeId(null)} className="text-gray-400 hover:text-gray-200 text-sm px-3 py-1.5">Cancel</button>
              <button onClick={() => revokeMut.mutate(revokeId)} disabled={revokeMut.isPending}
                className="bg-red-700 hover:bg-red-600 text-white text-sm px-4 py-1.5 rounded">
                {revokeMut.isPending ? 'Revoking…' : 'Revoke'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
