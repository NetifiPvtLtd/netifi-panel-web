'use client'
import { useState } from 'react'
import { useParams } from 'next/navigation'
import { useMutation } from '@tanstack/react-query'
import { adminSecurity } from '@/lib/api'
import {
  ShieldCheck, CheckCircle2, Cpu, KeyRound, FolderLock, FileX,
  AlertTriangle, ChevronDown, ChevronUp,
} from 'lucide-react'

interface HardenOption {
  key:   string
  label: string
  icon:  React.ElementType
  desc:  string
  details: string[]
}

const OPTIONS: HardenOption[] = [
  {
    key: 'apply_sysctl', label: 'Kernel Hardening (sysctl)', icon: Cpu,
    desc: 'Apply hardened kernel parameters to the running system.',
    details: [
      'ASLR: kernel.randomize_va_space = 2',
      'Restrict kernel pointers: kptr_restrict = 2, dmesg_restrict = 1',
      'Ptrace scope: yama.ptrace_scope = 1',
      'SYN flood protection: tcp_syncookies = 1',
      'Disable ICMP redirects and IP source routing',
      'Log martian packets',
    ],
  },
  {
    key: 'apply_ssh', label: 'SSH Hardening', icon: KeyRound,
    desc: 'Write a hardened SSH drop-in config and reload sshd.',
    details: [
      'PermitRootLogin no',
      'PasswordAuthentication no (key-based auth only)',
      'MaxAuthTries 3',
      'Disable X11 forwarding',
      'Strong ciphers only (ChaCha20, AES-GCM)',
      'Client idle timeout: 5 minutes',
    ],
  },
  {
    key: 'apply_filesystem', label: 'Filesystem Hardening', icon: FolderLock,
    desc: 'Remove unnecessary SUID bits, harden /tmp, restrict /proc.',
    details: [
      'Remove SUID from at, chsh, chfn, rcp, rsh, rlogin, traceroute',
      'Mount /tmp with noexec, nosuid, nodev, size=512M',
      'Remount /proc with hidepid=2 (processes hidden from other users)',
    ],
  },
  {
    key: 'apply_coredump', label: 'Core Dump Restriction', icon: FileX,
    desc: 'Disable core dumps system-wide to prevent credential leaks.',
    details: [
      'limits.d: * hard core 0',
      'sysctl: fs.suid_dumpable = 0',
      'systemd coredump: Storage=none, ProcessSizeMax=0',
    ],
  },
]

