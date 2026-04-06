'use client'
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { panelDNS } from '@/lib/api'
import { Plus, Trash2, ChevronDown, ChevronRight, Globe } from 'lucide-react'

interface DNSZone {
  id: string
  domain_name: string
  status: string
  created_at: string
}

interface DNSRecord {
  id: string
  zone_id: string
  name: string
  type: string
  value: string
  ttl: number
  created_at: string
}

const RECORD_TYPES = ['A', 'AAAA', 'CNAME', 'MX', 'TXT', 'NS', 'SRV', 'CAA']

export default function PanelDNSPage() {
  const qc = useQueryClient()
  const [expandedZone, setExpandedZone] = useState<string | null>(null)
  const [addRecordZone, setAddRecordZone] = useState<string | null>(null)
  const [recordForm, setRecordForm] = useState({ name: '', type: 'A', value: '', ttl: 3600 })

  const { data: zones, isLoading } = useQuery<DNSZone[]>({
    queryKey: ['panel-dns-zones'],
    queryFn: () => panelDNS.listZones().then(r => r.data),
  })

  const { data: records } = useQuery<DNSRecord[]>({
    queryKey: ['panel-dns-records', expandedZone],
    queryFn: () => panelDNS.listRecords(expandedZone!).then(r => r.data),
    enabled: !!expandedZone,
  })

  const createZoneMut = useMutation({
    mutationFn: () => panelDNS.createZone(),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['panel-dns-zones'] }),
  })

  const deleteZoneMut = useMutation({
    mutationFn: (zoneId: string) => panelDNS.deleteZone(zoneId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['panel-dns-zones'] })
      setExpandedZone(null)
    },
  })

  const createRecordMut = useMutation({
    mutationFn: ({ zoneId, data }: { zoneId: string; data: typeof recordForm }) =>
      panelDNS.createRecord(zoneId, data),
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ['panel-dns-records', vars.zoneId] })
      setAddRecordZone(null)
      setRecordForm({ name: '', type: 'A', value: '', ttl: 3600 })
    },
  })

  const deleteRecordMut = useMutation({
    mutationFn: ({ zoneId, recordId }: { zoneId: string; recordId: string }) =>
      panelDNS.deleteRecord(zoneId, recordId),
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ['panel-dns-records', vars.zoneId] })
    },
  })

  const hasZone = zones && zones.length > 0

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold text-white">DNS Management</h1>
          <p className="text-gray-500 text-xs mt-1">Manage DNS zones and records for your domain</p>
        </div>
        {!hasZone && (
          <button
            onClick={() => createZoneMut.mutate()}
            disabled={createZoneMut.isPending}
            className="flex items-center gap-2 bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white text-sm px-4 py-2 rounded"
          >
            <Plus size={14} /> Create DNS Zone
          </button>
        )}
      </div>

      {isLoading && <p className="text-gray-600 text-sm">Loading…</p>}

      {!isLoading && !hasZone && (
        <div className="bg-gray-900 border border-gray-800 rounded-lg p-10 text-center">
          <Globe size={28} className="text-gray-600 mx-auto mb-3" />
          <p className="text-gray-400 text-sm">No DNS zone configured yet.</p>
          <p className="text-gray-600 text-xs mt-1">Create a zone to manage DNS records for your domain.</p>
        </div>
      )}

      {zones?.map(zone => (
        <div key={zone.id} className="bg-gray-900 border border-gray-800 rounded-lg mb-4 overflow-hidden">
          {/* Zone header */}
          <div className="flex items-center justify-between px-5 py-3 cursor-pointer hover:bg-gray-800/50 transition-colors"
            onClick={() => setExpandedZone(expandedZone === zone.id ? null : zone.id)}>
            <div className="flex items-center gap-3">
              {expandedZone === zone.id
                ? <ChevronDown size={15} className="text-gray-400" />
                : <ChevronRight size={15} className="text-gray-400" />}
              <span className="text-white font-medium text-sm">{zone.domain_name}</span>
              <span className={`text-xs px-2 py-0.5 rounded-full ${
                zone.status === 'active' ? 'bg-green-900 text-green-300' : 'bg-gray-800 text-gray-400'
              }`}>{zone.status}</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs text-gray-600">
                {new Date(zone.created_at).toLocaleDateString()}
              </span>
              <button
                onClick={e => {
                  e.stopPropagation()
                  if (confirm('Delete this DNS zone and all its records?')) {
                    deleteZoneMut.mutate(zone.id)
                  }
                }}
                className="text-gray-600 hover:text-red-400 transition-colors p-1"
              >
                <Trash2 size={13} />
              </button>
            </div>
          </div>

          {/* Records */}
          {expandedZone === zone.id && (
            <div className="border-t border-gray-800">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-800 text-gray-500 text-xs">
                    <th className="text-left px-5 py-2.5">Name</th>
                    <th className="text-left px-5 py-2.5">Type</th>
                    <th className="text-left px-5 py-2.5">Value</th>
                    <th className="text-left px-5 py-2.5">TTL</th>
                    <th className="px-5 py-2.5 text-right"></th>
                  </tr>
                </thead>
                <tbody>
                  {records?.map(rec => (
                    <tr key={rec.id} className="border-b border-gray-800/50">
                      <td className="px-5 py-2.5 text-gray-300 font-mono text-xs">{rec.name || '@'}</td>
                      <td className="px-5 py-2.5">
                        <span className="text-xs px-1.5 py-0.5 rounded bg-gray-800 text-gray-300 font-mono">{rec.type}</span>
                      </td>
                      <td className="px-5 py-2.5 text-gray-400 font-mono text-xs max-w-xs truncate">{rec.value}</td>
                      <td className="px-5 py-2.5 text-gray-500 text-xs">{rec.ttl}s</td>
                      <td className="px-5 py-2.5 text-right">
                        <button
                          onClick={() => deleteRecordMut.mutate({ zoneId: zone.id, recordId: rec.id })}
                          className="text-gray-600 hover:text-red-400 transition-colors"
                        >
                          <Trash2 size={13} />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {!records?.length && (
                    <tr><td colSpan={5} className="px-5 py-4 text-center text-gray-600 text-xs">No records yet.</td></tr>
                  )}
                </tbody>
              </table>

              {/* Add record form */}
              {addRecordZone === zone.id ? (
                <div className="px-5 py-4 border-t border-gray-800 bg-gray-950/30">
                  <h3 className="text-xs font-medium text-gray-400 mb-3">Add DNS Record</h3>
                  <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-3">
                    <div>
                      <label className="block text-xs text-gray-600 mb-1">Name</label>
                      <input
                        className="w-full bg-gray-800 border border-gray-700 rounded px-2 py-1.5 text-xs text-white font-mono"
                        placeholder="@ or subdomain"
                        value={recordForm.name}
                        onChange={e => setRecordForm(f => ({ ...f, name: e.target.value }))}
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-gray-600 mb-1">Type</label>
                      <select
                        className="w-full bg-gray-800 border border-gray-700 rounded px-2 py-1.5 text-xs text-white"
                        value={recordForm.type}
                        onChange={e => setRecordForm(f => ({ ...f, type: e.target.value }))}
                      >
                        {RECORD_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                      </select>
                    </div>
                    <div className="col-span-2">
                      <label className="block text-xs text-gray-600 mb-1">Value</label>
                      <input
                        className="w-full bg-gray-800 border border-gray-700 rounded px-2 py-1.5 text-xs text-white font-mono"
                        placeholder="1.2.3.4"
                        value={recordForm.value}
                        onChange={e => setRecordForm(f => ({ ...f, value: e.target.value }))}
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-gray-600 mb-1">TTL (s)</label>
                      <input
                        type="number"
                        className="w-full bg-gray-800 border border-gray-700 rounded px-2 py-1.5 text-xs text-white"
                        value={recordForm.ttl}
                        onChange={e => setRecordForm(f => ({ ...f, ttl: Number(e.target.value) }))}
                      />
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => createRecordMut.mutate({ zoneId: zone.id, data: recordForm })}
                      disabled={createRecordMut.isPending || !recordForm.name || !recordForm.value}
                      className="bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white text-xs px-3 py-1.5 rounded"
                    >
                      {createRecordMut.isPending ? 'Adding…' : 'Add Record'}
                    </button>
                    <button onClick={() => setAddRecordZone(null)} className="text-gray-500 text-xs px-3 py-1.5">
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className="px-5 py-3 border-t border-gray-800">
                  <button
                    onClick={() => setAddRecordZone(zone.id)}
                    className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-brand-400 transition-colors"
                  >
                    <Plus size={12} /> Add Record
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  )
}
