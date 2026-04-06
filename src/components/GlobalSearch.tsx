'use client'
import { useEffect, useRef, useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { adminSearch } from '@/lib/api'
import { Search, Server, Globe, User, X } from 'lucide-react'

type SearchItem = { id: string; label: string; sub_label: string; href: string }
type SearchResult = { servers: SearchItem[]; domains: SearchItem[]; users: SearchItem[] }

export function GlobalSearch() {
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const [result, setResult] = useState<SearchResult | null>(null)
  const [loading, setLoading] = useState(false)
  const [selected, setSelected] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const router = useRouter()

  // Keyboard shortcut
  useEffect(() => {
    function handle(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        setOpen(o => !o)
      }
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('keydown', handle)
    return () => document.removeEventListener('keydown', handle)
  }, [])

  useEffect(() => {
    if (open) { setTimeout(() => inputRef.current?.focus(), 50); setQ(''); setResult(null); setSelected(0) }
  }, [open])

  // Debounced search
  useEffect(() => {
    if (q.length < 2) { setResult(null); return }
    const t = setTimeout(async () => {
      setLoading(true)
      try {
        const res = await adminSearch.search(q)
        setResult(res.data)
        setSelected(0)
      } catch { /* ignore */ }
      finally { setLoading(false) }
    }, 250)
    return () => clearTimeout(t)
  }, [q])

  const allItems = result
    ? [
        ...result.servers.map(i => ({ ...i, kind: 'server' as const })),
        ...result.domains.map(i => ({ ...i, kind: 'domain' as const })),
        ...result.users.map(i => ({ ...i, kind: 'user' as const })),
      ]
    : []

  const navigate = useCallback((href: string) => {
    router.push(href); setOpen(false)
  }, [router])

  function handleKey(e: React.KeyboardEvent) {
    if (e.key === 'ArrowDown') { e.preventDefault(); setSelected(s => Math.min(s + 1, allItems.length - 1)) }
    if (e.key === 'ArrowUp') { e.preventDefault(); setSelected(s => Math.max(s - 1, 0)) }
    if (e.key === 'Enter' && allItems[selected]) navigate(allItems[selected].href)
  }

  const kindIcon = (kind: string) => {
    if (kind === 'server') return <Server size={13} className="text-blue-400 flex-shrink-0" />
    if (kind === 'domain') return <Globe size={13} className="text-green-400 flex-shrink-0" />
    return <User size={13} className="text-purple-400 flex-shrink-0" />
  }

  if (!open) return (
    <button
      onClick={() => setOpen(true)}
      className="flex items-center gap-2 px-2.5 py-1 rounded text-xs transition-colors"
      style={{ background: 'var(--nc-bg-hover)', color: 'var(--nc-text-3)', border: '1px solid var(--nc-border)' }}
    >
      <Search size={12} />
      <span>Search</span>
      <kbd className="text-[10px] px-1 rounded" style={{ background: 'var(--nc-bg)', color: 'var(--nc-text-3)' }}>⌘K</kbd>
    </button>
  )

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-[15vh]" style={{ background: 'rgba(0,0,0,0.6)' }}>
      <div
        className="w-full max-w-lg rounded-xl shadow-2xl overflow-hidden"
        style={{ background: 'var(--nc-bg-card)', border: '1px solid var(--nc-border2)' }}
      >
        {/* Input */}
        <div className="flex items-center gap-2 px-4 py-3" style={{ borderBottom: '1px solid var(--nc-border)' }}>
          <Search size={15} style={{ color: 'var(--nc-text-3)', flexShrink: 0 }} />
          <input
            ref={inputRef}
            value={q}
            onChange={e => setQ(e.target.value)}
            onKeyDown={handleKey}
            placeholder="Search servers, domains, users…"
            className="flex-1 text-sm bg-transparent outline-none"
            style={{ color: 'var(--nc-text)' }}
          />
          {loading && <span className="text-xs" style={{ color: 'var(--nc-text-3)' }}>…</span>}
          <button onClick={() => setOpen(false)}><X size={14} style={{ color: 'var(--nc-text-3)' }} /></button>
        </div>

        {/* Results */}
        <div className="max-h-80 overflow-y-auto">
          {allItems.length === 0 && q.length >= 2 && !loading && (
            <p className="px-4 py-6 text-sm text-center" style={{ color: 'var(--nc-text-3)' }}>No results for &ldquo;{q}&rdquo;</p>
          )}
          {allItems.length === 0 && q.length < 2 && (
            <p className="px-4 py-6 text-xs text-center" style={{ color: 'var(--nc-text-3)' }}>Type at least 2 characters to search</p>
          )}
          {allItems.map((item, i) => (
            <button
              key={item.id + item.kind}
              onClick={() => navigate(item.href)}
              className="w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors"
              style={{
                background: i === selected ? 'var(--nc-bg-hover)' : undefined,
                borderBottom: '1px solid var(--nc-border)',
              }}
              onMouseEnter={() => setSelected(i)}
            >
              {kindIcon(item.kind)}
              <div className="flex-1 min-w-0">
                <p className="text-sm truncate" style={{ color: 'var(--nc-text)' }}>{item.label}</p>
                {item.sub_label && (
                  <p className="text-xs truncate" style={{ color: 'var(--nc-text-3)' }}>{item.sub_label}</p>
                )}
              </div>
            </button>
          ))}
        </div>

        {/* Footer hint */}
        <div className="flex items-center gap-3 px-4 py-2 text-[11px]" style={{ borderTop: '1px solid var(--nc-border)', color: 'var(--nc-text-3)' }}>
          <span><kbd className="px-1 rounded" style={{ background: 'var(--nc-bg)' }}>↑↓</kbd> navigate</span>
          <span><kbd className="px-1 rounded" style={{ background: 'var(--nc-bg)' }}>↵</kbd> select</span>
          <span><kbd className="px-1 rounded" style={{ background: 'var(--nc-bg)' }}>Esc</kbd> close</span>
        </div>
      </div>
    </div>
  )
}
