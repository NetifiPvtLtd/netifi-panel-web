'use client'
import { useState } from 'react'
import { useParams } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { servers } from '@/lib/api'
import {
  ResponsiveContainer, AreaChart, Area,
  XAxis, YAxis, Tooltip, CartesianGrid,
} from 'recharts'

const RANGES = [
  { label: '1h',  hours: 1,   points: 30 },
  { label: '6h',  hours: 6,   points: 36 },
  { label: '24h', hours: 24,  points: 48 },
  { label: '7d',  hours: 168, points: 56 },
]

function fmt(ts: string) {
  const d = new Date(ts)
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

function MetricChart({
  data, dataKey, label, color, unit, domain,
}: {
  data: any[]; dataKey: string; label: string; color: string; unit: string; domain?: [number, number]
}) {
  return (
    <div className="bg-gray-900 border border-gray-800 rounded-lg p-4">
      <p className="text-xs text-gray-400 font-medium mb-3">{label}</p>
      <ResponsiveContainer width="100%" height={140}>
        <AreaChart data={data} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
          <defs>
            <linearGradient id={`grad-${dataKey}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={color} stopOpacity={0.25} />
              <stop offset="95%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
          <XAxis dataKey="recorded_at" tickFormatter={fmt} tick={{ fontSize: 10, fill: '#6b7280' }} />
          <YAxis domain={domain ?? ['auto', 'auto']} tick={{ fontSize: 10, fill: '#6b7280' }}
            tickFormatter={v => `${v}${unit}`} />
          <Tooltip
            contentStyle={{ background: '#111827', border: '1px solid #374151', fontSize: 11 }}
            labelFormatter={v => new Date(v).toLocaleString()}
            formatter={(v: number) => [`${v.toFixed(1)}${unit}`, label]}
          />
          <Area type="monotone" dataKey={dataKey} stroke={color} fill={`url(#grad-${dataKey})`}
            strokeWidth={1.5} dot={false} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}

export default function ServerMetricsPage() {
  const { id: serverId } = useParams<{ id: string }>()
  const [range, setRange] = useState(RANGES[2])

  const { data: server } = useQuery({
    queryKey: ['server', serverId],
    queryFn: () => servers.get(serverId).then(r => r.data),
  })

  const { data: latest } = useQuery({
    queryKey: ['metrics-latest', serverId],
    queryFn: () => servers.metricsLatest(serverId).then(r => r.data),
    refetchInterval: 60_000,
  })

  const { data: history = [], isLoading } = useQuery({
    queryKey: ['metrics-history', serverId, range.hours, range.points],
    queryFn: () => servers.metricsHistory(serverId, range.hours, range.points).then(r => r.data ?? []),
    refetchInterval: 60_000,
  })

  // Derived chart data
  const cpuData = history.map((m: any) => ({ ...m, cpu: m.cpu_percent?.Float64 ?? null }))
  const ramData = history.map((m: any) => ({
    ...m,
    ram_pct: m.ram_total_mb?.Int64 > 0
      ? Math.round(m.ram_used_mb?.Int64 / m.ram_total_mb?.Int64 * 100)
      : null,
  }))
  const diskData = history.map((m: any) => ({
    ...m,
    disk_pct: m.disk_total_gb?.Float64 > 0
      ? Math.round(m.disk_used_gb?.Float64 / m.disk_total_gb?.Float64 * 100)
      : null,
  }))

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold text-white">Server Metrics</h1>
          {server && <p className="text-sm text-gray-500 mt-0.5">{server.hostname}</p>}
        </div>
        <div className="flex gap-1">
          {RANGES.map(r => (
            <button
              key={r.label}
              onClick={() => setRange(r)}
              className={`px-3 py-1.5 text-xs rounded transition-colors ${
                range.label === r.label
                  ? 'bg-brand-600 text-white'
                  : 'bg-gray-800 text-gray-400 hover:text-white'
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {/* Current snapshot */}
      {latest && (
        <div className="grid grid-cols-4 gap-4 mb-6">
          {[
            { label: 'CPU',       value: latest.cpu_percent?.Float64?.toFixed(1) + '%' ?? '—' },
            { label: 'RAM Used',  value: latest.ram_used_mb?.Int64 ? `${latest.ram_used_mb.Int64} MB` : '—' },
            { label: 'Disk Used', value: latest.disk_used_gb?.Float64 ? `${latest.disk_used_gb.Float64.toFixed(1)} GB` : '—' },
            { label: 'Load (1m)', value: latest.load_1?.Float64?.toFixed(2) ?? '—' },
          ].map(s => (
            <div key={s.label} className="bg-gray-900 border border-gray-800 rounded-lg px-4 py-3">
              <p className="text-xs text-gray-500">{s.label}</p>
              <p className="text-lg font-semibold text-white mt-0.5">{s.value}</p>
            </div>
          ))}
        </div>
      )}

      {isLoading ? (
        <div className="text-center text-gray-600 py-16 text-sm">Loading metrics…</div>
      ) : history.length === 0 ? (
        <div className="text-center text-gray-600 py-16 text-sm">
          No metrics data yet. The agent sends metrics every 60 seconds.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          <MetricChart data={cpuData}  dataKey="cpu"      label="CPU %" color="#6366f1" unit="%" domain={[0, 100]} />
          <MetricChart data={ramData}  dataKey="ram_pct"  label="RAM %" color="#10b981" unit="%" domain={[0, 100]} />
          <MetricChart data={diskData} dataKey="disk_pct" label="Disk %" color="#f59e0b" unit="%" domain={[0, 100]} />
        </div>
      )}
    </div>
  )
}
