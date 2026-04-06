'use client'
import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import { useQuery, useMutation } from '@tanstack/react-query'
import { adminServerPHPConfig } from '@/lib/api'
import { Save, CheckCircle } from 'lucide-react'

const PHP_VERSIONS = ['8.3', '8.2', '8.1', '8.0', '7.4']

const SETTINGS_META = [
  { key: 'memory_limit',          label: 'Memory Limit',            hint: 'e.g. 256M' },
  { key: 'upload_max_filesize',   label: 'Upload Max Filesize',     hint: 'e.g. 64M' },
  { key: 'post_max_size',         label: 'POST Max Size',           hint: 'e.g. 64M' },
  { key: 'max_execution_time',    label: 'Max Execution Time',      hint: 'seconds' },
  { key: 'max_input_time',        label: 'Max Input Time',          hint: 'seconds' },
  { key: 'max_input_vars',        label: 'Max Input Vars',          hint: 'e.g. 3000' },
  { key: 'display_errors',        label: 'Display Errors',          hint: 'On / Off' },
  { key: 'error_reporting',       label: 'Error Reporting',         hint: 'e.g. E_ALL' },
  { key: 'date.timezone',         label: 'Timezone',                hint: 'e.g. UTC' },
  { key: 'default_charset',       label: 'Default Charset',         hint: 'e.g. UTF-8' },
  { key: 'session.gc_maxlifetime',label: 'Session GC Max Lifetime', hint: 'seconds' },
  { key: 'session.cookie_secure', label: 'Session Cookie Secure',   hint: '0 or 1' },
  { key: 'opcache.enable',        label: 'OPcache Enable',          hint: '0 or 1' },
  { key: 'opcache.memory_consumption', label: 'OPcache Memory',     hint: 'MB, e.g. 128' },
  { key: 'opcache.revalidate_freq', label: 'OPcache Revalidate Freq', hint: 'seconds' },
  { key: 'expose_php',            label: 'Expose PHP',              hint: 'On / Off' },
  { key: 'disable_functions',     label: 'Disabled Functions',      hint: 'comma-separated' },
  { key: 'allow_url_fopen',       label: 'Allow URL fopen',         hint: 'On / Off' },
]

export default function PHPIniPage() {
  const { id: serverId } = useParams<{ id: string }>()
  const [phpVer, setPhpVer] = useState('8.3')
  const [values, setValues] = useState<Record<string, string>>({})
  const [saved, setSaved] = useState(false)
  const [saveErr, setSaveErr] = useState('')

  const { data, isLoading } = useQuery({
    queryKey: ['php-ini', serverId, phpVer],
    queryFn: () => adminServerPHPConfig.get(serverId, phpVer).then(r => r.data as Record<string, string>),
  })

  useEffect(() => {
    if (data) setValues(data)
  }, [data])

  const saveMut = useMutation({
    mutationFn: () => adminServerPHPConfig.set(serverId, phpVer, values),
    onSuccess: () => { setSaved(true); setSaveErr(''); setTimeout(() => setSaved(false), 3000) },
    onError: (e: any) => setSaveErr(e?.response?.data?.error ?? 'Save failed'),
  })

  return (
    <div className="p-6 max-w-2xl">
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-base font-semibold text-white">PHP.ini Global Settings</h2>
        <select
          value={phpVer}
          onChange={e => setPhpVer(e.target.value)}
          className="bg-gray-800 border border-gray-700 text-sm text-white rounded px-3 py-1.5 focus:outline-none focus:border-indigo-500"
        >
          {PHP_VERSIONS.map(v => <option key={v}>PHP {v}</option>)}
        </select>
      </div>

      <p className="text-xs text-gray-500 mb-5">
        Modifies <code className="font-mono text-gray-400">/etc/opt/remi/php{phpVer.replace('.','')}/php.ini</code>.
        PHP-FPM is reloaded automatically after save.
      </p>

      {isLoading && <p className="text-sm text-gray-500">Loading…</p>}

      {!isLoading && (
        <div className="space-y-3">
          {SETTINGS_META.map(s => (
            <div key={s.key} className="flex items-center gap-3">
              <label className="w-52 text-xs text-gray-400 shrink-0">{s.label}</label>
              <input
                value={values[s.key] ?? ''}
                onChange={e => setValues(prev => ({ ...prev, [s.key]: e.target.value }))}
                placeholder={s.hint}
                className="flex-1 bg-gray-800 border border-gray-700 text-sm text-white font-mono rounded px-3 py-1.5 focus:outline-none focus:border-indigo-500"
              />
            </div>
          ))}

          {saveErr && <p className="text-xs text-red-400">{saveErr}</p>}

          <div className="flex items-center gap-3 pt-2">
            <button
              onClick={() => saveMut.mutate()}
              disabled={saveMut.isPending}
              className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm px-4 py-2 rounded transition-colors"
            >
              <Save size={14} />
              {saveMut.isPending ? 'Saving…' : 'Save & Reload FPM'}
            </button>
            {saved && <span className="flex items-center gap-1 text-green-400 text-sm"><CheckCircle size={13} /> Saved</span>}
          </div>
        </div>
      )}
    </div>
  )
}
