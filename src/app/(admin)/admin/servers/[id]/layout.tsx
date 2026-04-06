'use client'
import { useParams, usePathname } from 'next/navigation'
import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import { servers } from '@/lib/api'
import type { Server } from '@/lib/types'
import { Activity, Cpu, Wrench, RefreshCw, TerminalSquare, Globe2, Code2, Puzzle, SlidersHorizontal, FileCog, KeyRound, ShieldCheck, AlertOctagon, FolderOpen, Database, ArchiveRestore, ShieldAlert, ScanSearch } from 'lucide-react'

/* ── Section + subsection map ───────────────────────────────── */
type Sub = { slug: string; label: string; icon: React.ElementType }
type Section = { id: string; label: string; subs: Sub[] }

const SECTIONS: Section[] = [
  {
    id: 'monitor', label: 'Monitor',
    subs: [
      { slug: 'overview', label: 'Overview',  icon: Activity },
      { slug: 'metrics',  label: 'Metrics',   icon: Cpu },
    ],
  },
  {
    id: 'system', label: 'System',
    subs: [
      { slug: 'services',  label: 'Services',   icon: Wrench },
      { slug: 'updates',   label: 'Updates',    icon: RefreshCw },
      { slug: 'terminal',  label: 'Terminal',   icon: TerminalSquare },
      { slug: 'ipmanager', label: 'IP Manager', icon: Globe2 },
    ],
  },
  {
    id: 'runtime', label: 'Runtime',
    subs: [
      { slug: 'php-node',   label: 'PHP / Node',  icon: Code2 },
      { slug: 'extensions', label: 'Extensions',  icon: Puzzle },
      { slug: 'phpini',     label: 'PHP.ini',     icon: SlidersHorizontal },
    ],
  },
  {
    id: 'config', label: 'Config',
    subs: [
      { slug: 'cfgedit',  label: 'Config Editor', icon: FileCog },
      { slug: 'ssh',      label: 'SSH',           icon: KeyRound },
      { slug: 'firewall', label: 'Firewall',       icon: ShieldCheck },
      { slug: 'fail2ban', label: 'Fail2ban',       icon: AlertOctagon },
    ],
  },
  {
    id: 'security', label: 'Security',
    subs: [
      { slug: 'security',         label: 'Audit',     icon: ScanSearch },
      { slug: 'security/harden',  label: 'Hardening', icon: ShieldAlert },
    ],
  },
  {
    id: 'tools', label: 'Tools',
    subs: [
      { slug: 'files',                label: 'Files',    icon: FolderOpen },
      { slug: 'dbgui',                label: 'DB GUI',   icon: Database },
      { slug: 'backup-destinations',  label: 'Backups',  icon: ArchiveRestore },
    ],
  },
]

function getSectionForSlug(slug: string) {
  return SECTIONS.find(s => s.subs.some(sub => sub.slug === slug))
}

/* ── Layout ──────────────────────────────────────────────────── */
export default function ServerDetailLayout({ children }: { children: React.ReactNode }) {
  const { id: serverId } = useParams<{ id: string }>()
  const pathname = usePathname()

  const { data: server } = useQuery<Server>({
    queryKey: ['server', serverId],
    queryFn: () => servers.get(serverId).then(r => r.data),
    staleTime: 30_000,
  })

  const currentSlug = pathname.split('/').pop() ?? 'overview'
  const activeSection = getSectionForSlug(currentSlug) ?? SECTIONS[0]

  return (
    <div className="flex flex-col min-h-full">
      {/* ── Server header bar ─────────────────────────────── */}
      <div style={{
        background: '#0f0f11',
        borderBottom: '1px solid rgba(255,255,255,0.06)',
      }} className="px-6 py-4">
        <p className="text-[11px] text-gray-600 mb-2">
          <Link href="/admin/servers" className="hover:text-brand-400 transition-colors">Servers</Link>
          <span className="mx-1.5 text-gray-700">/</span>
          <span className="text-gray-400">{server?.hostname ?? serverId}</span>
        </p>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0" style={{
              background: '#1c1c1e',
              border: '1px solid rgba(255,255,255,0.08)',
            }}>
              <span className="text-brand-400 text-xs">⬡</span>
            </div>
            <div>
              <h1 className="text-base font-semibold text-white leading-none">{server?.hostname ?? '…'}</h1>
              <p className="text-xs text-gray-500 mt-0.5 font-mono">{server?.ip_address ?? ''}</p>
            </div>
          </div>
          <StatusPill status={server?.status} />
        </div>
      </div>

      {/* ── Horizontal sub-tabs ──────────────────────────── */}
      <div style={{ borderBottom: '1px solid rgba(255,255,255,0.05)', background: '#0d0d0f' }}
           className="flex items-center px-6 gap-1 overflow-x-auto">
        {activeSection.subs.map(sub => {
          const isActive = currentSlug === sub.slug ||
            (sub.slug === 'overview' && (currentSlug === serverId || currentSlug === 'instance'))
          const Icon = sub.icon
          return (
            <Link
              key={sub.slug}
              href={`/admin/servers/${serverId}/${sub.slug}`}
              className={`flex items-center gap-1.5 px-3 py-3 text-xs font-medium whitespace-nowrap border-b-2 transition-all -mb-px ${
                isActive
                  ? 'border-brand-500 text-brand-300'
                  : 'border-transparent text-gray-500 hover:text-gray-200 hover:border-gray-700'
              }`}
            >
              <Icon size={12} />
              {sub.label}
            </Link>
          )
        })}
      </div>

      {/* ── Body: content + right section nav ────────────── */}
      <div className="flex flex-1 min-h-0">
        {/* Page content */}
        <div className="flex-1 min-w-0 overflow-y-auto">
          {children}
        </div>

        {/* Right section nav */}
        <nav className="w-36 flex-shrink-0 flex flex-col py-4 gap-1 overflow-y-auto" style={{
          borderLeft: '1px solid rgba(255,255,255,0.05)',
          background: '#0a0a0b',
        }}>
          <p className="text-[9px] font-bold text-gray-700 uppercase tracking-widest px-4 mb-1">Sections</p>
          {SECTIONS.map(sec => {
            const isActive = sec.id === activeSection.id
            const firstSub = sec.subs[0].slug
            return (
              <Link
                key={sec.id}
                href={`/admin/servers/${serverId}/${firstSub}`}
                className={`mx-2 px-3 py-2 rounded-lg text-xs font-medium transition-all ${
                  isActive
                    ? 'bg-brand-600/15 text-brand-300'
                    : 'text-gray-600 hover:text-gray-300 hover:bg-white/5'
                }`}
              >
                {sec.label}
                {isActive && (
                  <span className="block text-[10px] text-brand-500/60 font-normal mt-0.5">
                    {sec.subs.length} pages
                  </span>
                )}
              </Link>
            )
          })}
        </nav>
      </div>
    </div>
  )
}

function StatusPill({ status }: { status?: string }) {
  if (!status) return null
  const map: Record<string, string> = {
    online:  'badge-green',
    offline: 'badge-red',
    provisioning: 'badge-blue',
  }
  return <span className={`badge ${map[status] ?? 'badge-gray'}`}>● {status}</span>
}
