'use client'
import { useState, useRef, useCallback } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { panelFiles } from '@/lib/api'
import {
  Folder, FileText, Trash2, FolderPlus, RefreshCw, Upload,
  ChevronRight, Home, X, Save, Lock, Archive, PackageOpen,
  MoreHorizontal, Edit3,
} from 'lucide-react'

interface FileEntry {
  name: string
  size: number
  is_dir: boolean
  mode: string
  mod_time: string
}

interface ListResponse {
  path: string
  entries: FileEntry[]
}

const CHMOD_PRESETS = [
  { label: '644 (rw-r--r--)', value: '0644' },
  { label: '755 (rwxr-xr-x)', value: '0755' },
  { label: '600 (rw-------)', value: '0600' },
  { label: '777 (rwxrwxrwx)', value: '0777' },
]

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1048576).toFixed(1)} MB`
}

function isArchive(name: string) {
  return name.endsWith('.zip') || name.endsWith('.tar.gz') || name.endsWith('.tgz')
}

export default function FilesPage() {
  const qc = useQueryClient()
  const [listing, setListing] = useState<ListResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  // Editor state
  const [editorPath, setEditorPath] = useState<string | null>(null)
  const [editorContent, setEditorContent] = useState('')
  const [editorOriginal, setEditorOriginal] = useState('')
  const [editorLoading, setEditorLoading] = useState(false)

  // Modal state
  const [mkdirModal, setMkdirModal] = useState(false)
  const [mkdirName, setMkdirName] = useState('')
  const [renameModal, setRenameModal] = useState<string | null>(null)
  const [renameTo, setRenameTo] = useState('')
  const [chmodModal, setChmodModal] = useState<string | null>(null)
  const [chmodMode, setChmodMode] = useState('0644')
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null)
  const [compressModal, setCompressModal] = useState<string | null>(null)
  const [compressDest, setCompressDest] = useState('')
  const [contextEntry, setContextEntry] = useState<string | null>(null)

  const uploadRef = useRef<HTMLInputElement>(null)

  const loadDir = useCallback(async (path?: string) => {
    setLoading(true)
    setError('')
    try {
      const res = await panelFiles.list(path ?? '')
      setListing(res.data as ListResponse)
    } catch (e: any) {
      setError(e?.response?.data?.error ?? 'Failed to load directory')
    } finally {
      setLoading(false)
    }
  }, [])

  // Load root on first render
  const [initialLoaded, setInitialLoaded] = useState(false)
  if (!initialLoaded) {
    setInitialLoaded(true)
    loadDir()
  }

  const currentPath = listing?.path ?? ''

  const navigate = (entry: FileEntry) => {
    if (entry.is_dir) {
      loadDir(currentPath + '/' + entry.name)
    } else {
      openEditor(currentPath + '/' + entry.name)
    }
  }

  const navigateUp = () => {
    const parent = currentPath.split('/').slice(0, -1).join('/')
    if (parent) loadDir(parent)
  }

  const pathSegments = currentPath.split('/').filter(Boolean)

  const openEditor = async (path: string) => {
    setEditorLoading(true)
    setEditorPath(path)
    try {
      const res = await panelFiles.read(path)
      setEditorContent(res.data.content)
      setEditorOriginal(res.data.content)
    } catch (e: any) {
      setError(e?.response?.data?.error ?? 'Cannot read file')
      setEditorPath(null)
    } finally {
      setEditorLoading(false)
    }
  }

  const saveMut = useMutation({
    mutationFn: () => panelFiles.write(editorPath!, editorContent),
    onSuccess: () => setEditorOriginal(editorContent),
  })

  const deleteMut = useMutation({
    mutationFn: (path: string) => panelFiles.delete(path),
    onSuccess: () => { setDeleteConfirm(null); loadDir(currentPath) },
  })

  const mkdirMut = useMutation({
    mutationFn: () => panelFiles.mkdir(currentPath + '/' + mkdirName),
    onSuccess: () => { setMkdirModal(false); setMkdirName(''); loadDir(currentPath) },
  })

  const renameMut = useMutation({
    mutationFn: () => panelFiles.rename(renameModal!, currentPath + '/' + renameTo),
    onSuccess: () => { setRenameModal(null); setRenameTo(''); loadDir(currentPath) },
  })

  const chmodMut = useMutation({
    mutationFn: () => panelFiles.chmod(chmodModal!, chmodMode),
    onSuccess: () => { setChmodModal(null); loadDir(currentPath) },
  })

  const extractMut = useMutation({
    mutationFn: (path: string) => panelFiles.extract(path, currentPath),
    onSuccess: () => loadDir(currentPath),
  })

  const compressMut = useMutation({
    mutationFn: () => panelFiles.compress(compressModal!, currentPath + '/' + compressDest),
    onSuccess: () => { setCompressModal(null); setCompressDest(''); loadDir(currentPath) },
  })

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const fd = new FormData()
    fd.append('file', file)
    fd.append('path', currentPath)
    try {
      await panelFiles.upload(fd)
      loadDir(currentPath)
    } catch (e: any) {
      setError(e?.response?.data?.error ?? 'Upload failed')
    }
    e.target.value = ''
  }

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault()
    const file = e.dataTransfer.files[0]
    if (!file) return
    const fd = new FormData()
    fd.append('file', file)
    fd.append('path', currentPath)
    try {
      await panelFiles.upload(fd)
      loadDir(currentPath)
    } catch (err: any) {
      setError(err?.response?.data?.error ?? 'Upload failed')
    }
  }

  if (editorPath !== null) {
    const fileName = editorPath.split('/').pop() ?? editorPath
    const isDirty = editorContent !== editorOriginal
    return (
      <div className="p-6 flex flex-col h-full">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2 min-w-0">
            <button onClick={() => setEditorPath(null)} className="text-gray-400 hover:text-gray-200 transition-colors">
              <X size={16} />
            </button>
            <span className="text-sm text-gray-300 truncate font-mono">{editorPath}</span>
          </div>
          <div className="flex gap-2 items-center">
            {saveMut.isError && (
              <span className="text-red-400 text-xs">{(saveMut.error as any)?.response?.data?.error ?? 'Save failed'}</span>
            )}
            {saveMut.isSuccess && !isDirty && (
              <span className="text-green-400 text-xs">Saved</span>
            )}
            <button onClick={() => setEditorContent(editorOriginal)} disabled={!isDirty}
              className="flex items-center gap-1.5 text-gray-400 hover:text-gray-200 disabled:opacity-40 border border-gray-700 rounded px-3 py-1.5 text-sm">
              <RefreshCw size={12} /> Reset
            </button>
            <button onClick={() => saveMut.mutate()} disabled={!isDirty || saveMut.isPending}
              className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm px-4 py-1.5 rounded">
              <Save size={12} /> {saveMut.isPending ? 'Saving…' : 'Save'}
            </button>
          </div>
        </div>
        {editorLoading ? (
          <div className="flex-1 flex items-center justify-center text-gray-500 text-sm">Loading…</div>
        ) : (
          <textarea
            value={editorContent}
            onChange={e => setEditorContent(e.target.value)}
            spellCheck={false}
            className="flex-1 w-full min-h-[60vh] bg-gray-900 border border-gray-700 rounded-lg p-4 text-sm text-gray-100 font-mono resize-none focus:outline-none focus:border-indigo-500"
          />
        )}
      </div>
    )
  }

  return (
    <div
      className="p-6 flex flex-col h-full"
      onDragOver={e => e.preventDefault()}
      onDrop={handleDrop}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
        <h1 className="text-xl font-semibold text-white flex items-center gap-2">
          <FileText size={18} className="text-indigo-400" /> File Manager
        </h1>
        <div className="flex gap-2">
          <button onClick={() => setMkdirModal(true)}
            className="flex items-center gap-1.5 text-gray-400 hover:text-gray-200 border border-gray-700 rounded px-3 py-1.5 text-sm">
            <FolderPlus size={13} /> New Folder
          </button>
          <button onClick={() => uploadRef.current?.click()}
            className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm px-3 py-1.5 rounded">
            <Upload size={13} /> Upload
          </button>
          <input ref={uploadRef} type="file" className="hidden" onChange={handleUpload} />
          <button onClick={() => loadDir(currentPath)} disabled={loading}
            className="text-gray-400 hover:text-gray-200 disabled:opacity-40 border border-gray-700 rounded px-2 py-1.5">
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* Breadcrumb */}
      <div className="flex items-center gap-1 text-xs text-gray-500 mb-3 flex-wrap">
        <button onClick={() => loadDir()} className="hover:text-gray-300 transition-colors"><Home size={12} /></button>
        {pathSegments.map((seg, i) => (
          <span key={i} className="flex items-center gap-1">
            <ChevronRight size={11} />
            <button
              onClick={() => loadDir('/' + pathSegments.slice(0, i + 1).join('/'))}
              className="hover:text-gray-300 transition-colors truncate max-w-[120px]"
            >{seg}</button>
          </span>
        ))}
      </div>

      {error && (
        <div className="bg-red-950 border border-red-800 rounded px-3 py-2 text-red-300 text-xs mb-3">{error}</div>
      )}

      {/* Drop zone hint */}
      <div className="text-xs text-gray-600 mb-2 text-center">Drop files here to upload</div>

      {/* File listing */}
      <div className="flex-1 bg-gray-900 border border-gray-800 rounded-lg overflow-auto">
        {loading ? (
          <div className="flex items-center justify-center h-32 text-gray-500 text-sm">Loading…</div>
        ) : !listing?.entries?.length ? (
          <div className="flex items-center justify-center h-32 text-gray-600 text-sm">Directory is empty</div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-800 text-xs text-gray-500">
                <th className="text-left px-4 py-2 font-normal">Name</th>
                <th className="text-left px-4 py-2 font-normal hidden md:table-cell">Size</th>
                <th className="text-left px-4 py-2 font-normal hidden md:table-cell">Mode</th>
                <th className="text-left px-4 py-2 font-normal hidden lg:table-cell">Modified</th>
                <th className="px-4 py-2" />
              </tr>
            </thead>
            <tbody>
              {currentPath && (
                <tr className="hover:bg-gray-800/50 cursor-pointer" onClick={navigateUp}>
                  <td className="px-4 py-2 flex items-center gap-2 text-gray-400">
                    <Folder size={14} className="text-yellow-500" /> ..
                  </td>
                  <td colSpan={4} />
                </tr>
              )}
              {listing.entries.map(entry => (
                <tr key={entry.name} className="hover:bg-gray-800/50 border-t border-gray-800/50">
                  <td
                    className="px-4 py-2 cursor-pointer"
                    onClick={() => navigate(entry)}
                  >
                    <div className="flex items-center gap-2">
                      {entry.is_dir
                        ? <Folder size={14} className="text-yellow-500 flex-shrink-0" />
                        : <FileText size={14} className="text-gray-400 flex-shrink-0" />}
                      <span className="text-gray-200 truncate max-w-[200px]">{entry.name}</span>
                    </div>
                  </td>
                  <td className="px-4 py-2 text-gray-500 hidden md:table-cell">
                    {entry.is_dir ? '—' : formatSize(entry.size)}
                  </td>
                  <td className="px-4 py-2 text-gray-500 font-mono hidden md:table-cell">{entry.mode}</td>
                  <td className="px-4 py-2 text-gray-500 hidden lg:table-cell">
                    {entry.mod_time.replace('T', ' ').replace('Z', '')}
                  </td>
                  <td className="px-4 py-2">
                    <div className="flex items-center gap-1 justify-end">
                      {isArchive(entry.name) && (
                        <button
                          title="Extract"
                          onClick={() => extractMut.mutate(currentPath + '/' + entry.name)}
                          className="text-gray-500 hover:text-indigo-400 p-1 rounded transition-colors"
                        >
                          <PackageOpen size={13} />
                        </button>
                      )}
                      <button
                        title="Compress to zip"
                        onClick={() => { setCompressModal(currentPath + '/' + entry.name); setCompressDest(entry.name + '.zip') }}
                        className="text-gray-500 hover:text-indigo-400 p-1 rounded transition-colors"
                      >
                        <Archive size={13} />
                      </button>
                      <button
                        title="Chmod"
                        onClick={() => { setChmodModal(currentPath + '/' + entry.name); setChmodMode(entry.mode.slice(-4).replace(/[^0-7]/g, '') || '0644') }}
                        className="text-gray-500 hover:text-yellow-400 p-1 rounded transition-colors"
                      >
                        <Lock size={13} />
                      </button>
                      <button
                        title="Rename"
                        onClick={() => { setRenameModal(currentPath + '/' + entry.name); setRenameTo(entry.name) }}
                        className="text-gray-500 hover:text-gray-200 p-1 rounded transition-colors"
                      >
                        <Edit3 size={13} />
                      </button>
                      <button
                        title="Delete"
                        onClick={() => setDeleteConfirm(currentPath + '/' + entry.name)}
                        className="text-gray-500 hover:text-red-400 p-1 rounded transition-colors"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* New folder modal */}
      {mkdirModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
          <div className="bg-gray-900 border border-gray-800 rounded-lg p-6 w-80">
            <h3 className="text-white font-medium mb-3">New Folder</h3>
            <input
              autoFocus
              value={mkdirName}
              onChange={e => setMkdirName(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && mkdirName && mkdirMut.mutate()}
              placeholder="folder-name"
              className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white mb-4 focus:outline-none focus:border-indigo-500"
            />
            {mkdirMut.isError && <p className="text-red-400 text-xs mb-2">{(mkdirMut.error as any)?.response?.data?.error}</p>}
            <div className="flex gap-2 justify-end">
              <button onClick={() => setMkdirModal(false)} className="text-gray-400 text-sm px-3 py-1.5">Cancel</button>
              <button onClick={() => mkdirMut.mutate()} disabled={!mkdirName || mkdirMut.isPending}
                className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm px-4 py-1.5 rounded">
                Create
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Rename modal */}
      {renameModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
          <div className="bg-gray-900 border border-gray-800 rounded-lg p-6 w-80">
            <h3 className="text-white font-medium mb-3">Rename</h3>
            <input
              autoFocus
              value={renameTo}
              onChange={e => setRenameTo(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && renameTo && renameMut.mutate()}
              className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white mb-4 focus:outline-none focus:border-indigo-500"
            />
            {renameMut.isError && <p className="text-red-400 text-xs mb-2">{(renameMut.error as any)?.response?.data?.error}</p>}
            <div className="flex gap-2 justify-end">
              <button onClick={() => setRenameModal(null)} className="text-gray-400 text-sm px-3 py-1.5">Cancel</button>
              <button onClick={() => renameMut.mutate()} disabled={!renameTo || renameMut.isPending}
                className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm px-4 py-1.5 rounded">
                Rename
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Chmod modal */}
      {chmodModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
          <div className="bg-gray-900 border border-gray-800 rounded-lg p-6 w-80">
            <h3 className="text-white font-medium mb-1">Change Permissions</h3>
            <p className="text-gray-500 text-xs mb-3 truncate">{chmodModal}</p>
            <div className="grid grid-cols-2 gap-2 mb-3">
              {CHMOD_PRESETS.map(p => (
                <button key={p.value} onClick={() => setChmodMode(p.value)}
                  className={`text-xs px-2 py-1.5 rounded border transition-colors ${chmodMode === p.value ? 'border-indigo-500 text-indigo-300 bg-indigo-900/30' : 'border-gray-700 text-gray-400 hover:border-gray-600'}`}>
                  {p.label}
                </button>
              ))}
            </div>
            <input
              value={chmodMode}
              onChange={e => setChmodMode(e.target.value)}
              placeholder="0644"
              className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white mb-4 font-mono focus:outline-none focus:border-indigo-500"
            />
            {chmodMut.isError && <p className="text-red-400 text-xs mb-2">{(chmodMut.error as any)?.response?.data?.error}</p>}
            <div className="flex gap-2 justify-end">
              <button onClick={() => setChmodModal(null)} className="text-gray-400 text-sm px-3 py-1.5">Cancel</button>
              <button onClick={() => chmodMut.mutate()} disabled={chmodMut.isPending}
                className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm px-4 py-1.5 rounded">
                Apply
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Compress modal */}
      {compressModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
          <div className="bg-gray-900 border border-gray-800 rounded-lg p-6 w-80">
            <h3 className="text-white font-medium mb-3">Compress to ZIP</h3>
            <input
              autoFocus
              value={compressDest}
              onChange={e => setCompressDest(e.target.value)}
              placeholder="archive.zip"
              className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white mb-4 focus:outline-none focus:border-indigo-500"
            />
            {compressMut.isError && <p className="text-red-400 text-xs mb-2">{(compressMut.error as any)?.response?.data?.error}</p>}
            <div className="flex gap-2 justify-end">
              <button onClick={() => setCompressModal(null)} className="text-gray-400 text-sm px-3 py-1.5">Cancel</button>
              <button onClick={() => compressMut.mutate()} disabled={!compressDest || compressMut.isPending}
                className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm px-4 py-1.5 rounded">
                Compress
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete confirm */}
      {deleteConfirm && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
          <div className="bg-gray-900 border border-gray-800 rounded-lg p-6 w-80">
            <h3 className="text-white font-medium mb-2">Delete?</h3>
            <p className="text-gray-400 text-xs mb-4 break-all">{deleteConfirm}</p>
            {deleteMut.isError && <p className="text-red-400 text-xs mb-2">{(deleteMut.error as any)?.response?.data?.error}</p>}
            <div className="flex gap-2 justify-end">
              <button onClick={() => setDeleteConfirm(null)} className="text-gray-400 text-sm px-3 py-1.5">Cancel</button>
              <button onClick={() => deleteMut.mutate(deleteConfirm)} disabled={deleteMut.isPending}
                className="bg-red-700 hover:bg-red-600 disabled:opacity-50 text-white text-sm px-4 py-1.5 rounded">
                {deleteMut.isPending ? 'Deleting…' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
