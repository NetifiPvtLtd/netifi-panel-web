'use client'
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { adminWebhooks } from '@/lib/api'
import { Webhook, Plus, Trash2, ChevronDown, ChevronRight } from 'lucide-react'

const ALL_EVENTS = [
  'domain.created', 'domain.deleted', 'domain.suspended',
  'job.completed', 'job.failed',
  'server.online', 'server.offline',
  'ssl.issued', 'ssl.expiring',
  'backup.completed', 'backup.failed',
]

export default function WebhooksPage() {
  const qc = useQueryClient()
  const [showCreate, setShowCreate] = useState(false)
  const [url, setUrl] = useState('')
  const [events, setEvents] = useState<string[]>([])
  const [expanded, setExpanded] = useState<string | null>(null)

  const { data: hooks = [] } = useQuery({
    queryKey: ['admin-webhooks'],
    queryFn: () => adminWebhooks.list().then(r => r.data ?? []),
  })

  const { data: deliveries = [] } = useQuery({
    queryKey: ['webhook-deliveries', expanded],
    queryFn: () => expanded ? adminWebhooks.listDeliveries(expanded).then(r => r.data ?? []) : Promise.resolve([]),
    enabled: !!expanded,
  })

  const create = useMutation({
    mutationFn: () => adminWebhooks.create({ url, events }),
    onSuccess: () => { setUrl(''); setEvents([]); setShowCreate(false); qc.invalidateQueries({ queryKey: ['admin-webhooks'] }) },
  })

  const del = useMutation({
    mutationFn: (id: string) => adminWebhooks.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-webhooks'] }),
  })

  function toggleEvent(e: string) {
    setEvents(prev => prev.includes(e) ? prev.filter(x => x !== e) : [...prev, e])
  }

  return (
    <div className="p-6 max-w-3xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-lg font-semibold" style={{ color: 'var(--nc-text)' }}>Webhooks</h1>
          <p className="text-xs mt-0.5" style={{ color: 'var(--nc-text-3)' }}>HMAC-signed HTTP callbacks for platform events</p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium bg-indigo-600 text-white hover:bg-indigo-700"
        >
          <Plus size={13} /> Add Endpoint
        </button>
      </div>

      {showCreate && (
        <div className="mb-4 p-4 rounded-lg border" style={{ background: 'var(--nc-bg-card)', borderColor: 'var(--nc-border)' }}>
          <p className="text-sm font-medium mb-3" style={{ color: 'var(--nc-text)' }}>Add Webhook Endpoint</p>
          <div className="space-y-3">
            <div>
              <label className="block text-xs mb-1" style={{ color: 'var(--nc-text-3)' }}>Endpoint URL</label>
              <input
                value={url} onChange={e => setUrl(e.target.value)}
                placeholder="https://example.com/webhook"
                className="w-full px-3 py-2 rounded text-xs border outline-none"
                style={{ background: 'var(--nc-bg)', borderColor: 'var(--nc-border)', color: 'var(--nc-text)' }}
              />
            </div>
            <div>
              <label className="block text-xs mb-2" style={{ color: 'var(--nc-text-3)' }}>Events to subscribe</label>
              <div className="flex flex-wrap gap-2">
                {ALL_EVENTS.map(ev => (
                  <button
                    key={ev}
                    onClick={() => toggleEvent(ev)}
                    className="px-2 py-0.5 rounded text-xs border transition-colors"
                    style={{
                      background: events.includes(ev) ? 'rgba(99,102,241,0.15)' : 'var(--nc-bg)',
                      borderColor: events.includes(ev) ? '#6366f1' : 'var(--nc-border)',
                      color: events.includes(ev) ? '#818cf8' : 'var(--nc-text-3)',
                    }}
                  >{ev}</button>
                ))}
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => create.mutate()}
                disabled={!url || events.length === 0 || create.isPending}
                className="px-3 py-1.5 rounded text-xs font-medium bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                {create.isPending ? 'Saving…' : 'Save'}
              </button>
              <button onClick={() => setShowCreate(false)} className="px-3 py-1.5 rounded text-xs" style={{ color: 'var(--nc-text-3)' }}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      <div className="space-y-2">
        {hooks.length === 0 ? (
          <div className="rounded-lg border p-8 text-center" style={{ borderColor: 'var(--nc-border)' }}>
            <Webhook size={24} className="mx-auto mb-2 opacity-30" style={{ color: 'var(--nc-text-3)' }} />
            <p className="text-xs" style={{ color: 'var(--nc-text-3)' }}>No webhooks configured</p>
          </div>
        ) : hooks.map((h: any) => (
          <div key={h.id} className="rounded-lg border" style={{ background: 'var(--nc-bg-card)', borderColor: 'var(--nc-border)' }}>
            <div className="flex items-center gap-3 px-4 py-3">
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium truncate font-mono" style={{ color: 'var(--nc-text)' }}>{h.url}</p>
                <div className="flex gap-1 mt-1 flex-wrap">
                  {(h.events ?? []).map((ev: string) => (
                    <span key={ev} className="text-[10px] px-1.5 py-0.5 rounded bg-indigo-900/30 text-indigo-400">{ev}</span>
                  ))}
                </div>
              </div>
              <button
                onClick={() => setExpanded(expanded === h.id ? null : h.id)}
                className="p-1.5 rounded text-gray-500 hover:text-gray-300"
              >
                {expanded === h.id ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
              </button>
              <button
                onClick={() => del.mutate(h.id)}
                className="p-1.5 rounded text-gray-500 hover:text-red-400"
              ><Trash2 size={13} /></button>
            </div>
            {expanded === h.id && (
              <div style={{ borderTop: '1px solid var(--nc-border)' }}>
                <p className="px-4 py-2 text-[11px] font-medium" style={{ color: 'var(--nc-text-3)' }}>Recent Deliveries</p>
                {deliveries.length === 0 ? (
                  <p className="px-4 pb-3 text-xs" style={{ color: 'var(--nc-text-3)' }}>No deliveries yet</p>
                ) : deliveries.slice(0, 10).map((d: any) => (
                  <div key={d.id} className="flex items-center gap-3 px-4 py-2" style={{ borderTop: '1px solid var(--nc-border)' }}>
                    <span className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${d.status === 'success' ? 'bg-green-900/30 text-green-400' : 'bg-red-900/30 text-red-400'}`}>
                      {d.status_code || d.status}
                    </span>
                    <span className="text-xs font-mono" style={{ color: 'var(--nc-text-2)' }}>{d.event}</span>
                    <span className="ml-auto text-xs" style={{ color: 'var(--nc-text-3)' }}>{new Date(d.created_at).toLocaleString()}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
