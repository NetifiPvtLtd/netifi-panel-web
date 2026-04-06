'use client'
import { useState } from 'react'
import { useParams } from 'next/navigation'
import { useQuery, useMutation } from '@tanstack/react-query'
import { servers } from '@/lib/api'
import { RotateCcw, Power, Clock, AlertTriangle, CheckCircle } from 'lucide-react'

const SERVICES = [
  'nginx', 'httpd', 'mysqld', 'postgresql',
  'php8.3-php-fpm', 'php8.2-php-fpm', 'php8.1-php-fpm',
  'redis', 'proftpd', 'fail2ban', 'named',
]

const TZ_PRESETS = [
  'UTC', 'America/New_York', 'America/Chicago', 'America/Los_Angeles',
  'Europe/London', 'Europe/Paris', 'Europe/Berlin', 'Europe/Moscow',
  'Asia/Kolkata', 'Asia/Singapore', 'Asia/Tokyo', 'Australia/Sydney',
]

export default function ServerOverviewPage() {
  const { id: serverId } = useParams<{ id: string }>()

  const { data: server } = useQuery({
    queryKey: ['server', serverId],
    queryFn: () => servers.get(serverId).then(r => r.data),
  })

  const { data: latest } = useQuery({
    queryKey: ['metrics-latest', serverId],
    queryFn: () => servers.metricsLatest(serverId).then(r => r.data),
    refetchInterval: 60_000,
  })

  const { data: tz, refetch: refetchTz } = useQuery({
    queryKey: ['server-tz', serverId],
    queryFn: () => servers.getTimezone(serverId).then(r => r.data.timezone as string),
  })

  const [selectedService, setSelectedService] = useState('nginx')
  const [newTz, setNewTz] = useState('')
  const [rebootConfirm, setRebootConfirm] = useState(false)
  const [serviceOk, setServiceOk] = useState(false)
  const [tzOk, setTzOk] = useState(false)

  const restartMut = useMutation({
    mutationFn: () => servers.restartService(serverId, selectedService),
    onSuccess: () => { setServiceOk(true); setTimeout(() => setServiceOk(false), 3000) },
  })

  const rebootMut = useMutation({
    mutationFn: () => servers.reboot(serverId),
    onSuccess: () => setRebootConfirm(false),
  })

  const tzMut = useMutation({
    mutationFn: () => servers.setTimezone(serverId, newTz || tz || 'UTC'),
    onSuccess: () => { setTzOk(true); refetchTz(); setTimeout(() => setTzOk(false), 3000) },
  })

  return (
    <div className="p-6 space-y-5 max-w-3xl">
      {/* Snapshot stats */}
      {latest && (
        <div className="grid grid-cols-4 gap-3">
          {[
            { label: 'CPU',       value: latest.cpu_percent?.Float64 != null ? latest.cpu_percent.Float64.toFixed(1) + '%' : '—' },
            { label: 'RAM Used',  value: latest.ram_used_mb?.Int64 ? `${latest.ram_used_mb.Int64} MB` : '—' },
            { label: 'Disk Used', value: latest.disk_used_gb?.Float64 != null ? `${latest.disk_used_gb.Float64.toFixed(1)} GB` : '—' },
            { label: 'Load 1m',   value: latest.load_1?.Float64 != null ? latest.load_1.Float64.toFixed(2) : '—' },
          ].map(s => (
            <div key={s.label} className="bg-gray-900 border border-gray-800 rounded-lg px-4 py-3">
              <p className="text-xs text-gray-500">{s.label}</p>
              <p className="text-lg font-semibold text-white mt-0.5">{s.value}</p>
            </div>
          ))}
        </div>
      )}

      {/* Server info */}
      <div className="bg-gray-900 border border-gray-800 rounded-lg p-5">
        <h2 className="text-sm font-semibold text-white mb-3">Server Info</h2>
        <table className="text-sm w-full">
          <tbody>
            {[
              ['Hostname',   server?.hostname],
              ['IP Address', server?.ip_address],
              ['Status',     server?.status],
              ['MySQL',      server?.mysql_available ? server.mysql_version : '—'],
              ['PostgreSQL', server?.postgresql_available ? server.postgresql_version : '—'],
            ].map(([k, v]) => (
              <tr key={k} className="border-b border-gray-800/40 last:border-0">
                <td className="py-2 pr-4 text-gray-500 w-32">{k}</td>
                <td className="py-2 text-gray-200 font-mono text-xs">{v ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Restart service */}
      <div className="bg-gray-900 border border-gray-800 rounded-lg p-5">
        <h2 className="text-sm font-medium text-white mb-1 flex items-center gap-2">
          <RotateCcw size={14} className="text-indigo-400" /> Restart Service
        </h2>
        <p className="text-xs text-gray-500 mb-4">Immediately restart a system service via the agent.</p>
        <div className="flex gap-3 items-center flex-wrap">
          <select
            value={selectedService}
            onChange={e => setSelectedService(e.target.value)}
            className="bg-gray-800 border border-gray-700 text-sm text-white rounded px-3 py-2 focus:outline-none focus:border-indigo-500"
          >
            {SERVICES.map(s => <option key={s}>{s}</option>)}
          </select>
          <button
            onClick={() => restartMut.mutate()}
            disabled={restartMut.isPending}
            className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm px-4 py-2 rounded transition-colors"
          >
            <RotateCcw size={13} className={restartMut.isPending ? 'animate-spin' : ''} />
            {restartMut.isPending ? 'Queuing…' : 'Restart'}
          </button>
          {serviceOk && <span className="flex items-center gap-1 text-green-400 text-sm"><CheckCircle size={13} /> Queued</span>}
          {restartMut.isError && <span className="text-red-400 text-xs">{(restartMut.error as any)?.response?.data?.error}</span>}
        </div>
      </div>

      {/* Timezone */}
      <div className="bg-gray-900 border border-gray-800 rounded-lg p-5">
        <h2 className="text-sm font-medium text-white mb-1 flex items-center gap-2">
          <Clock size={14} className="text-indigo-400" /> Timezone
        </h2>
        <p className="text-xs text-gray-500 mb-3">Current: <span className="text-gray-300 font-mono">{tz ?? '…'}</span></p>
        <div className="flex gap-3 items-center flex-wrap">
          <select
            value={newTz || tz || ''}
            onChange={e => setNewTz(e.target.value)}
            className="bg-gray-800 border border-gray-700 text-sm text-white rounded px-3 py-2 focus:outline-none focus:border-indigo-500"
          >
            {TZ_PRESETS.map(t => <option key={t}>{t}</option>)}
          </select>
          <input
            type="text"
            value={newTz}
            onChange={e => setNewTz(e.target.value)}
            placeholder="Or type IANA timezone…"
            className="flex-1 min-w-[180px] bg-gray-800 border border-gray-700 text-sm text-white rounded px-3 py-2 focus:outline-none focus:border-indigo-500"
          />
          <button
            onClick={() => tzMut.mutate()}
            disabled={tzMut.isPending || (!newTz && !tz)}
            className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm px-4 py-2 rounded transition-colors"
          >
            {tzMut.isPending ? 'Applying…' : 'Set Timezone'}
          </button>
          {tzOk && <span className="flex items-center gap-1 text-green-400 text-sm"><CheckCircle size={13} /> Applied</span>}
        </div>
      </div>

      {/* Reboot */}
      <div className="bg-gray-900 border border-red-900/40 rounded-lg p-5">
        <h2 className="text-sm font-medium text-white mb-1 flex items-center gap-2">
          <Power size={14} className="text-red-400" /> Reboot Server
        </h2>
        <p className="text-xs text-gray-500 mb-4">
          The server will reboot immediately. All sites will be briefly unavailable.
        </p>
        <button
          onClick={() => setRebootConfirm(true)}
          className="flex items-center gap-2 bg-red-700 hover:bg-red-600 text-white text-sm px-4 py-2 rounded transition-colors"
        >
          <Power size={13} /> Reboot Now
        </button>
      </div>

      {rebootConfirm && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
          <div className="bg-gray-900 border border-gray-800 rounded-lg p-6 w-96">
            <div className="flex items-center gap-2 mb-3">
              <AlertTriangle size={16} className="text-yellow-400" />
              <h3 className="text-white font-medium">Confirm Reboot</h3>
            </div>
            <p className="text-gray-400 text-sm mb-5">The server will reboot immediately. All active connections will be dropped.</p>
            <div className="flex gap-3 justify-end">
              <button onClick={() => setRebootConfirm(false)} className="text-gray-400 text-sm px-3 py-1.5">Cancel</button>
              <button
                onClick={() => rebootMut.mutate()}
                disabled={rebootMut.isPending}
                className="bg-red-700 hover:bg-red-600 disabled:opacity-50 text-white text-sm px-4 py-1.5 rounded"
              >
                {rebootMut.isPending ? 'Rebooting…' : 'Reboot'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