function OptionCard({ opt, checked, onChange }: {
  opt: HardenOption
  checked: boolean
  onChange: (v: boolean) => void
}) {
  const [open, setOpen] = useState(false)
  const Icon = opt.icon

  return (
    <div className="card overflow-hidden">
      <div
        className="flex items-start gap-3 p-4 cursor-pointer"
        onClick={() => onChange(!checked)}
      >
        <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5"
             style={{ background: checked ? 'rgba(99,102,241,0.12)' : 'var(--nc-bg-hover)' }}>
          <Icon size={15} strokeWidth={1.5}
                style={{ color: checked ? '#6366f1' : 'var(--nc-text-3)' }} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-0.5">
            <p className="text-sm font-medium" style={{ color: 'var(--nc-text)' }}>{opt.label}</p>
            {checked && <CheckCircle2 size={13} style={{ color: '#10b981' }} />}
          </div>
          <p className="text-xs" style={{ color: 'var(--nc-text-3)' }}>{opt.desc}</p>
        </div>
        <div className="flex items-center gap-2 ml-2">
          {/* Toggle */}
          <button
            onClick={e => { e.stopPropagation(); onChange(!checked) }}
            className="relative w-8 h-4 rounded-full transition-colors flex-shrink-0"
            style={{ background: checked ? '#6366f1' : 'var(--nc-bg-hover)' }}
          >
            <span
              className="absolute top-0.5 left-0.5 w-3 h-3 bg-white rounded-full shadow transition-transform"
              style={{ transform: checked ? 'translateX(16px)' : undefined }}
            />
          </button>
          {/* Details toggle */}
          <button
            onClick={e => { e.stopPropagation(); setOpen(o => !o) }}
            className="p-1 rounded"
            style={{ color: 'var(--nc-text-3)' }}
          >
            {open ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
          </button>
        </div>
      </div>

      {open && (
        <div className="px-4 pb-4 pt-0" style={{ borderTop: '1px solid var(--nc-border)' }}>
          <p className="text-[10px] font-semibold uppercase tracking-widest mt-3 mb-2"
             style={{ color: 'var(--nc-text-3)' }}>Applied settings</p>
          <ul className="space-y-1">
            {opt.details.map((d, i) => (
              <li key={i} className="flex items-start gap-2 text-xs"
                  style={{ color: 'var(--nc-text-2)' }}>
                <span className="mt-1 w-1 h-1 rounded-full bg-indigo-500 flex-shrink-0" />
                {d}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

export default function HardenPage() {
  const { id: serverId } = useParams<{ id: string }>()
  const [opts, setOpts] = useState({
    apply_sysctl:    true,
    apply_ssh:       true,
    apply_filesystem: true,
    apply_coredump:  true,
  })
  const [result, setResult] = useState<{ applied: string[]; warnings: string[] } | null>(null)

  const hardenMut = useMutation({
    mutationFn: () => adminSecurity.triggerHarden(serverId, opts),
    onSuccess: (res: any) => setResult(res.data ?? { applied: [], warnings: [] }),
  })

  const anySelected = Object.values(opts).some(Boolean)

  return (
    <div className="p-6 max-w-xl">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <div className="w-8 h-8 rounded-lg flex items-center justify-center"
             style={{ background: 'var(--nc-bg-hover)' }}>
          <ShieldCheck size={16} strokeWidth={1.5} style={{ color: '#6366f1' }} />
        </div>
        <div>
          <h1 className="text-base font-semibold" style={{ color: 'var(--nc-text)' }}>OS Hardening</h1>
          <p className="text-xs" style={{ color: 'var(--nc-text-3)' }}>
            Apply production-grade OS security hardening to this server
          </p>
        </div>
      </div>

      {/* Warning */}
      <div className="alert alert-warn flex items-start gap-2 mb-5">
        <AlertTriangle size={14} className="flex-shrink-0 mt-0.5" />
        <span className="text-xs">
          SSH hardening disables password authentication. Ensure you have an SSH key configured
          before applying. All changes are reversible by editing the drop-in config files.
        </span>
      </div>

      {/* Options */}
      <div className="space-y-3 mb-5">
        {OPTIONS.map(opt => (
          <OptionCard
            key={opt.key}
            opt={opt}
            checked={opts[opt.key as keyof typeof opts]}
            onChange={v => setOpts(o => ({ ...o, [opt.key]: v }))}
          />
        ))}
      </div>

      {/* Apply button */}
      <button
        className="btn btn-primary w-full"
        disabled={!anySelected || hardenMut.isPending}
        onClick={() => { setResult(null); hardenMut.mutate() }}
      >
        {hardenMut.isPending ? 'Applying hardening…' : 'Apply Selected Hardening'}
      </button>

      {/* Results */}
      {result && (
        <div className="card p-4 mt-4 space-y-3">
          {result.applied.length > 0 && (
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-widest mb-2"
                 style={{ color: 'var(--nc-text-3)' }}>Applied</p>
              <ul className="space-y-1">
                {result.applied.map((a, i) => (
                  <li key={i} className="flex items-start gap-2 text-xs" style={{ color: '#10b981' }}>
                    <CheckCircle2 size={12} className="mt-0.5 flex-shrink-0" />
                    {a}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {result.warnings.length > 0 && (
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-widest mb-2"
                 style={{ color: 'var(--nc-text-3)' }}>Warnings</p>
              <ul className="space-y-1">
                {result.warnings.map((w, i) => (
                  <li key={i} className="flex items-start gap-2 text-xs" style={{ color: '#f59e0b' }}>
                    <AlertTriangle size={12} className="mt-0.5 flex-shrink-0" />
                    {w}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
