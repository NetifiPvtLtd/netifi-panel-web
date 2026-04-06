'use client'
import { useState } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import { panelInstaller } from '@/lib/api'

const APPS = [
  {
    id: 'wordpress',
    name: 'WordPress',
    desc: 'One-click WP install with WP-CLI',
    icon: '🌐',
  },
  {
    id: 'laravel',
    name: 'Laravel',
    desc: 'Latest Laravel via Composer',
    icon: '⚡',
  },
  {
    id: 'static',
    name: 'Static Site',
    desc: 'HTML/CSS starter template',
    icon: '📄',
  },
]

export default function InstallPage() {
  const [selected, setSelected] = useState<string | null>(null)
  const [form, setForm] = useState({ site_title: '', admin_email: '', admin_username: '' })
  const [result, setResult] = useState<{ admin_password?: string } | null>(null)

  const { data: status } = useQuery({
    queryKey: ['panel-install-status'],
    queryFn: () => panelInstaller.status().then(r => r.data),
  })

  const installMut = useMutation({
    mutationFn: () => panelInstaller.install({ app: selected, ...form }),
    onSuccess: (res) => {
      setResult(res.data)
    },
  })

  if (result) {
    return (
      <div className="p-8">
        <div className="max-w-md mx-auto text-center">
          <div className="text-5xl mb-4">✅</div>
          <h2 className="text-xl font-bold text-white mb-2">Installation Complete</h2>
          <p className="text-sm text-gray-400 mb-6">Your app has been installed successfully.</p>
          {result.admin_password && (
            <div className="bg-yellow-900/30 border border-yellow-800 rounded-xl p-4 mb-6 text-left">
              <p className="text-xs font-semibold text-yellow-400 mb-2">Admin Password — Save it now, it will not be shown again</p>
              <code className="text-sm text-white font-mono break-all">{result.admin_password}</code>
            </div>
          )}
          <button
            onClick={() => { setResult(null); setSelected(null); setForm({ site_title: '', admin_email: '', admin_username: '' }) }}
            className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium rounded-lg transition-colors"
          >
            Install Another App
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="p-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">App Installer</h1>
        <p className="text-sm text-gray-400 mt-1">Install popular web applications with one click</p>
        {status?.status === 'installing' && (
          <div className="mt-3 flex items-center gap-2 text-sm text-yellow-400">
            <span className="animate-spin">⟳</span>
            Installation in progress: {status.app}
          </div>
        )}
      </div>

      <div className="grid grid-cols-3 gap-4 mb-8">
        {APPS.map(app => (
          <button
            key={app.id}
            onClick={() => setSelected(app.id)}
            className={`bg-gray-900 border rounded-xl p-6 text-left transition-colors ${
              selected === app.id
                ? 'border-brand-500 bg-brand-950'
                : 'border-gray-800 hover:border-gray-600'
            }`}
          >
            <div className="text-3xl mb-3">{app.icon}</div>
            <div className="font-semibold text-white mb-1">{app.name}</div>
            <div className="text-xs text-gray-400">{app.desc}</div>
          </button>
        ))}
      </div>

      {selected && (
        <div className="max-w-md bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-800">
            <h2 className="text-sm font-semibold text-white">
              {APPS.find(a => a.id === selected)?.name} Setup
            </h2>
          </div>
          <div className="p-6 space-y-4">
            <div>
              <label className="block text-xs font-medium text-gray-400 mb-1">Site Title</label>
              <input
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-brand-500"
                value={form.site_title}
                onChange={e => setForm(f => ({ ...f, site_title: e.target.value }))}
                placeholder="My Website"
              />
            </div>
            {selected === 'wordpress' && (
              <>
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">Admin Email</label>
                  <input
                    type="email"
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-brand-500"
                    value={form.admin_email}
                    onChange={e => setForm(f => ({ ...f, admin_email: e.target.value }))}
                    placeholder="admin@example.com"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">Admin Username</label>
                  <input
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-brand-500"
                    value={form.admin_username}
                    onChange={e => setForm(f => ({ ...f, admin_username: e.target.value }))}
                    placeholder="wpadmin"
                  />
                </div>
              </>
            )}
            <button
              onClick={() => installMut.mutate()}
              disabled={!form.site_title || installMut.isPending}
              className="w-full px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-50"
            >
              {installMut.isPending ? 'Installing…' : `Install ${APPS.find(a => a.id === selected)?.name}`}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
