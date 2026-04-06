'use client'
import { useState } from 'react'
import { useParams } from 'next/navigation'
import { useQuery, useMutation } from '@tanstack/react-query'
import { adminSrvConfig } from '@/lib/api'
import { Save, CheckCircle } from 'lucide-react'

type SrvConfig = { name: string; config_path: string; test_cmd: string }
type Setting = { key: string; value: string }

export default function ConfigEditorPage() {
  const { id: serverId } = useParams<{ id: string }>()
  const [selectedSvc, setSelectedSvc] = useState('')
  const [rawContent, setRawContent] = useState('')
  const [mode, setMode] = useState<'visual' | 'raw'>('visual')
  const [saved, setSaved] = useState(false)
  const [err, setErr] = useState('')

  const { data: services = [] } = useQuery<SrvConfig[]>({
    queryKey: ['srvconfig-services', serverId],
    queryFn: () => adminSrvConfig.listServices(serverId).then(r => r.data ?? []),
  })

  const { data: settings = [], isLoading: settingsLoading } = useQuery<Setting[]>({
    queryKey: ['srvconfig-settings', serverId, selectedSvc],
    queryFn: () => adminSrvConfig.getSettings(serverId, selectedSvc).then(r => r.data ?? []),
    enabled: !!selectedSvc && mode === 'visual',
  })

  const selectedCfg = services.find(s => s.name === selectedSvc)

  const { isLoading: fileLoading } = useQuery({
    queryKey: ['srvconfig-file', serverId, selectedSvc],
    queryFn: () => adminSrvConfig.readFile(serverId, selectedCfg!.config_path).then(r => {
      setRawContent(r.data?.content ?? '')
      return r.data
    }),
    enabled: !!selectedSvc && !!selectedCfg && mode === 'raw',
  })

  const writeMut = useMutation({
    mutationFn: () => adminSrvConfig.writeFile(serverId, selectedCfg!.config_path, rawContent, selectedSvc),
    onSuccess: () => { setSaved(true); setErr(''); setTimeout(() => setSaved(false), 3000) },
    onError: (e: any) => setErr(e?.response?.data?.error ?? 'Write failed'),
  })

  const setSettingMut = useMutation({
    mutationFn: ({ key, value }: Setting) => adminSrvConfig.setSetting(serverId, selectedSvc, key, value),
    onSuccess: () => { setSaved(true); setTimeout(() => setSaved(false), 3000) },
  })

  return (
    <div className="p-6 max-w-3xl">
      <h2 className="text-base font-semibold text-white mb-4">Config Editor</h2>

      <div className="flex items-center gap-4 mb-5">
        <div className="flex-1">
          <label className="block text-xs text-gray-500 mb-1">Service</label>
          <select
            value={selectedSvc}
            onChange={e => { setSelectedSvc(e.target.value); setSaved(false); setErr('') }}
            className="w-full bg-gray-800 border border-gray-700 text-sm text-white rounded px-3 py-2 focus:outline-none focus:border-indigo-500"
          >
            <option value="">Select a service…</option>
            {services.map(s => <option key={s.name} value={s.name}>{s.name}</option>)}
          </select>
        </div>
        {selectedSvc && (
          <div className="flex gap-1 bg-gray-900 border border-gray-800 rounded p-1 mt-4">
            {(['visual', 'raw'] as const).map(m => (
              <button
                key={m}
                onClick={() => setMode(m)}
                className={`px-3 py-1 text-xs rounded transition-colors ${mode === m ? 'bg-indigo-600 text-white' : 'text-gray-400 hover:text-white'}`}
              >
                {m === 'visual' ? 'Visual' : 'Raw Edit'}
              </button>
            ))}
          </div>
        )}
      </div>

      {selectedCfg && (
        <p className="font-mono text-xs text-gray-500 mb-4 bg-gray-900 border border-gray-800 rounded px-3 py-2">
          {selectedCfg.config_path}
        </p>
      )}

      {!selectedSvc && (
        <div className="bg-gray-900 border border-gray-800 rounded-lg p-8 text-center text-gray-600 text-sm">
          Select a service to edit its configuration.
        </div>
      )}

      {/* Visual mode */}
      {selectedSvc && mode === 'visual' && (
        <div className="bg-gray-900 border border-gray-800 rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs text-gray-500 uppercase tracking-wide border-b border-gray-800">
                <th className="text-left px-4 py-2.5">Setting</th>
                <th className="text-left px-4 py-2.5">Value</th>
                <th className="px-4 py-2.5" />
              </tr>
            </thead>
            <tbody>
              {settingsLoading && <tr><td colSpan={3} className="px-4 py-4 text-gray-600 text-xs">Loading…</td></tr>}
              {settings.map(s => (
                <SettingRow
                  key={s.key}
                  setting={s}
                  onSave={(key, value) => setSettingMut.mutate({ key, value })}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Raw mode */}
      {selectedSvc && mode === 'raw' && (
        <div className="space-y-3">
          {fileLoading && <p className="text-xs text-gray-500">Loading file…</p>}
          <textarea
            value={rawContent}
            onChange={e => setRawContent(e.target.value)}
            rows={24}
            className="w-full bg-gray-950 border border-gray-800 rounded font-mono text-xs text-green-300 leading-relaxed p-4 focus:outline-none focus:border-indigo-600 resize-y"
            spellCheck={false}
          />
          {err && <p className="text-xs text-red-400">{err}</p>}
          <div className="flex items-center gap-3">
            <button
              onClick={() => writeMut.mutate()}
              disabled={writeMut.isPending}
              className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm px-4 py-2 rounded"
            >
              <Save size={14} />
              {writeMut.isPending ? 'Saving…' : 'Save & Test Config'}
            </button>
            {saved && <span className="flex items-center gap-1 text-green-400 text-sm"><CheckCircle size={13} /> Saved</span>}
          </div>
          <p className="text-xs text-gray-600">Config is tested before applying. If the test fails, the change is rolled back automatically.</p>
        </div>
      )}
    </div>
  )
}

function SettingRow({ setting, onSave }: { setting: { key: string; value: string }; onSave: (k: string, v: string) => void }) {
  const [val, setVal] = useState(setting.value)
  return (
    <tr className="border-b border-gray-800/50 last:border-0">
      <td className="px-4 py-2.5 font-mono text-xs text-gray-400">{setting.key}</td>
      <td className="px-4 py-2.5">
        <input
          value={val}
          onChange={e => setVal(e.target.value)}
          className="w-full bg-gray-800 border border-gray-700 text-xs text-white font-mono rounded px-2 py-1 focus:outline-none focus:border-indigo-500"
        />
      </td>
      <td className="px-4 py-2.5 text-right">
        <button
          onClick={() => onSave(setting.key, val)}
          disabled={val === setting.value}
          className="text-xs text-indigo-400 hover:text-indigo-300 disabled:opacity-30"
        >
          Apply
        </button>
      </td>
    </tr>
  )
}
