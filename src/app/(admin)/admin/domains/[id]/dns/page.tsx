'use client'
import { useState } from 'react'
import { useParams } from 'next/navigation'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { adminDNS, domains, servers } from '@/lib/api'
import { Plus, Trash2, ChevronDown, ChevronRight } from 'lucide-react'

const RECORD_TYPES = ['A', 'AAAA', 'CNAME', 'MX', 'TXT', 'NS', 'SRV', 'CAA']

function RecordsPanel({ domainId, zone }: { domainId: string; zone: any }) {
  const qc = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ name: '', type: 'A', value: '', ttl: 300, priority: '' })

  const { data: records = [] } = useQuery({
    queryKey: ['dns-records', zone.id],
    queryFn: () => adminDNS.listRecords(domainId, zone.id).then(r => r.data ?? []),
  })

  const createMut = useMutation({
    mutationFn: () => adminDNS.createRecord(domainId, zone.id, {
      ...form,
      ttl: Number(form.ttl),
      priority: form.priority ? Number(form.priority) : undefined,
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['dns-records', zone.id] })
      setShowForm(false)
      setForm({ name: '', type: 'A', value: '', ttl: 300, priority: '' })
    },
  })

  const deleteMut = useMutation({
    mutationFn: (recordId: string) => adminDNS.deleteRecord(domainId, zone.id, recordId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['dns-records', zone.id] }),
  })

  return (
    <div className="mt-2 ml-6 border-l border-gray-800 pl-4">
      {records.map((rec: any) => (
        <div key={rec.id} className="flex items-center gap-3 py-1.5 text-xs group">
          <span className="w-14 text-brand-400 font-mono font-medium">{rec.type}</span>
          <span className="w-40 text-gray-300 font-mono truncate">{rec.name}</span>
          <span className="flex-1 text-gray-400 font-mono truncate">{rec.value}</span>
          <span className="text-gray-600 w-14 text-right">{rec.ttl}s</span>
          <button
            onClick={() => deleteMut.mutate(rec.id)}
            className="opacity-0 group-hover:opacity-100 text-gray-600 hover:text-red-400"
          >
            <Trash2 size={12} />
          </button>
        </div>
      ))}

      {showForm ? (
        <div className="mt-2 p-3 bg-gray-800/50 rounded border border-gray-700 space-y-2">
          <div className="grid grid-cols-4 gap-2">
            <div>
              <label className="block text-[10px] text-gray-500 mb-0.5">Type</label>
              <select
                className="w-full bg-gray-800 border border-gray-700 rounded px-2 py-1 text-xs text-white"
                value={form.type}
                onChange={e => setForm(p => ({ ...p, type: e.target.value }))}
              >
                {RECORD_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-[10px] text-gray-500 mb-0.5">Name</label>
              <input
                className="w-full bg-gray-800 border border-gray-700 rounded px-2 py-1 text-xs text-white font-mono"
                placeholder="@ or subdomain"
                value={form.name}
                onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
              />
            </div>
            <div className="col-span-2">
              <label className="block text-[10px] text-gray-500 mb-0.5">Value</label>
              <input
                className="w-full bg-gray-800 border border-gray-700 rounded px-2 py-1 text-xs text-white font-mono"
                placeholder="IP, hostname, or text"
                value={form.value}
                onChange={e => setForm(p => ({ ...p, value: e.target.value }))}
              />
            </div>
            <div>
              <label className="block text-[10px] text-gray-500 mb-0.5">TTL</label>
              <input
                type="number"
                className="w-full bg-gray-800 border border-gray-700 rounded px-2 py-1 text-xs text-white"
                value={form.ttl}
                onChange={e => setForm(p => ({ ...p, ttl: Number(e.target.value) }))}
              />
            </div>
            {(form.type === 'MX' || form.type === 'SRV') && (
              <div>
                <label className="block text-[10px] text-gray-500 mb-0.5">Priority</label>
                <input
                  type="number"
                  className="w-full bg-gray-800 border border-gray-700 rounded px-2 py-1 text-xs text-white"
                  value={form.priority}
                  onChange={e => setForm(p => ({ ...p, priority: e.target.value }))}
                />
              </div>
            )}
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => createMut.mutate()}
              disabled={createMut.isPending || !form.name || !form.value}
              className="bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white text-xs px-3 py-1 rounded"
            >
              {createMut.isPending ? 'Adding…' : 'Add Record'}
            </button>
            <button onClick={() => setShowForm(false)} className="text-gray-500 text-xs px-2">Cancel</button>
          </div>
        </div>
      ) : (
        <button
          onClick={() => setShowForm(true)}
          className="mt-1 flex items-center gap-1 text-xs text-gray-600 hover:text-brand-400"
        >
          <Plus size={11} /> Add record
        </button>
      )}
    </div>
  )
}

