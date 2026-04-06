'use client'
import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import { useQuery, useMutation } from '@tanstack/react-query'
import { domains } from '@/lib/api'
import { Layers, CheckCircle } from 'lucide-react'

const APP_TYPES = [
  {
    value: 'php',
    label: 'PHP Application',
    desc: 'PHP-FPM via FastCGI socket. Suitable for WordPress, Laravel, etc.',
  },
  {
    value: 'static',
    label: 'Static Website',
    desc: 'Serve static HTML/CSS/JS files only. No server-side processing.',
  },
  {
    value: 'reverse-proxy',
    label: 'Reverse Proxy',
    desc: 'Forward all requests to a backend process on a custom port.',
    hasPort: true,
  },
  {
    value: 'nodejs',
    label: 'Node.js Application',
    desc: 'Proxy to a Node.js process. Default port: 3000.',
    hasPort: true,
    defaultPort: 3000,
  },
  {
    value: 'python',
    label: 'Python / WSGI Application',
    desc: 'Proxy to a Python/Gunicorn/uWSGI process. Default port: 8000.',
    hasPort: true,
    defaultPort: 8000,
  },
]

export default function DomainAppTypePage() {
  const { id: domainId } = useParams<{ id: string }>()

  const { data: domain } = useQuery({
    queryKey: ['domain', domainId],
    queryFn: () => domains.get(domainId).then(r => r.data),
  })

  const [selected, setSelected] = useState('php')
  const [proxyPort, setProxyPort] = useState(0)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    if (domain?.app_type) setSelected(domain.app_type)
  }, [domain])

  const selectedDef = APP_TYPES.find(t => t.value === selected)

  const saveMut = useMutation({
    mutationFn: () => domains.updateAppType(domainId, selected, proxyPort || undefined),
    onSuccess: () => {
      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
    },
  })

  return (
    <div className="p-6 max-w-2xl">
      <div className="flex items-center gap-2 mb-1">
        <Layers size={18} className="text-indigo-400" />
        <h1 className="text-xl font-semibold text-white">App Type</h1>
      </div>
      <p className="text-sm text-gray-400 mb-6">
        Changes the nginx vhost template. The config is tested before reload — bad configs are rolled back automatically.
      </p>

      <div className="space-y-2 mb-6">
        {APP_TYPES.map(t => (
          <button
            key={t.value}
            onClick={() => {
              setSelected(t.value)
              if (t.defaultPort) setProxyPort(t.defaultPort)
            }}
            className={`w-full text-left px-4 py-3 rounded-lg border transition-colors ${
              selected === t.value
                ? 'border-indigo-500 bg-indigo-900/20 text-white'
                : 'border-gray-700 bg-gray-900 text-gray-300 hover:border-gray-600'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">{t.label}</span>
              {selected === t.value && <CheckCircle size={14} className="text-indigo-400" />}
            </div>
            <p className="text-xs text-gray-500 mt-0.5">{t.desc}</p>
          </button>
        ))}
      </div>

      {selectedDef?.hasPort && (
        <div className="mb-6">
          <label className="block text-xs text-gray-400 mb-1.5">Backend Port</label>
          <input
            type="number"
            value={proxyPort || selectedDef.defaultPort || ''}
            onChange={e => setProxyPort(Number(e.target.value))}
            className="w-40 bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
          />
        </div>
      )}

      {saveMut.isError && (
        <p className="text-red-400 text-sm mb-3">{(saveMut.error as any)?.response?.data?.error ?? 'Failed to update'}</p>
      )}

      <div className="flex items-center gap-3">
        <button
          onClick={() => saveMut.mutate()}
          disabled={saveMut.isPending || selected === domain?.app_type}
          className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm px-5 py-2 rounded transition-colors"
        >
          {saveMut.isPending ? 'Applying…' : 'Apply & Reload Nginx'}
        </button>
        {saved && <span className="text-green-400 text-sm">Applied successfully</span>}
      </div>
    </div>
  )
}
