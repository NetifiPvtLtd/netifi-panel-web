'use client'
import { useEffect } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import Link from 'next/link'
import { usePanelAuth } from '@/stores/panelAuthStore'
import {
  Database, Globe, Globe2, Files, Shield, LogOut, LayoutDashboard,
  FileCode2, ScrollText, ShieldCheck, Clock, Server, HardDrive, Archive,
  Download, Copy, Box, Terminal, Mail,
} from 'lucide-react'
import { AlertTriangle } from 'lucide-react'

const buildNav = (perms: Record<string, boolean>) => [
  { href: '/panel',                       label: 'Dashboard',    icon: LayoutDashboard, always: true },
  { href: '/panel/subdomains',            label: 'Subdomains',   icon: Globe,       perm: 'can_manage_subdomains' },
  { href: '/panel/databases',             label: 'Databases',    icon: Database,    perm: 'can_manage_databases' },
  { href: '/panel/ssl',                   label: 'SSL',          icon: Shield,      perm: 'can_manage_ssl' },
  { href: '/panel/dns',                   label: 'DNS',          icon: Globe,       perm: 'can_manage_dns' },
  { href: '/panel/cron',                  label: 'Cron Jobs',    icon: Clock,       perm: 'can_manage_cron' },
  { href: '/panel/ftp',                   label: 'FTP Users',    icon: Server,      always: true },
  { href: '/panel/backups',               label: 'Backups',      icon: Archive,     perm: 'can_manage_backups' },
  { href: '/panel/ssh',                   label: 'SSH Access',   icon: Terminal,    always: true },
  { href: '/panel/mail',                  label: 'Mail',         icon: Mail,        always: true },
  { href: '/panel/install',               label: 'App Installer',icon: Download,    always: true },
  { href: '/panel/staging',               label: 'Staging',      icon: Copy,        always: true },
  { href: '/panel/cdn',                   label: 'CDN',          icon: Globe2,      always: true },
  { href: '/panel/containers',            label: 'Containers',   icon: Box,         always: true },
  { href: '/panel/files',                 label: 'File Manager', icon: Files,       perm: 'can_manage_files' },
  { href: '/panel/vhost',                 label: 'Vhost Config', icon: FileCode2,   perm: 'can_manage_files' },
  { href: '/panel/logs',                  label: 'Log Viewer',   icon: ScrollText,  perm: 'can_manage_files' },
  { href: '/panel/settings/ip-allowlist', label: 'IP Allowlist', icon: ShieldCheck, always: true },
  { href: '/panel/settings/users',        label: 'Team Members', icon: HardDrive,   always: true },
].filter(item => item.always || perms[item.perm!])

export default function PanelLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const { user, token, logout, fetchProfile } = usePanelAuth()

  useEffect(() => {
    if (!token) { router.replace('/panel/login'); return }
    if (!user) fetchProfile()
  }, [token, user, router, fetchProfile])

  if (!token) return null

  const nav = buildNav((user?.permissions ?? {}) as Record<string, boolean>)

  return (
    <div className="flex h-screen bg-gray-950 text-gray-100">
      <aside className="w-56 flex-shrink-0 bg-gray-900 border-r border-gray-800 flex flex-col">
        <div className="px-4 py-5 border-b border-gray-800">
          <span className="text-brand-500 font-bold text-lg">Netifi Panel</span>
          {user && <p className="text-xs text-gray-500 mt-0.5 truncate">{user.username}</p>}
        </div>

        <nav className="flex-1 py-4 overflow-y-auto">
          {nav.map(item => {
            const active = pathname === item.href
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-4 py-2.5 text-sm transition-colors ${
                  active ? 'bg-brand-600 text-white' : 'text-gray-400 hover:bg-gray-800 hover:text-gray-100'
                }`}
              >
                <item.icon size={15} />
                {item.label}
              </Link>
            )
          })}
        </nav>

        <div className="p-4 border-t border-gray-800">
          <button
            onClick={() => logout().then(() => router.replace('/panel/login'))}
            className="flex items-center gap-2 text-sm text-gray-400 hover:text-red-400 transition-colors"
          >
            <LogOut size={14} /> Sign out
          </button>
        </div>
      </aside>

      <main className="flex-1 overflow-auto flex flex-col">
        {typeof window !== 'undefined' && localStorage.getItem('impersonation_token') && (
          <div className="flex items-center gap-2 bg-yellow-900/60 border-b border-yellow-700 px-5 py-2 text-yellow-300 text-xs flex-shrink-0">
            <AlertTriangle size={13} />
            Admin impersonation active — viewing as {user?.username}
            <button
              className="ml-auto text-yellow-400 hover:text-yellow-200 underline"
              onClick={() => {
                localStorage.removeItem('impersonation_token')
                window.location.href = '/admin'
              }}
            >
              Exit
            </button>
          </div>
        )}
        <div className="flex-1 overflow-auto">{children}</div>
      </main>
    </div>
  )
}
