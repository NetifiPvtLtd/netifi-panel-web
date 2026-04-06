'use client'
import { useState, useEffect, useRef } from 'react'
import { useQuery } from '@tanstack/react-query'
import { panelLogs } from '@/lib/api'
import { ScrollText, RefreshCw } from 'lucide-react'

const LOG_FILES = [
  { value: 'access',        label: 'Nginx Access' },
  { value: 'error',         label: 'Nginx Error' },
  { value: 'php_error',     label: 'PHP Error' },
  { value: 'apache_access', label: 'Apache Access' },
  { value: 'apache_error',  label: 'Apache Error' },
]

const LINE_OPTIONS = [50, 100, 200, 500, 1000]

export default function LogsPage() {
  const [file, setFile] = useState('access')
  const [lines, setLines] = useState(200)
  const [autoRefresh, setAutoRefresh] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)

  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: ['panel-logs', file, lines],
    queryFn: () => panelLogs.get(file, lines).then(r => r.data.content),
    refetchInterval: autoRefresh ? 5000 : false,
  })

  // Auto-scroll to bottom when new data arrives
  useEffect(() => {
    if (data) bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [data])

  return (
    <div className="p-6 flex flex-col h-full">
      <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
        <div className="flex items-center gap-2">
          <ScrollText size={18} className="text-indigo-400" />
          <h1 className="text-xl font-semibold text-white">Log Viewer</h1>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Log file selector */}
          <select
            value={file}
            onChange={e => setFile(e.target.value)}
            className="bg-gray-800 border border-gray-700 text-gray-200 text-sm rounded px-3 py-1.5 focus:outline-none focus:border-indigo-500"
          >
            {LOG_FILES.map(f => (
              <option key={f.value} value={f.value}>{f.label}</option>
            ))}
          </select>

          {/* Lines selector */}
          <select
            value={lines}
            onChange={e => setLines(Number(e.target.value))}
            className="bg-gray-800 border border-gray-700 text-gray-200 text-sm rounded px-3 py-1.5 focus:outline-none focus:border-indigo-500"
          >
            {LINE_OPTIONS.map(n => (
              <option key={n} value={n}>Last {n} lines</option>
            ))}
          </select>

          {/* Auto-refresh toggle */}
          <label className="flex items-center gap-1.5 text-sm text-gray-400 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={e => setAutoRefresh(e.target.checked)}
              className="accent-indigo-500"
            />
            Auto-refresh (5s)
          </label>

          {/* Manual refresh */}
          <button
            onClick={() => refetch()}
            disabled={isFetching}
            className="flex items-center gap-1.5 text-gray-400 hover:text-gray-200 disabled:opacity-40 border border-gray-700 rounded px-3 py-1.5 text-sm transition-colors"
          >
            <RefreshCw size={13} className={isFetching ? 'animate-spin' : ''} />
            Refresh
          </button>
        </div>
      </div>

      <div className="flex-1 bg-gray-950 border border-gray-800 rounded-lg overflow-auto">
        {isLoading ? (
          <div className="flex items-center justify-center h-full text-gray-500 text-sm">Loading…</div>
        ) : !data ? (
          <div className="flex items-center justify-center h-full text-gray-600 text-sm">No log data available.</div>
        ) : (
          <pre className="text-xs text-gray-300 font-mono p-4 whitespace-pre-wrap break-all leading-5">
            {data || <span className="text-gray-600">Log file is empty.</span>}
            <div ref={bottomRef} />
          </pre>
        )}
      </div>
    </div>
  )
}
