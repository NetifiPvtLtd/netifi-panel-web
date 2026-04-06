'use client'
import { useState, useRef } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { panelApi, panelDatabases } from '@/lib/api'
import { Play, AlertTriangle, ChevronLeft, Clock, Rows } from 'lucide-react'

interface QueryResult {
  columns: { name: string; type: string }[]
  rows: unknown[][]
  rows_affected: number
  is_select: boolean
  truncated: boolean
  exec_time_ms: number
}

const STARTER_QUERIES: Record<string, string[]> = {
  mysql: [
    'SHOW TABLES;',
    'SELECT * FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() LIMIT 20;',
  ],
  postgresql: [
    "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public';",
    'SELECT version();',
  ],
}

export default function DBQueryPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()

  const { data: dbs } = useQuery({
    queryKey: ['panel-databases'],
    queryFn: () => panelDatabases.list().then(r => r.data),
  })
  const db = dbs?.find((d: any) => d.id === id)

  const [sql, setSql] = useState('')
  const [result, setResult] = useState<QueryResult | null>(null)
  const [error, setError] = useState('')
  const [running, setRunning] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  async function runQuery() {
    if (!sql.trim()) return
    setRunning(true)
    setError('')
    setResult(null)
    try {
      const { data } = await panelApi.post(`/databases/${id}/query`, { sql })
      setResult(data)
    } catch (err: any) {
      setError(err.response?.data?.error ?? 'Query failed')
    } finally {
      setRunning(false)
    }
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    // Ctrl+Enter / Cmd+Enter to run
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault()
      runQuery()
    }
  }

  return (
    <div className="p-6 flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center gap-3 mb-5">
        <button onClick={() => router.back()} className="text-gray-500 hover:text-gray-300">
          <ChevronLeft size={18} />
        </button>
        <div>
          <h1 className="text-lg font-semibold text-white">
            Query Runner
            {db && (
              <span className="ml-2 text-sm font-normal text-gray-400">
                — {db.db_name}
                <span className={`ml-2 text-xs px-1.5 py-0.5 rounded ${
                  db.db_type === 'mysql'
                    ? 'bg-orange-950 text-orange-300'
                    : 'bg-blue-950 text-blue-300'
                }`}>
                  {db.db_type === 'mysql' ? 'MySQL' : 'PostgreSQL'}
                </span>
              </span>
            )}
          </h1>
          <p className="text-xs text-gray-600 mt-0.5">
            SELECT, INSERT, UPDATE, DELETE allowed · DROP DATABASE, GRANT, REVOKE, system tables forbidden
          </p>
        </div>
      </div>

      {/* Starter queries */}
      {db && (
        <div className="flex gap-2 mb-3 flex-wrap">
          {(STARTER_QUERIES[db.db_type] ?? []).map(q => (
            <button
              key={q}
              onClick={() => setSql(q)}
              className="text-xs bg-gray-800 hover:bg-gray-700 text-gray-400 px-2 py-1 rounded font-mono"
            >
              {q.length > 40 ? q.slice(0, 40) + '…' : q}
            </button>
          ))}
        </div>
      )}

      {/* SQL editor */}
      <div className="relative mb-3">
        <textarea
          ref={textareaRef}
          value={sql}
          onChange={e => setSql(e.target.value)}
          onKeyDown={handleKeyDown}
          rows={6}
          spellCheck={false}
          placeholder="SELECT * FROM your_table LIMIT 100;"
          className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-3 text-sm text-green-300 font-mono placeholder-gray-700 focus:outline-none focus:border-brand-500 resize-y"
        />
        <button
          onClick={runQuery}
          disabled={running || !sql.trim()}
          className="absolute bottom-3 right-3 flex items-center gap-1.5 bg-brand-600 hover:bg-brand-700 disabled:opacity-40 text-white text-xs px-3 py-1.5 rounded transition-colors"
        >
          <Play size={11} />
          {running ? 'Running…' : 'Run'}
          <span className="text-brand-300 ml-1">⌘↵</span>
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-start gap-2 bg-red-950 border border-red-800 text-red-300 text-sm px-4 py-3 rounded-lg mb-3">
          <AlertTriangle size={15} className="mt-0.5 flex-shrink-0" />
          <span className="font-mono">{error}</span>
        </div>
      )}

      {/* Result */}
      {result && (
        <div className="flex-1 flex flex-col min-h-0">
          {/* Stats bar */}
          <div className="flex items-center gap-4 text-xs text-gray-500 mb-2">
            <span className="flex items-center gap-1">
              <Clock size={11} /> {result.exec_time_ms}ms
            </span>
            {result.is_select ? (
              <span className="flex items-center gap-1">
                <Rows size={11} /> {result.rows?.length ?? 0} rows
                {result.truncated && (
                  <span className="text-yellow-500 ml-1">(limited to 1000)</span>
                )}
              </span>
            ) : (
              <span className="text-green-400">
                ✓ {result.rows_affected} row{result.rows_affected !== 1 ? 's' : ''} affected
              </span>
            )}
          </div>

          {/* Results table */}
          {result.is_select && result.columns?.length > 0 && (
            <div className="flex-1 overflow-auto border border-gray-800 rounded-lg">
              <table className="w-full text-xs font-mono">
                <thead className="sticky top-0 bg-gray-900 border-b border-gray-800">
                  <tr>
                    {result.columns.map((col, i) => (
                      <th key={i} className="text-left px-3 py-2 text-gray-400 whitespace-nowrap">
                        {col.name}
                        <span className="ml-1 text-gray-600 text-[10px]">{col.type}</span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {result.rows?.map((row, ri) => (
                    <tr key={ri} className="border-b border-gray-800/50 hover:bg-gray-800/30">
                      {row.map((cell, ci) => (
                        <td key={ci} className="px-3 py-1.5 text-gray-300 whitespace-nowrap max-w-xs truncate">
                          {cell === null
                            ? <span className="text-gray-600 italic">NULL</span>
                            : String(cell)}
                        </td>
                      ))}
                    </tr>
                  ))}
                  {result.rows?.length === 0 && (
                    <tr>
                      <td colSpan={result.columns.length} className="px-3 py-6 text-center text-gray-600">
                        No rows returned
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