export default function DomainDNSPage() {
  const { id: domainId } = useParams<{ id: string }>()
  const qc = useQueryClient()
  const [expanded, setExpanded] = useState<Set<string>>(new Set())
  const [showZoneForm, setShowZoneForm] = useState(false)
  const [zoneForm, setZoneForm] = useState({ server_id: '', domain_name: '' })

  const { data: domain } = useQuery({
    queryKey: ['domain', domainId],
    queryFn: () => domains.get(domainId).then(r => r.data),
  })
  const { data: serverList } = useQuery({
    queryKey: ['servers'],
    queryFn: () => servers.list().then(r => r.data ?? []),
  })
  const { data: zones = [], isLoading } = useQuery({
    queryKey: ['dns-zones', domainId],
    queryFn: () => adminDNS.listZones(domainId).then(r => r.data ?? []),
  })

  const createZoneMut = useMutation({
    mutationFn: () => adminDNS.createZone(domainId, zoneForm),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['dns-zones', domainId] })
      setShowZoneForm(false)
      setZoneForm({ server_id: '', domain_name: '' })
    },
  })

  const deleteZoneMut = useMutation({
    mutationFn: (zoneId: string) => adminDNS.deleteZone(domainId, zoneId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['dns-zones', domainId] }),
  })

  function toggleExpand(id: string) {
    setExpanded(prev => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  return (
    <div className="p-6 max-w-3xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold text-white">DNS Zones</h1>
          {domain && <p className="text-sm text-gray-500 mt-0.5">{domain.domain_name}</p>}
        </div>
        <button
          onClick={() => setShowZoneForm(true)}
          className="flex items-center gap-2 bg-brand-600 hover:bg-brand-700 text-white text-sm px-4 py-2 rounded"
        >
          <Plus size={14} /> Add Zone
        </button>
      </div>

      {showZoneForm && (
        <div className="mb-5 bg-gray-900 border border-gray-800 rounded-lg p-4 space-y-3">
          <h3 className="text-sm font-medium text-gray-300">New DNS Zone</h3>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-gray-500 mb-1">Server</label>
              <select
                className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white"
                value={zoneForm.server_id}
                onChange={e => setZoneForm(p => ({ ...p, server_id: e.target.value }))}
              >
                <option value="">Select server…</option>
                {serverList?.map((s: any) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Zone Name</label>
              <input
                className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white font-mono"
                placeholder="example.com"
                value={zoneForm.domain_name}
                onChange={e => setZoneForm(p => ({ ...p, domain_name: e.target.value }))}
              />
            </div>
          </div>
          <div className="flex gap-3">
            <button
              onClick={() => createZoneMut.mutate()}
              disabled={createZoneMut.isPending || !zoneForm.server_id || !zoneForm.domain_name}
              className="bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white text-sm px-4 py-2 rounded"
            >
              {createZoneMut.isPending ? 'Creating…' : 'Create Zone'}
            </button>
            <button onClick={() => setShowZoneForm(false)} className="text-gray-400 text-sm px-4">Cancel</button>
          </div>
        </div>
      )}

      <div className="bg-gray-900 border border-gray-800 rounded-lg overflow-hidden">
        {isLoading && <div className="px-5 py-8 text-center text-gray-600 text-sm">Loading…</div>}
        {zones.map((zone: any) => (
          <div key={zone.id} className="border-b border-gray-800/60 last:border-0">
            <div className="flex items-center gap-3 px-4 py-3 hover:bg-gray-800/30">
              <button onClick={() => toggleExpand(zone.id)} className="text-gray-500 hover:text-white">
                {expanded.has(zone.id) ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
              </button>
              <span className="flex-1 font-mono text-sm text-gray-200">{zone.domain_name}</span>
              <span className={`text-xs px-2 py-0.5 rounded-full ${
                zone.status === 'active' ? 'bg-green-900 text-green-300' :
                zone.status === 'error'  ? 'bg-red-900 text-red-300' :
                'bg-gray-700 text-gray-400'}`}>
                {zone.status}
              </span>
              <span className="text-xs text-gray-600">serial {zone.serial}</span>
              <button
                onClick={() => { if (confirm(`Delete zone ${zone.domain_name}?`)) deleteZoneMut.mutate(zone.id) }}
                className="text-gray-600 hover:text-red-400"
              >
                <Trash2 size={13} />
              </button>
            </div>
            {expanded.has(zone.id) && <RecordsPanel domainId={domainId} zone={zone} />}
          </div>
        ))}
        {!isLoading && zones.length === 0 && (
          <div className="px-5 py-8 text-center text-gray-600 text-sm">No DNS zones configured.</div>
        )}
      </div>
    </div>
  )
}
