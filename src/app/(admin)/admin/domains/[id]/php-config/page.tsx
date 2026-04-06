'use client'
import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { adminPhpConfig, domains } from '@/lib/api'

const PHP_VERSIONS = ['8.3', '8.2', '8.1', '8.0', '7.4']
const MEMORY_OPTIONS = ['64M', '128M', '256M', '512M', '1024M']
const UPLOAD_OPTIONS = ['8M', '16M', '32M', '64M', '128M', '256M']

type PhpForm = {
  php_version: string
  memory_limit: string
  max_exec_time: number
  upload_max_size: string
  post_max_size: string
  display_errors: boolean
}

export default function DomainPhpConfigPage() {
  const { id: domainId } = useParams<{ id: string }>()
  const qc = useQueryClient()

  const { data: domain } = useQuery({
    queryKey: ['domain', domainId],
    queryFn: () => domains.get(domainId).then(r => r.data),
  })

  const { data: cfg, isLoading } = useQuery({
    queryKey: ['php-config', domainId],
    queryFn: () => adminPhpConfig.get(domainId).then(r => r.data),
  })

  const [form, setForm] = useState<PhpForm>({
    php_version: '8.2', memory_limit: '256M', max_exec_time: 60,
    upload_max_size: '64M', post_max_size: '64M', display_errors: false,
  })
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    if (cfg) setForm({
      php_version:    cfg.php_version,
      memory_limit:   cfg.memory_limit,
      max_exec_time:  cfg.max_exec_time,
      upload_max_size: cfg.upload_max_size,
      post_max_size:  cfg.post_max_size,
      display_errors: cfg.display_errors,
    })
  }, [cfg])

  const mut = useMutation({
    mutationFn: () => adminPhpConfig.update(domainId, form),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['php-config', domainId] })
      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
    },
  })

  function set<K extends keyof PhpForm>(key: K, val: PhpForm[K]) {
    setForm(p => ({ ...p, [key]: val }))
  }

  if (isLoading) return <div className="p-6 text-gray-500 text-sm">Loading…</div>

  return (
    <div className="p-6 max-w-2xl">
      <div className="mb-6">
        <h1 className="text-xl font-semibold text-white">PHP Configuration</h1>
        {domain && <p className="text-sm text-gray-500 mt-0.5">{domain.domain_name}</p>}
      </div>

      <div className="bg-gray-900 border border-gray-800 rounded-lg p-6 space-y-5">
        <div className="grid grid-cols-2 gap-5">
          <div>
            <label className="block text-xs text-gray-500 mb-1">PHP Version</label>
            <select
              className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white"
              value={form.php_version}
              onChange={e => set('php_version', e.target.value)}
            >
              {PHP_VERSIONS.map(v => <option key={v} value={v}>{v}</option>)}
            </select>
          </div>

          <div>
            <label className="block text-xs text-gray-500 mb-1">Memory Limit</label>
            <select
              className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white"
              value={form.memory_limit}
              onChange={e => set('memory_limit', e.target.value)}
            >
              {MEMORY_OPTIONS.map(v => <option key={v} value={v}>{v}</option>)}
            </select>
          </div>

          <div>
            <label className="block text-xs text-gray-500 mb-1">Max Execution Time (seconds)</label>
            <input
              type="number"
              min={1}
              max={3600}
              className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white"
              value={form.max_exec_time}
              onChange={e => set('max_exec_time', parseInt(e.target.value) || 60)}
            />
          </div>

          <div>
            <label className="block text-xs text-gray-500 mb-1">Upload Max File Size</label>
            <select
              className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white"
              value={form.upload_max_size}
              onChange={e => { set('upload_max_size', e.target.value); set('post_max_size', e.target.value) }}
            >
              {UPLOAD_OPTIONS.map(v => <option key={v} value={v}>{v}</option>)}
            </select>
            <p className="text-xs text-gray-600 mt-0.5">Also sets post_max_size</p>
          </div>
        </div>

        <label className="flex items-center gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={form.display_errors}
            onChange={e => set('display_errors', e.target.checked)}
            className="w-4 h-4 rounded border-gray-600 bg-gray-800 accent-brand-500"
          />
          <div>
            <span className="text-sm text-gray-300">Display Errors</span>
            <p className="text-xs text-gray-600">Enable only for development. Never on production.</p>
          </div>
        </label>

        <div className="flex items-center gap-4 pt-2 border-t border-gray-800">
          <button
            onClick={() => mut.mutate()}
            disabled={mut.isPending}
            className="bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white text-sm px-4 py-2 rounded"
          >
            {mut.isPending ? 'Saving…' : 'Save Configuration'}
          </button>
          {saved && <span className="text-xs text-green-400">Saved — agent will apply on next reload.</span>}
          {mut.isError && <span className="text-xs text-red-400">Failed to save.</span>}
        </div>
      </div>

      <p className="mt-3 text-xs text-gray-600">
        Changes are stored immediately. The agent applies them when the PHP-FPM pool is next reloaded or restarted.
      </p>
    </div>
  )
}
