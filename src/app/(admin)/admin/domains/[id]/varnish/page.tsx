'use client'

import { useState } from 'react'
import { useParams } from 'next/navigation'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { adminVarnish } from '@/lib/api'

interface VarnishConfig {
  domain_id: string
  enabled: boolean
  backend: string
  ttl: number
}

interface AgentStatus {
  varnish_installed: boolean
  enabled: boolean
  vcl_path: string
}

export default function VarnishPage() {
  const { id } = useParams<{ id: string }>()
  const qc = useQueryClient()

  const [backend, setBackend] = useState('')
  const [ttl, setTTL] = useState(120)
  const [purgePath, setPurgePath] = useState('/')
  const [purgeResult, setPurgeResult] = useState<string | null>(null)
  const [confirmDisable, setConfirmDisable] = useState(false)

  const { data: config, isLoading } = useQuery<VarnishConfig>({
    queryKey: ['varnish-config', id],
    queryFn: () => adminVarnish.get(id).then(r => r.data),
    onSuccess: (d: VarnishConfig) => {
      if (d.backend) setBackend(d.backend)
      if (d.ttl) setTTL(d.ttl)
    },
  })

  const { data: agentStatus } = useQuery<AgentStatus>({
    queryKey: ['varnish-status', id],
    queryFn: () => adminVarnish.status(id).then(r => r.data),
    retry: false,
  })

  const enableMut = useMutation({
    mutationFn: () => adminVarnish.enable(id, backend, ttl),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['varnish-config', id] }),
    onError: (e: { response?: { data?: { error?: string } } }) =>
      alert(e.response?.data?.error ?? 'Enable failed'),
  })

  const disableMut = useMutation({
    mutationFn: () => adminVarnish.disable(id),
    onSuccess: () => {
      setConfirmDisable(false)
      qc.invalidateQueries({ queryKey: ['varnish-config', id] })
    },
    onError: (e: { response?: { data?: { error?: string } } }) =>
      alert(e.response?.data?.error ?? 'Disable failed'),
  })

  const purgeMut = useMutation({
    mutationFn: () => adminVarnish.purge(id, purgePath),
    onSuccess: (res) => setPurgeResult(res.data?.output ?? 'Cache purged successfully'),
    onError: (e: { response?: { data?: { error?: string } } }) =>
      alert(e.response?.data?.error ?? 'Purge failed'),
  })

  if (isLoading) return <div className="p-8 text-sm text-gray-500">Loading Varnish config…</div>

  const enabled = config?.enabled ?? false

  return (
    <div className="p-8 max-w-2xl space-y-6">
      <h1 className="text-2xl font-bold">Varnish Cache</h1>
      <p className="text-sm text-gray-500">
        Enable Varnish as a reverse-proxy caching layer in front of this domain.
        Static assets and cacheable pages are served from memory, reducing backend load.
      </p>

      {/* Agent status banner */}
      {agentStatus && !agentStatus.varnish_installed && (
        <div className="p-4 bg-yellow-50 border border-yellow-200 rounded text-sm text-yellow-800">
          Varnish is not installed on this server. Install it with{' '}
          <code className="font-mono bg-yellow-100 px-1 rounded">dnf install varnish</code> before enabling.
        </div>
      )}

      {/* Status badge */}
      <div className="flex items-center gap-3">
        <span className="text-sm font-medium">Status:</span>
        {enabled ? (
          <span className="px-2 py-0.5 text-xs rounded bg-green-100 text-green-700 font-medium">Enabled</span>
        ) : (
          <span className="px-2 py-0.5 text-xs rounded bg-gray-100 text-gray-500">Disabled</span>
        )}
      </div>

      {/* Configuration form */}
      <div className="border rounded-lg p-5 space-y-4">
        <h2 className="font-semibold">Configuration</h2>

        <div>
          <label className="block text-xs font-medium mb-1">Backend Address</label>
          <input
            type="text"
            value={backend}
            onChange={e => setBackend(e.target.value)}
            placeholder="127.0.0.1:8080"
            className="w-full border rounded px-3 py-1.5 text-sm font-mono"
          />
          <p className="text-xs text-gray-400 mt-1">
            The HTTP backend Varnish proxies to (usually nginx on a non-80 port).
          </p>
        </div>

        <div>
          <label className="block text-xs font-medium mb-1">Default TTL (seconds)</label>
          <input
            type="number"
            min={0}
            value={ttl}
            onChange={e => setTTL(Number(e.target.value))}
            className="w-48 border rounded px-3 py-1.5 text-sm"
          />
          <p className="text-xs text-gray-400 mt-1">
            How long to cache responses that don&apos;t set their own Cache-Control header.
          </p>
        </div>

        <div className="flex gap-2 pt-2">
          <button
            disabled={!backend || enableMut.isPending}
            onClick={() => enableMut.mutate()}
            className="px-4 py-2 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 disabled:opacity-50"
          >
            {enableMut.isPending ? 'Applying…' : enabled ? 'Update Config' : 'Enable Varnish'}
          </button>

          {enabled && (
            <button
              onClick={() => setConfirmDisable(true)}
              className="px-4 py-2 border border-red-300 text-red-600 rounded text-sm hover:bg-red-50"
            >
              Disable Varnish
            </button>
          )}
        </div>
      </div>

      {/* Purge cache */}
      {enabled && (
        <div className="border rounded-lg p-5 space-y-4">
          <h2 className="font-semibold">Purge Cache</h2>
          <p className="text-xs text-gray-500">
            Issue a BAN on cached objects matching the URL path prefix.
            Use <code className="font-mono bg-gray-100 px-1 rounded">/</code> to purge the entire cache.
          </p>

          <div className="flex gap-2">
            <input
              type="text"
              value={purgePath}
              onChange={e => setPurgePath(e.target.value)}
              placeholder="/path/to/purge"
              className="flex-1 border rounded px-3 py-1.5 text-sm font-mono"
            />
            <button
              disabled={purgeMut.isPending}
              onClick={() => { setPurgeResult(null); purgeMut.mutate() }}
              className="px-4 py-2 bg-orange-600 text-white rounded text-sm hover:bg-orange-700 disabled:opacity-50"
            >
              {purgeMut.isPending ? 'Purging…' : 'Purge'}
            </button>
          </div>

          {purgeResult && (
            <div className="p-3 bg-green-50 border border-green-200 rounded text-xs font-mono">
              {purgeResult}
            </div>
          )}
        </div>
      )}

      {/* VCL path info */}
      {agentStatus?.vcl_path && (
        <div className="text-xs text-gray-400">
          VCL file: <code className="font-mono">{agentStatus.vcl_path}</code>
        </div>
      )}

      {/* Disable confirmation modal */}
      {confirmDisable && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-900 rounded-xl shadow-lg p-6 w-full max-w-sm space-y-4">
            <h2 className="text-lg font-semibold">Disable Varnish?</h2>
            <p className="text-sm text-gray-500">
              This will remove the VCL configuration and reload Varnish. Traffic will be served
              directly by the backend again.
            </p>
            <div className="flex gap-2">
              <button
                disabled={disableMut.isPending}
                onClick={() => disableMut.mutate()}
                className="flex-1 px-4 py-2 bg-red-600 text-white rounded text-sm hover:bg-red-700 disabled:opacity-50"
              >
                {disableMut.isPending ? 'Disabling…' : 'Disable'}
              </button>
              <button
                onClick={() => setConfirmDisable(false)}
                className="px-4 py-2 border rounded text-sm"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
