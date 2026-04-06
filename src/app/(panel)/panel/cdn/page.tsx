'use client'
import { useState, useEffect } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import { panelCDN } from '@/lib/api'

export default function CDNPage() {
  const [saved, setSaved] = useState(false)
  const [purged, setPurged] = useState(false)
  const [form, setForm] = useState({
    proxy_enabled: true,
    security_level: 'medium',
    cache_level: 'standard',
  })

  const { data: cdn, isLoading } = useQuery({
    queryKey: ['panel-cdn'],
    queryFn: () => panelCDN.get().then(r => r.data),
  })

  useEffect(() => {
    if (cdn) {
      setForm({
        proxy_enabled: cdn.proxy_enabled ?? true,
        security_level: cdn.security_level ?? 'medium',
        cache_level: cdn.cache_level ?? 'standard',
      })
    }
  }, [cdn])

  const saveMut = useMutation({
    mutationFn: () => panelCDN.save(form),
    onSuccess: () => { setSaved(true); setTimeout(() => setSaved(false), 3000) },
  })

  const purgeMut = useMutation({
    mutationFn: () => panelCDN.purge(),
    onSuccess: () => { setPurged(true); setTimeout(() => setPurged(false), 3000) },
  })

  return (
    <div className="p-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">CDN / Cloudflare</h1>
        <p className="text-sm text-gray-400 mt-1">Configure Cloudflare CDN settings for your domain</p>
      </div>

      {isLoading ? (
        <div className="text-gray-500">Loading…</div>
      ) : (
        <div className="max-w-lg space-y-4">
          {/* Zone Info */}
          {cdn?.zone_id && (
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
              <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Zone Info</h2>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <span className="text-gray-500 text-xs">Zone ID</span>
                  <div className="text-white font-mono text-xs mt-0.5 truncate">{cdn.zone_id}</div>
                </div>
                <div>
                  <span className="text-gray-500 text-xs">Name Servers</span>
                  <div className="text-white text-xs mt-0.5">{cdn.name_servers?.join(', ') ?? 'N/A'}</div>
                </div>
              </div>
            </div>
          )}

          {/* Settings */}
          <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-800">
              <h2 className="text-sm font-semibold text-white">Zone Configuration</h2>
            </div>
            <div className="p-6 space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-medium text-white">Proxy Status</div>
                  <div className="text-xs text-gray-400 mt-0.5">Route traffic through Cloudflare CDN and DDoS protection</div>
                </div>
                <button
                  onClick={() => setForm(f => ({ ...f, proxy_enabled: !f.proxy_enabled }))}
                  className={`relative w-11 h-6 rounded-full transition-colors ${form.proxy_enabled ? 'bg-brand-600' : 'bg-gray-700'}`}
                >
                  <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full transition-transform ${form.proxy_enabled ? 'translate-x-5' : ''}`} />
                </button>
              </div>

              <div>
                <label className="block text-sm font-medium text-white mb-1">Security Level</label>
                <select
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-brand-500"
                  value={form.security_level}
                  onChange={e => setForm(f => ({ ...f, security_level: e.target.value }))}
                >
                  <option value="off">Off</option>
                  <option value="essentially_off">Essentially Off</option>
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="under_attack">Under Attack</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-white mb-1">Cache Level</label>
                <select
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-brand-500"
                  value={form.cache_level}
                  onChange={e => setForm(f => ({ ...f, cache_level: e.target.value }))}
                >
                  <option value="bypass">Bypass</option>
                  <option value="standard">Standard</option>
                  <option value="aggressive">Aggressive</option>
                </select>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => saveMut.mutate()}
                  disabled={saveMut.isPending}
                  className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-50"
                >
                  {saved ? 'Saved!' : saveMut.isPending ? 'Saving…' : 'Save Settings'}
                </button>
                <button
                  onClick={() => purgeMut.mutate()}
                  disabled={purgeMut.isPending}
                  className="px-4 py-2 text-sm text-gray-300 border border-gray-700 hover:bg-gray-800 rounded-lg transition-colors disabled:opacity-50"
                >
                  {purged ? 'Cache Purged!' : purgeMut.isPending ? 'Purging…' : 'Purge Cache'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
