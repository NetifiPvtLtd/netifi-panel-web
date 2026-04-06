'use client'
import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { panelVhost } from '@/lib/api'
import { FileCode2, Save, RotateCcw, AlertTriangle, CheckCircle } from 'lucide-react'

export default function VhostPage() {
  const qc = useQueryClient()
  const { data, isLoading } = useQuery({
    queryKey: ['panel-vhost'],
    queryFn: () => panelVhost.get().then(r => r.data.content),
  })

  const [content, setContent] = useState('')
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    if (data !== undefined) setContent(data)
  }, [data])

  const saveMut = useMutation({
    mutationFn: () => panelVhost.put(content),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['panel-vhost'] })
      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
    },
  })

  const isDirty = content !== (data ?? '')

  return (
    <div className="p-6 flex flex-col h-full">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <FileCode2 size={18} className="text-indigo-400" />
          <h1 className="text-xl font-semibold text-white">Vhost Config</h1>
        </div>
        <div className="flex items-center gap-2">
          {saved && (
            <span className="flex items-center gap-1.5 text-green-400 text-sm">
              <CheckCircle size={14} /> Saved &amp; reloaded
            </span>
          )}
          <button
            onClick={() => setContent(data ?? '')}
            disabled={!isDirty || isLoading}
            title="Discard changes"
            className="flex items-center gap-1.5 text-gray-400 hover:text-gray-200 disabled:opacity-40 text-sm px-3 py-1.5 border border-gray-700 rounded transition-colors"
          >
            <RotateCcw size={13} /> Reset
          </button>
          <button
            onClick={() => saveMut.mutate()}
            disabled={!isDirty || saveMut.isPending}
            className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm px-4 py-1.5 rounded transition-colors"
          >
            <Save size={13} /> {saveMut.isPending ? 'Saving…' : 'Save & Reload Nginx'}
          </button>
        </div>
      </div>

      <div className="bg-gray-900 border border-gray-800 rounded-lg p-3 mb-3">
        <div className="flex items-start gap-2 text-yellow-400 text-xs">
          <AlertTriangle size={13} className="mt-0.5 flex-shrink-0" />
          <span>
            The config is tested with <code className="bg-gray-800 px-1 rounded">nginx -t</code> before applying.
            If the test fails the original config is automatically restored and the error is shown below.
          </span>
        </div>
      </div>

      {saveMut.isError && (
        <div className="bg-red-950 border border-red-800 rounded-lg p-3 mb-3 text-red-300 text-xs font-mono whitespace-pre-wrap">
          {(saveMut.error as any)?.response?.data?.error ?? 'Failed to save config'}
        </div>
      )}

      {isLoading ? (
        <div className="flex-1 flex items-center justify-center text-gray-500 text-sm">Loading…</div>
      ) : (
        <textarea
          value={content}
          onChange={e => setContent(e.target.value)}
          spellCheck={false}
          className="flex-1 w-full min-h-[60vh] bg-gray-900 border border-gray-700 rounded-lg p-4 text-sm text-gray-100 font-mono resize-none focus:outline-none focus:border-indigo-500"
          placeholder="# nginx vhost config will appear here"
        />
      )}
    </div>
  )
}
