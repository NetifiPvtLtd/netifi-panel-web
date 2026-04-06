'use client'
import { useState } from 'react'
import { useParams } from 'next/navigation'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { adminFirewall, servers } from '@/lib/api'
import { Plus, Trash2, Pause, Play } from 'lucide-react'

export default function FirewallPage() {
  const { id: serverId } = useParams<{ id: string }>()
  const qc = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ direction: 'in', protocol: 'tcp', port: '', source_ip: '', action: 'allow', comment: '' })

  const { data: server } = useQuery({ queryKey: ['server', serverId], queryFn: () => servers.get(serverId).then(r => r.data) })
  const { data: rules = [], isLoading } = useQuery({ queryKey: ['firewall', serverId], queryFn: () => adminFirewall.list(serverId).then(r => r.data) })

  const createMut = useMutation({ mutationFn: () => adminFirewall.create(serverId, form), onSuccess: () => { qc.invalidateQueries({ queryKey: ['firewall', serverId] }); setShowForm(false); setForm({ direction: 'in', protocol: 'tcp', port: '', source_ip: '', action: 'allow', comment: '' }) } })
  const toggleMut = useMutation({ mutationFn: ({ id, enabled }: { id: string; enabled: boolean }) => adminFirewall.setEnabled(serverId, id, enabled), onSuccess: () => qc.invalidateQueries({ queryKey: ['firewall', serverId] }) })
  const deleteMut = useMutation({ mutationFn: (id: string) => adminFirewall.delete(serverId, id), onSuccess: () => qc.invalidateQueries({ queryKey: ['firewall', serverId] }) })

  return (
    <div className="p-6 max-w-3xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div><h1 className="text-xl font-semibold">Firewall Rules</h1>{server && <p className="text-sm text-gray-500 mt-1">{server.name}</p>}</div>
        <button onClick={() => setShowForm(s => !s)} className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium px-3 py-2 rounded-md"><Plus size={14} /> Add Rule</button>
      </div>

      {showForm && (
        <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-6 space-y-3">
          <p className="text-sm font-semibold">New Firewall Rule</p>
          <div className="grid grid-cols-3 gap-3">
            {(['direction', 'protocol', 'action'] as const).map(field => (
              <div key={field}>
                <label className="text-xs text-gray-500 block mb-1 capitalize">{field}</label>
                <select className="w-full bg-gray-950 border border-gray-700 rounded px-2 py-1.5 text-sm text-white" value={form[field]} onChange={e => setForm(f => ({ ...f, [field]: e.target.value }))}>
                  {field === 'direction' && <><option value="in">Inbound</option><option value="out">Outbound</option></>}
                  {field === 'protocol' && <><option>tcp</option><option>udp</option><option>icmp</option></>}
                  {field === 'action' && <><option>allow</option><option>deny</option></>}
                </select>
              </div>
            ))}
            <div><label className="text-xs text-gray-500 block mb-1">Port</label><input className="w-full bg-gray-950 border border-gray-700 rounded px-2 py-1.5 text-sm text-white" placeholder="22 or 8000-9000" value={form.port} onChange={e => setForm(f => ({ ...f, port: e.target.value }))} /></div>
            <div><label className="text-xs text-gray-500 block mb-1">Source IP / CIDR</label><input className="w-full bg-gray-950 border border-gray-700 rounded px-2 py-1.5 text-sm text-white" placeholder="0.0.0.0/0" value={form.source_ip} onChange={e => setForm(f => ({ ...f, source_ip: e.target.value }))} /></div>
            <div><label className="text-xs text-gray-500 block mb-1">Comment</label><input className="w-full bg-gray-950 border border-gray-700 rounded px-2 py-1.5 text-sm text-white" placeholder="Optional" value={form.comment} onChange={e => setForm(f => ({ ...f, comment: e.target.value }))} /></div>
          </div>
          <div className="flex gap-2">
            <button onClick={() => createMut.mutate()} disabled={createMut.isPending} className="bg-indigo-600 hover:bg-indigo-500 text-white text-sm px-3 py-1.5 rounded">{createMut.isPending ? 'Adding…' : 'Add Rule'}</button>
            <button onClick={() => setShowForm(false)} className="text-gray-500 text-sm px-3 py-1.5">Cancel</button>
          </div>
        </div>
      )}

      {isLoading ? <p className="text-sm text-gray-500">Loading…</p> : rules.length === 0 ? (
        <div className="bg-gray-900 border border-gray-800 rounded-lg p-8 text-center text-gray-500 text-sm">No firewall rules. Traffic is controlled by the OS defaults.</div>
      ) : (
        <div className="bg-gray-900 border border-gray-800 rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-gray-800 text-xs text-gray-500 uppercase tracking-wide">
              <th className="text-left px-4 py-3">Dir</th><th className="text-left px-4 py-3">Protocol</th><th className="text-left px-4 py-3">Port</th><th className="text-left px-4 py-3">Source</th><th className="text-left px-4 py-3">Action</th><th className="text-left px-4 py-3">Comment</th><th className="px-4 py-3"></th>
            </tr></thead>
            <tbody>
              {rules.map((rule: { id: string; direction: string; protocol: string; port?: string; source_ip?: string; action: string; comment?: string; is_enabled: boolean }) => (
                <tr key={rule.id} className="border-b border-gray-800/60 last:border-0 hover:bg-gray-800/30">
                  <td className="px-4 py-3"><span className="text-xs bg-gray-800 text-gray-300 px-2 py-0.5 rounded">{rule.direction}</span></td>
                  <td className="px-4 py-3 font-mono text-xs">{rule.protocol}</td>
                  <td className="px-4 py-3 font-mono text-xs">{rule.port || '—'}</td>
                  <td className="px-4 py-3 font-mono text-xs">{rule.source_ip || '—'}</td>
                  <td className="px-4 py-3"><span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${rule.action === 'allow' ? 'bg-emerald-950 text-emerald-400' : 'bg-red-950 text-red-400'}`}>{rule.action}</span></td>
                  <td className="px-4 py-3 text-gray-500 text-xs">{rule.comment || '—'}</td>
                  <td className="px-4 py-3 text-right flex items-center gap-2 justify-end">
                    <button onClick={() => toggleMut.mutate({ id: rule.id, enabled: !rule.is_enabled })} className={rule.is_enabled ? 'text-emerald-400 hover:text-yellow-400' : 'text-gray-500 hover:text-emerald-400'}>{rule.is_enabled ? <Pause size={13} /> : <Play size={13} />}</button>
                    <button onClick={() => deleteMut.mutate(rule.id)} className="text-gray-500 hover:text-red-400"><Trash2 size={13} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
