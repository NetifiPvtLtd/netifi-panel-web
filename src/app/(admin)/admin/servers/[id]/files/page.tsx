'use client'
import { useState } from 'react'
import { useParams } from 'next/navigation'
import { useMutation } from '@tanstack/react-query'
import { adminFiles } from '@/lib/api'
import { FolderOpen, FileText, ChevronRight, Save, X, RefreshCw } from 'lucide-react'

type FileEntry = { name: string; type: 'file' | 'dir'; size?: number; modified?: string }

export default function FilesPage() {
  const { id: serverId } = useParams<{ id: string }>()
  const [path, setPath] = useState('/')
  const [entries, setEntries] = useState<FileEntry[]>([])
  const [loading, setLoading] = useState(false)
  const [editingFile, setEditingFile] = useState<string | null>(null)
  const [fileContent, setFileContent] = useState('')
  const [saveOk, setSaveOk] = useState(false)
  const [err, setErr] = useState('')

  async function browse(p: string) {
    setLoading(true); setErr('')
    try {
      const r = await adminFiles.list(serverId, p)
      setEntries(r.data ?? [])
      setPath(p)
      setEditingFile(null)
    } catch (e: any) {
      setErr(e?.response?.data?.error ?? 'Failed to list directory')
    } finally { setLoading(false) }
  }

  async function openFile(name: string) {
    const filePath = path.replace(/\/$/, '') + '/' + name
    setErr('')
    try {
      const r = await adminFiles.read(serverId, filePath)
      setFileContent(r.data?.content ?? '')
      setEditingFile(filePath)
    } catch (e: any) {
      setErr(e?.response?.data?.error ?? 'Cannot read file')
    }
  }

  const saveMut = useMutation({
    mutationFn: () => adminFiles.write(serverId, editingFile!, fileContent),
    onSuccess: () => { setSaveOk(true); setTimeout(() => setSaveOk(false), 2000) },
    onError: (e: any) => setErr(e?.response?.data?.error ?? 'Save failed'),
  })

  const pathParts = path.split('/').filter(Boolean)

  return (
    <div className="flex flex-col h-full p-4">
      <h2 className="text-sm font-semibold text-white mb-3">File Manager</h2>

      {/* Breadcrumb */}
      <div className="flex items-center gap-1 text-xs text-gray-500 mb-3 flex-wrap">
        <button onClick={() => browse('/')} className="hover:text-indigo-400">/</button>
        {pathParts.map((part, i) => {
          const to = '/' + pathParts.slice(0, i + 1).join('/')
          return (
            <span key={i} className="flex items-center gap-1">
              <ChevronRight size={12} />
              <button onClick={() => browse(to)} className="hover:text-indigo-400">{part}</button>
            </span>
          )
        })}
        <div className="ml-auto flex items-center gap-2">
          <input
            value={path}
            onChange={e => setPath(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && browse(path)}
            className="bg-gray-800 border border-gray-700 text-xs text-white font-mono rounded px-2 py-1 w-60 focus:outline-none focus:border-indigo-500"
          />
          <button onClick={() => browse(path)} className="text-gray-500 hover:text-white"><RefreshCw size={13} /></button>
        </div>
      </div>

      {err && <p className="text-xs text-red-400 mb-2">{err}</p>}

      {/* File editor */}
      {editingFile ? (
        <div className="flex flex-col flex-1 min-h-0">
          <div className="flex items-center gap-3 mb-2">
            <span className="font-mono text-xs text-gray-400 truncate flex-1">{editingFile}</span>
            <button
              onClick={() => saveMut.mutate()}
              disabled={saveMut.isPending}
              className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs px-3 py-1.5 rounded"
            >
              <Save size={12} /> {saveMut.isPending ? 'Saving…' : 'Save'}
            </button>
            {saveOk && <span className="text-xs text-green-400">Saved</span>}
            <button onClick={() => setEditingFile(null)} className="text-gray-500 hover:text-white"><X size={14} /></button>
          </div>
          <textarea
            value={fileContent}
            onChange={e => setFileContent(e.target.value)}
            className="flex-1 min-h-[400px] bg-gray-950 border border-gray-800 rounded font-mono text-xs text-green-300 leading-relaxed p-4 focus:outline-none focus:border-indigo-600 resize-none"
            spellCheck={false}
          />
        </div>
      ) : (
        /* Directory listing */
        <div className="bg-gray-900 border border-gray-800 rounded-lg overflow-hidden flex-1">
          {loading && <p className="px-4 py-4 text-xs text-gray-600">Loading…</p>}
          {!loading && entries.length === 0 && path === '/' && (
            <div className="px-4 py-8 text-center text-xs text-gray-600">
              Enter a path above and press Enter to browse.
            </div>
          )}
          <table className="w-full text-sm">
            <tbody>
              {path !== '/' && (
                <tr className="border-b border-gray-800/50 hover:bg-gray-800/20 cursor-pointer" onClick={() => browse(path.split('/').slice(0, -1).join('/') || '/')}>
                  <td className="px-4 py-2.5 text-gray-500 text-xs" colSpan={3}>.. (parent)</td>
                </tr>
              )}
              {entries.map(e => (
                <tr
                  key={e.name}
                  className="border-b border-gray-800/50 last:border-0 hover:bg-gray-800/20 cursor-pointer"
                  onClick={() => e.type === 'dir' ? browse((path.replace(/\/$/, '') + '/' + e.name)) : openFile(e.name)}
                >
                  <td className="px-4 py-2.5 text-xs flex items-center gap-2">
                    {e.type === 'dir'
                      ? <FolderOpen size={13} className="text-yellow-400 shrink-0" />
                      : <FileText size={13} className="text-gray-500 shrink-0" />
                    }
                    <span className={e.type === 'dir' ? 'text-gray-200 font-medium' : 'text-gray-300'}>{e.name}</span>
                  </td>
                  <td className="px-4 py-2.5 text-xs text-gray-600 font-mono">
                    {e.size != null ? `${(e.size / 1024).toFixed(1)} KB` : ''}
                  </td>
                  <td className="px-4 py-2.5 text-xs text-gray-600">{e.modified ?? ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
