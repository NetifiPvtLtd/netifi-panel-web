'use client'
import { useEffect, useState, useRef } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import Link from 'next/link'
import { useAdminAuth } from '@/stores/adminAuthStore'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { adminNotifications, adminOnboarding } from '@/lib/api'
import type { Notification } from '@/lib/types'
import {
  LayoutDashboard, Server, Globe, Globe2, Cloud, Building2,
  UserCog, ClipboardList, Lock, QrCode, HardDrive,
  Bell, LogOut, Settings2, Shield, Key, Webhook, Mail,
} from 'lucide-react'
import { ThemeToggle } from '@/components/ThemeToggle'
import { LanguageSelector } from '@/components/LanguageSelector'
import { GlobalSearch } from '@/components/GlobalSearch'
import { OnboardingWizard } from '@/components/OnboardingWizard'

/* ── Nav definition ────────────────────────────── */
const NAV_GROUPS = [
  {
    label: 'Overview',
    items: [
      { href: '/admin',             label: 'Dashboard',   icon: LayoutDashboard, exact: true },
    ],
  },
  {
    label: 'Infrastructure',
    items: [
      { href: '/admin/servers',     label: 'Servers',     icon: Server },
      { href: '/admin/domains',     label: 'Domains',     icon: Globe },
      { href: '/admin/users',       label: 'Domain Users', icon: UserCog },
      { href: '/admin/admins',      label: 'Admins',      icon: UserCog },
      { href: '/admin/resellers',   label: 'Resellers',   icon: Building2 },
    ],
  },
  {
    label: 'Security',
    items: [
      { href: '/admin/audit-log',                   label: 'Audit Log',        icon: ClipboardList },
      { href: '/admin/settings/sessions',           label: 'Sessions',         icon: Lock },
      { href: '/admin/settings/totp',               label: '2FA Setup',        icon: QrCode },
      { href: '/admin/settings/ip-allowlist',       label: 'IP Allowlist',     icon: Shield },
      { href: '/admin/settings/ssh-keys',           label: 'SSH Keys',         icon: Key },
      { href: '/admin/settings/security-policy',    label: 'Security Policy',  icon: Shield },
      { href: '/admin/approvals',                   label: 'Approvals',        icon: Shield },
    ],
  },
  {
    label: 'Mail',
    items: [
      { href: '/admin/mail/ip-pool', label: 'IP Pool',      icon: Mail },
      { href: '/admin/mail/queue',   label: 'Mail Queue',   icon: Mail },
    ],
  },
  {
    label: 'Cloud',
    items: [
      { href: '/admin/cloud/hetzner',      label: 'Hetzner',       icon: HardDrive },
      { href: '/admin/cloud/digitalocean', label: 'DigitalOcean',  icon: Cloud },
      { href: '/admin/cloud/aws',          label: 'AWS',           icon: Cloud },
      { href: '/admin/cloud/gcp',          label: 'Google Cloud',  icon: Globe2 },
      { href: '/admin/cloud/azure',        label: 'Azure',         icon: Building2 },
    ],
  },
  {
    label: 'Settings',
    items: [
      { href: '/admin/settings/profile',          label: 'Profile',         icon: UserCog },
      { href: '/admin/settings/ports',           label: 'Configure Ports', icon: Settings2 },
      { href: '/admin/settings/api-keys',        label: 'API Keys',        icon: Key },
      { href: '/admin/settings/webhooks',        label: 'Webhooks',        icon: Webhook },
    ],
  },
]

/* ── Session IP ─────────────────────────────────── */
function useSessionIP() {
  const [ip, setIP] = useState<string>('')
  useEffect(() => {
    fetch('https://cloudflare.com/cdn-cgi/trace')
      .then(r => r.text())
      .then(text => {
        const m = text.match(/ip=([^\n]+)/)
        if (m) setIP(m[1].trim())
      })
      .catch(() => {})
  }, [])
  return ip
}

