'use client'

import { useState } from 'react'
import { useParams } from 'next/navigation'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { adminDBGUI } from '@/lib/api'

interface DBGUIStatus {
  phpmyadmin_installed: boolean
  phpmyadmin_url: string
  phppgadmin_installed: boolean
  phppgadmin_url: string
}

interface TokenResult {
  token: string
  expires: number
  db_user: string
  db_type: string
}

const SERVER_ORIGIN_PLACEHOLDER = 'http://<server-ip>'

export default function DBGUIPage() {
  const { id } = useParams<{ id: string }>()
  const qc = useQueryClient()

  const [installing, setInstalling] = useState<string | null>(null)

  // Token modal state
  const [tokenModal, setTokenModal] = useState(false)
  const [tokenDBType, setTokenDBType] = useState<'mysql' | 'postgresql'>('mysql')
  const [tokenDBUser, setTokenDBUser] = useState('')
  const [tokenDBPass, setTokenDBPass] = useState('')
  const [tokenResult, setTokenResult] = useState<TokenResult | null>(null)

  const { data, isLoading, error } = useQuery<DBGUIStatus>({
    queryKey: ['dbgui-status', id],
    queryFn: () => adminDBGUI.status(id).then(r => r.data),
  })

  const installMut = useMutation({
    mutationFn: (tool: string) => adminDBGUI.install(id, tool),
    onSuccess: () => {
      setInstalling(null)
      qc.invalidateQueries({ queryKey: ['dbgui-status', id] })
    },
    onError: (e: { response?: { data?: { error?: string } } }) => {
      alert(e.response?.data?.error ?? 'Install failed')
      setInstalling(null)
    },
  })

  const tokenMut = useMutation({
    mutationFn: () => adminDBGUI.generateToken(id, tokenDBUser, tokenDBPass, tokenDBType),
    onSuccess: (res) => {
      setTokenResult(res.data as TokenResult)
    },
    onError: (e: { response?: { data?: { error?: string } } }) => {
      alert(e.response?.data?.error ?? 'Token generation failed')
    },
  })

  function handleInstall(tool: string) {
    setInstalling(tool)
    installMut.mutate(tool)
  }

  function openDBGUI(url: string, token: TokenResult) {
    const fullURL = `${SERVER_ORIGIN_PLACEHOLDER}${url}?token=${token.token}&db_user=${encodeURIComponent(token.db_user)}&db_type=${token.db_type}&expires=${token.expires}`
    window.open(fullURL, '_blank', 'noopener,noreferrer')
    setTokenModal(false)
    setTokenResult(null)
    setTokenDBUser('')
    setTokenDBPass('')
  }

  if (isLoading) return <div className="p-8 text-sm text-gray-500">Loading DB GUI status…</div>
  if (error) return <div className="p-8 text-sm text-red-500">Failed to load DB GUI status.</div>

  const pma = data!
  const baseURL = typeof window !== 'undefined' ? window.location.origin : ''

  return (
    <div className="p-8 max-w-2xl space-y-6">
      <h1 className="text-2xl font-bold">DB GUI Management</h1>
      <p className="text-sm text-gray-500">
        Manage phpMyAdmin and phpPgAdmin installations on this server. Generate a
        signed one-click login token to open the database GUI without entering
        credentials manually.
      </p>

      {/* phpMyAdmin */}
      <div className="border rounded-lg p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-semibold text-lg">phpMyAdmin</h2>
            <p className="text-xs text-gray-500">MySQL database administration</p>
          </div>
          {pma.phpmyadmin_installed ? (
            <span className="px-2 py-0.5 text-xs rounded bg-green-100 text-green-700 font-medium">Installed</span>
          ) : (
            <span className="px-2 py-0.5 text-xs rounded bg-gray-100 text-gray-500">Not installed</span>
          )}
        </div>

        {pma.phpmyadmin_installed ? (
          <button
            onClick={() => {
              setTokenDBType('mysql')
              setTokenModal(true)
            }}
            className="px-4 py-2 bg-blue-600 text-white rounded text-sm hover:bg-blue-700"
          >
            Open phpMyAdmin
          </button>
        ) : (
          <button
            disabled={installing === 'phpmyadmin' || installMut.isPending}
            onClick={() => handleInstall('phpmyadmin')}
            className="px-4 py-2 bg-indigo-600 text-white rounded text-sm hover:bg-indigo-700 disabled:opacity-50"
          >
            {installing === 'phpmyadmin' ? 'Installing…' : 'Install phpMyAdmin'}
          </button>
        )}
      </div>

      {/* phpPgAdmin */}
      <div className="border rounded-lg p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-semibold text-lg">phpPgAdmin</h2>
            <p className="text-xs text-gray-500">PostgreSQL database administration</p>
          </div>
          {pma.phppgadmin_installed ? (
            <span className="px-2 py-0.5 text-xs rounded bg-green-100 text-green-700 font-medium">Installed</span>
          ) : (
            <span className="px-2 py-0.5 text-xs rounded bg-gray-100 text-gray-500">Not installed</span>
          )}
        </div>

        {pma.phppgadmin_installed ? (
          <button
            onClick={() => {
              setTokenDBType('postgresql')
              setTokenModal(true)
            }}
            className="px-4 py-2 bg-blue-600 text-white rounded text-sm hover:bg-blue-700"
          >
            Open phpPgAdmin
          </button>
        ) : (
          <button
            disabled={installing === 'phppgadmin' || installMut.isPending}
            onClick={() => handleInstall('phppgadmin')}
            className="px-4 py-2 bg-indigo-600 text-white rounded text-sm hover:bg-indigo-700 disabled:opacity-50"
          >
            {installing === 'phppgadmin' ? 'Installing…' : 'Install phpPgAdmin'}
          </button>
        )}
      </div>

      <p className="text-xs text-gray-400">
        Note: Installation runs on the server via the package manager and may take
        a few minutes. Refresh the page after installing to check status.
      </p>

      {/* Token generation modal */}
      {tokenModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-900 rounded-xl shadow-lg p-6 w-full max-w-md space-y-4">
            <h2 className="text-lg font-semibold">Generate Auto-Login Token</h2>
            <p className="text-xs text-gray-500">
              Enter the database credentials to generate a signed 60-second token for
              one-click login. The token is never stored.
            </p>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium mb-1">Database Type</label>
                <select
                  value={tokenDBType}
                  onChange={e => setTokenDBType(e.target.value as 'mysql' | 'postgresql')}
                  className="w-full border rounded px-3 py-1.5 text-sm"
                >
                  <option value="mysql">MySQL</option>
                  <option value="postgresql">PostgreSQL</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">DB Username</label>
                <input
                  type="text"
                  value={tokenDBUser}
                  onChange={e => setTokenDBUser(e.target.value)}
                  className="w-full border rounded px-3 py-1.5 text-sm"
                  placeholder="panel_mysite_dbuser"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">DB Password</label>
                <input
                  type="password"
                  value={tokenDBPass}
                  onChange={e => setTokenDBPass(e.target.value)}
                  className="w-full border rounded px-3 py-1.5 text-sm"
                />
              </div>
            </div>

            {tokenResult ? (
              <div className="space-y-3">
                <div className="p-3 bg-green-50 border border-green-200 rounded text-xs font-mono break-all">
                  {tokenResult.token}
                </div>
                <p className="text-xs text-gray-500">
                  Token valid for 60 seconds. Click &quot;Open&quot; to launch the GUI.
                </p>
                <div className="flex gap-2">
                  <button
                    onClick={() => openDBGUI(
                      tokenDBType === 'mysql' ? pma.phpmyadmin_url : pma.phppgadmin_url,
                      tokenResult
                    )}
                    className="flex-1 px-4 py-2 bg-blue-600 text-white rounded text-sm hover:bg-blue-700"
                  >
                    Open GUI
                  </button>
                  <button
                    onClick={() => { setTokenResult(null) }}
                    className="px-4 py-2 border rounded text-sm"
                  >
                    Regenerate
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex gap-2 pt-2">
                <button
                  disabled={!tokenDBUser || !tokenDBPass || tokenMut.isPending}
                  onClick={() => tokenMut.mutate()}
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 disabled:opacity-50"
                >
                  {tokenMut.isPending ? 'Generating…' : 'Generate Token'}
                </button>
                <button
                  onClick={() => {
                    setTokenModal(false)
                    setTokenResult(null)
                    setTokenDBUser('')
                    setTokenDBPass('')
                  }}
                  className="px-4 py-2 border rounded text-sm"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
