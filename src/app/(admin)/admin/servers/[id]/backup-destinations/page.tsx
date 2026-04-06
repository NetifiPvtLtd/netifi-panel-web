'use client'
import { useState } from 'react'
import { useParams } from 'next/navigation'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { adminBackupDestinations } from '@/lib/api'
import { Archive, Plus, Trash2, CheckCircle, XCircle, Loader2 } from 'lucide-react'

interface Destination {
  id: string
  name: string
  provider: string
  created_at: string
}

const PROVIDERS = [
  { value: 's3',       label: 'Amazon S3' },
  { value: 'wasabi',   label: 'Wasabi' },
  { value: 'do_spaces',label: 'DigitalOcean Spaces' },
  { value: 'hetzner',  label: 'Hetzner Storage Box (SFTP)' },
  { value: 'sftp',     label: 'SFTP' },
  { value: 'rclone',   label: 'rclone (custom remote)' },
]

const PROVIDER_FIELDS: Record<string, { key: string; label: string; type?: string }[]> = {
  s3:        [{ key:'access_key', label:'Access Key' }, { key:'secret_key', label:'Secret Key', type:'password' }, { key:'bucket', label:'Bucket' }, { key:'endpoint', label:'Endpoint (optional)' }, { key:'region', label:'Region' }],
  wasabi:    [{ key:'access_key', label:'Access Key' }, { key:'secret_key', label:'Secret Key', type:'password' }, { key:'bucket', label:'Bucket' }, { key:'endpoint', label:'Endpoint', }, { key:'region', label:'Region' }],
  do_spaces: [{ key:'access_key', label:'Access Key' }, { key:'secret_key', label:'Secret Key', type:'password' }, { key:'bucket', label:'Space Name' }, { key:'endpoint', label:'Endpoint (e.g. nyc3.digitaloceanspaces.com)' }],
  hetzner:   [{ key:'host', label:'Host' }, { key:'user', label:'Username' }, { key:'password', label:'Password', type:'password' }, { key:'port', label:'Port (default 22)' }],
  sftp:      [{ key:'host', label:'Host' }, { key:'user', label:'Username' }, { key:'password', label:'Password', type:'password' }, { key:'port', label:'Port (default 22)' }],
  rclone:    [{ key:'remote', label:'rclone Remote Name (as in rclone.conf)' }],
}