/* ── Notification bell ──────────────────────────── */
function NotificationBell() {
  const qc = useQueryClient()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  const { data: notifications = [] } = useQuery<Notification[]>({
    queryKey: ['admin-notifications'],
    queryFn: () => adminNotifications.list().then(r => r.data ?? []),
    refetchInterval: 60_000,
  })

  const markRead = useMutation({
    mutationFn: () => adminNotifications.markRead(),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-notifications'] }),
  })

  const unread = notifications.filter(n => !n.is_read).length

  useEffect(() => {
    function handle(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handle)
    return () => document.removeEventListener('mousedown', handle)
  }, [])

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => { setOpen(o => !o); if (!open && unread > 0) markRead.mutate() }}
        className="relative p-1.5 rounded transition-colors"
        style={{ color: 'var(--nc-text-3)' }}
        onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'var(--nc-bg-hover)'; (e.currentTarget as HTMLElement).style.color = 'var(--nc-text-2)' }}
        onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'transparent'; (e.currentTarget as HTMLElement).style.color = 'var(--nc-text-3)' }}
      >
        <Bell size={15} strokeWidth={1.5} />
        {unread > 0 && (
          <span className="absolute -top-0.5 -right-0.5 bg-indigo-500 text-white text-[9px] font-bold w-3.5 h-3.5 rounded-full flex items-center justify-center">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div
          className="absolute top-full right-0 mt-1 w-72 rounded-lg z-50 overflow-hidden animate-slide-up"
          style={{ background: 'var(--nc-bg-card)', border: '1px solid var(--nc-border2)' }}
        >
          <div className="px-3 py-2 text-xs font-medium" style={{ borderBottom: '1px solid var(--nc-border)', color: 'var(--nc-text-3)' }}>
            Notifications
          </div>
          {notifications.length === 0 ? (
            <div className="px-3 py-5 text-xs text-center" style={{ color: 'var(--nc-text-3)' }}>All caught up</div>
          ) : (
            <ul className="max-h-64 overflow-y-auto">
              {notifications.map(n => (
                <li key={n.id} className="px-3 py-2.5"
                    style={{ borderBottom: '1px solid var(--nc-border)', background: n.is_read ? undefined : 'rgba(99,102,241,0.05)' }}>
                  <p className="text-xs font-medium" style={{ color: 'var(--nc-text)' }}>{n.title}</p>
                  <p className="text-xs mt-0.5 line-clamp-2" style={{ color: 'var(--nc-text-3)' }}>{n.body}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}

/* ── Layout ─────────────────────────────────────── */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router   = useRouter()
  const pathname = usePathname()
  const { user, token, logout, fetchProfile } = useAdminAuth()
  const sessionIP = useSessionIP()
  const [showOnboarding, setShowOnboarding] = useState(false)

  const { data: onboardingData } = useQuery({
    queryKey: ['onboarding-status'],
    queryFn: () => adminOnboarding.status().then(r => r.data),
    enabled: !!token,
  })

  useEffect(() => {
    if (onboardingData && !onboardingData.complete) {
      setShowOnboarding(true)
    }
  }, [onboardingData])

  useEffect(() => {
    if (!token) { router.replace('/admin/login'); return }
    if (!user) fetchProfile()
  }, [token, user, router, fetchProfile])

  if (!token) return null

  function isActive(href: string, exact?: boolean) {
    if (exact) return pathname === href
    return pathname === href || pathname.startsWith(href + '/')
  }

  const headerStyle: React.CSSProperties = {
    background: 'var(--nc-bg-sidebar)',
    borderBottom: '1px solid var(--nc-border)',
    flexShrink: 0,
  }

  return (
    <div className="flex flex-col h-screen overflow-hidden" style={{ background: 'var(--nc-bg)' }}>
      {showOnboarding && <OnboardingWizard onComplete={() => setShowOnboarding(false)} />}

      {/* ── Full-width Header ─────────────────── */}
      <header className="flex items-center justify-between px-4 h-12" style={headerStyle}>
        {/* Left: Logo */}
        <div className="flex items-center gap-2.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/netifi-logo.svg" alt="Netifi" className="nc-logo" />
          <div>
            <p className="text-sm font-semibold leading-none tracking-wide" style={{ color: 'var(--nc-text)' }}>NETIFI</p>
            <p className="text-[9px] leading-none mt-0.5" style={{ color: 'var(--nc-text-3)' }}>Admin Panel</p>
          </div>
        </div>

        {/* Right: Session IP + controls */}
        <div className="flex items-center gap-3">
          <GlobalSearch />
          {sessionIP && (
            <div className="flex items-center gap-1.5 text-[11px]" style={{ color: 'var(--nc-text-3)' }}>
              <span className="w-1.5 h-1.5 rounded-full bg-green-500 inline-block" />
              <span>Session: <span className="font-mono" style={{ color: 'var(--nc-text-2)' }}>{sessionIP}</span></span>
            </div>
          )}
          <div className="flex items-center gap-0.5" style={{ borderLeft: '1px solid var(--nc-border)', paddingLeft: '12px' }}>
            <LanguageSelector />
            <NotificationBell />
            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* ── Body: Sidebar + Main ──────────────── */}
      <div className="flex flex-1 min-h-0 overflow-hidden">

        {/* Sidebar */}
        <aside
          className="w-56 flex-shrink-0 flex flex-col overflow-hidden"
          style={{ background: 'var(--nc-bg-sidebar)', borderRight: '1px solid var(--nc-border)' }}
        >
          {/* Nav */}
          <nav className="flex-1 py-3 overflow-y-auto px-2">
            {NAV_GROUPS.map(group => (
              <div key={group.label} className="mb-4">
                <p className="px-2 mb-1 text-[10px] font-semibold uppercase tracking-widest" style={{ color: 'var(--nc-text-3)' }}>
                  {group.label}
                </p>
                {group.items.map(item => {
                  const active = isActive(item.href, item.exact)
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className="flex items-center gap-2 px-2 py-1.5 mb-0.5 rounded-md transition-colors text-xs font-medium"
                      style={active
                        ? { background: 'var(--nc-bg-hover)', color: '#6366f1', borderLeft: '2px solid #6366f1', paddingLeft: '6px' }
                        : { color: 'var(--nc-text-3)' }
                      }
                      onMouseEnter={e => {
                        if (!active) {
                          (e.currentTarget as HTMLElement).style.background = 'var(--nc-bg-hover)'
                          ;(e.currentTarget as HTMLElement).style.color = 'var(--nc-text-2)'
                        }
                      }}
                      onMouseLeave={e => {
                        if (!active) {
                          (e.currentTarget as HTMLElement).style.background = 'transparent'
                          ;(e.currentTarget as HTMLElement).style.color = 'var(--nc-text-3)'
                        }
                      }}
                    >
                      <item.icon size={13} strokeWidth={1.5} style={{ flexShrink: 0, color: active ? '#6366f1' : undefined }} />
                      {item.label}
                    </Link>
                  )
                })}
              </div>
            ))}
          </nav>

          {/* User + logout */}
          <div className="flex-shrink-0 flex items-center gap-2 px-3 h-12" style={{ borderTop: '1px solid var(--nc-border)' }}>
            <div className="w-7 h-7 rounded-full bg-indigo-600 flex items-center justify-center text-[11px] text-white font-semibold flex-shrink-0">
              {user?.username?.[0]?.toUpperCase() ?? 'A'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium truncate" style={{ color: 'var(--nc-text)' }}>{user?.username}</p>
              <p className="text-[10px] uppercase tracking-wider" style={{ color: 'var(--nc-text-3)' }}>{user?.role}</p>
            </div>
            <button
              onClick={() => logout().then(() => router.replace('/admin/login'))}
              title="Sign out"
              className="p-1.5 rounded transition-colors flex-shrink-0"
              style={{ color: 'var(--nc-text-3)' }}
              onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = '#ef4444'; (e.currentTarget as HTMLElement).style.background = 'rgba(239,68,68,0.08)' }}
              onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = 'var(--nc-text-3)'; (e.currentTarget as HTMLElement).style.background = 'transparent' }}
            >
              <LogOut size={13} strokeWidth={1.5} />
            </button>
          </div>
        </aside>

        {/* Main */}
        <main className="flex-1 flex flex-col min-h-0 overflow-hidden">
          <div className="flex-1 overflow-auto">
            {children}
          </div>
          {/* Copyright footer */}
          <div
            className="flex-shrink-0 flex items-center justify-between px-6 h-12 text-[11px]"
            style={{ borderTop: '1px solid var(--nc-border)', background: 'var(--nc-bg-sidebar)', color: 'var(--nc-text-3)' }}
          >
            <span>© 2026 Netifi Cloud. All rights reserved.</span>
            <span>v1.0.0</span>
          </div>
        </main>
      </div>
    </div>
  )
}