export default function BackupDestinationsPage() {
  const { id: serverId } = useParams<{ id: string }>()
  const qc = useQueryClient()

  const { data, isLoading } = useQuery<Destination[]>({
    queryKey: ['backup-destinations', serverId],
    queryFn: () => adminBackupDestinations.list(serverId).then(r => r.data),
  })

  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ name: '', provider: 's3' })
  const [fields, setFields] = useState<Record<string, string>>({})
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [testResults, setTestResults] = useState<Record<string, 'ok' | 'fail' | 'testing'>>({})

  const setField = (k: string, v: string) => setFields(f => ({ ...f, [k]: v }))

  const createMut = useMutation({
    mutationFn: () => adminBackupDestinations.create(serverId, {
      name: form.name, provider: form.provider, config: fields,
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['backup-destinations', serverId] })
      setShowForm(false)
      setForm({ name: '', provider: 's3' })
      setFields({})
    },
  })

  const deleteMut = useMutation({
    mutationFn: (id: string) => adminBackupDestinations.delete(serverId, id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['backup-destinations', serverId] }); setDeleteId(null) },
  })

  const testDest = async (id: string) => {
    setTestResults(t => ({ ...t, [id]: 'testing' }))
    try {
      await adminBackupDestinations.test(serverId, id)
      setTestResults(t => ({ ...t, [id]: 'ok' }))
    } catch {
      setTestResults(t => ({ ...t, [id]: 'fail' }))
    }
  }

  const providerFields = PROVIDER_FIELDS[form.provider] ?? []

  return (
    <div className="p-6 max-w-2xl">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <Archive size={18} className="text-indigo-400" />
          <h1 className="text-xl font-semibold text-white">Backup Destinations</h1>
        </div>
        <button onClick={() => setShowForm(true)}
          className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm px-4 py-2 rounded transition-colors">
          <Plus size={13} /> Add Destination
        </button>
      </div>

      {/* Create form */}
      {showForm && (
        <div className="bg-gray-900 border border-gray-800 rounded-lg p-5 mb-5 space-y-4">
          <h2 className="text-sm font-medium text-white">New Backup Destination</h2>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-gray-400 mb-1.5">Name</label>
              <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                placeholder="My S3 Bucket"
                className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500" />
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1.5">Provider</label>
              <select value={form.provider}
                onChange={e => { setForm(f => ({ ...f, provider: e.target.value })); setFields({}) }}
                className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500">
                {PROVIDERS.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            {providerFields.map(f => (
              <div key={f.key}>
                <label className="block text-xs text-gray-400 mb-1.5">{f.label}</label>
                <input
                  type={f.type ?? 'text'}
                  value={fields[f.key] ?? ''}
                  onChange={e => setField(f.key, e.target.value)}
                  className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
                />
              </div>
            ))}
          </div>
          {createMut.isError && (
            <p className="text-red-400 text-xs">{(createMut.error as any)?.response?.data?.error ?? 'Failed'}</p>
          )}
          <div className="flex gap-3">
            <button onClick={() => createMut.mutate()} disabled={!form.name || createMut.isPending}
              className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm px-4 py-2 rounded">
              {createMut.isPending ? 'Creating…' : 'Create'}
            </button>
            <button onClick={() => setShowForm(false)} className="text-gray-400 hover:text-gray-200 text-sm px-3 py-2">Cancel</button>
          </div>
        </div>
      )}

      {/* List */}
      {isLoading ? (
        <div className="text-gray-500 text-sm">Loading…</div>
      ) : !data?.length ? (
        <div className="bg-gray-900 border border-gray-800 rounded-lg p-8 text-center">
          <Archive size={24} className="text-gray-600 mx-auto mb-2" />
          <p className="text-gray-400 text-sm">No backup destinations configured.</p>
          <p className="text-gray-600 text-xs mt-1">Add S3, Wasabi, SFTP, or any rclone-compatible destination.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {data.map(d => (
            <div key={d.id} className="bg-gray-900 border border-gray-800 rounded-lg px-4 py-3 flex items-center gap-3">
              <Archive size={14} className="text-indigo-400 flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-white">{d.name}</div>
                <div className="text-xs text-gray-500">{PROVIDERS.find(p => p.value === d.provider)?.label ?? d.provider}</div>
              </div>
              {/* Test connection */}
              <button onClick={() => testDest(d.id)} disabled={testResults[d.id] === 'testing'}
                className="text-xs text-gray-400 hover:text-indigo-300 border border-gray-700 rounded px-2 py-1 transition-colors flex items-center gap-1">
                {testResults[d.id] === 'testing' ? <><Loader2 size={11} className="animate-spin" /> Testing…</>
                  : testResults[d.id] === 'ok' ? <><CheckCircle size={11} className="text-green-400" /> OK</>
                  : testResults[d.id] === 'fail' ? <><XCircle size={11} className="text-red-400" /> Failed</>
                  : 'Test'}
              </button>
              <button onClick={() => setDeleteId(d.id)} className="text-gray-600 hover:text-red-400 transition-colors p-1">
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Delete confirm */}
      {deleteId && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
          <div className="bg-gray-900 border border-gray-800 rounded-lg p-6 w-80">
            <h3 className="text-white font-medium mb-2">Delete destination?</h3>
            <p className="text-gray-400 text-sm mb-5">Existing backup policies referencing this destination will no longer work.</p>
            <div className="flex gap-3 justify-end">
              <button onClick={() => setDeleteId(null)} className="text-gray-400 text-sm px-3 py-1.5">Cancel</button>
              <button onClick={() => deleteMut.mutate(deleteId)} disabled={deleteMut.isPending}
                className="bg-red-700 hover:bg-red-600 disabled:opacity-50 text-white text-sm px-4 py-1.5 rounded">
                {deleteMut.isPending ? 'Deleting…' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
