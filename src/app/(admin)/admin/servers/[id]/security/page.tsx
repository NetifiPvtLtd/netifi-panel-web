'use client'
import { useState } from 'react'
import { useParams } from 'next/navigation'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { adminSecurity } from '@/lib/api'
import {
  ShieldCheck, ShieldAlert, ShieldX, AlertTriangle, CheckCircle2,
  RefreshCw, Trash2, ChevronDown, ChevronUp, Info,
  Lock, Cpu, Globe, FileWarning, Bug, Fingerprint, Flame,
} from 'lucide-react'

interface Finding {
  id: number
  category: string
  severity: string
  title: string
  detail: string
  remediation: string
  dismissed: boolean
  created_at: string
}

interface Score {
  score: number
  breakdown: Record<string, number>
}

const SEVERITY_ORDER = ['critical', 'high', 'medium', 'low', 'info']

const severityBadge = (s: string) => {
  const map: Record<string, string> = {
    critical: 'badge badge-red',
    high:     'badge badge-red',
    medium:   'badge badge-yellow',
    low:      'badge badge-blue',
    info:     'badge badge-gray',
  }
  return map[s] ?? 'badge badge-gray'
}

const categoryIcon = (cat: string) => {
  const map: Record<string, React.ElementType> = {
    sysctl:        Cpu,
    ssh:           Lock,
    suid:          ShieldAlert,
    open_port:     Globe,
    world_writable: FileWarning,
    malware:       Bug,
    integrity:     Fingerprint,
    cve:           Flame,
  }
  return map[cat] ?? ShieldAlert
}

function ScoreGauge({ score }: { score: number }) {
  const color = score >= 80 ? '#10b981' : score >= 60 ? '#f59e0b' : '#ef4444'
  return (
    <div className="flex flex-col items-center gap-1">
      <div className="relative w-20 h-20">
        <svg viewBox="0 0 36 36" className="w-full h-full -rotate-90">
          <circle cx="18" cy="18" r="15.9" fill="none" stroke="var(--nc-bg-hover)" strokeWidth="3" />
          <circle cx="18" cy="18" r="15.9" fill="none"
            stroke={color} strokeWidth="3"
            strokeDasharray={`${score} ${100 - score}`}
            strokeLinecap="round"
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-lg font-bold" style={{ color }}>{score}</span>
        </div>
      </div>
      <span className="text-[10px] font-medium" style={{ color: 'var(--nc-text-3)' }}>Security Score</span>
    </div>
  )
}

function FindingRow({ f, onDismiss }: { f: Finding; onDismiss: (id: number) => void }) {
  const [open, setOpen] = useState(false)
  const Icon = categoryIcon(f.category)

  return (
    <div className="border-b last:border-0" style={{ borderColor: 'var(--nc-border)' }}>
      <button
        className="w-full flex items-center gap-3 px-4 py-3 text-left transition-colors"
        style={{ background: open ? 'var(--nc-bg-hover)' : undefined }}
        onClick={() => setOpen(o => !o)}
      >
        <Icon size={14} strokeWidth={1.5} style={{ color: 'var(--nc-text-3)', flexShrink: 0 }} />
        <div className="flex-1 min-w-0">
          <p className="text-xs font-medium truncate" style={{ color: 'var(--nc-text)' }}>{f.title}</p>
        </div>
        <span className={severityBadge(f.severity)}>{f.severity}</span>
        {open ? <ChevronUp size={13} style={{ color: 'var(--nc-text-3)' }} />
               : <ChevronDown size={13} style={{ color: 'var(--nc-text-3)' }} />}
      </button>

      {open && (
        <div className="px-4 pb-4 pt-1 space-y-2" style={{ background: 'var(--nc-bg-hover)' }}>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-widest mb-0.5"
               style={{ color: 'var(--nc-text-3)' }}>Detail</p>
            <p className="text-xs font-mono" style={{ color: 'var(--nc-text)' }}>{f.detail}</p>
          </div>
          {f.remediation && (
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-widest mb-0.5"
                 style={{ color: 'var(--nc-text-3)' }}>Remediation</p>
              <p className="text-xs" style={{ color: 'var(--nc-text-2)' }}>{f.remediation}</p>
            </div>
          )}
          <button
            className="btn btn-sm btn-secondary flex items-center gap-1.5 mt-2"
            onClick={e => { e.stopPropagation(); onDismiss(f.id) }}
          >
            <CheckCircle2 size={12} /> Acknowledge
          </button>
        </div>
      )}
    </div>
  )
}

export default function SecurityPage() {
  const { id: serverId } = useParams<{ id: string }>()
  const qc = useQueryClient()
  const [tab, setTab] = useState<'findings' | 'cve' | 'score'>('findings')
  const [scanOpts, setScanOpts] = useState({
    run_malware: false, run_rkhunter: false, run_aide: false,
    scan_path: '/var/www',
  })
  const [scanning, setScanning] = useState(false)

  const { data: findings = [], isLoading: fLoading, refetch: refetchFindings } = useQuery<Finding[]>({
    queryKey: ['security-findings', serverId],
    queryFn: () => adminSecurity.listFindings(serverId).then((r: any) => r.data ?? []),
    refetchInterval: 60_000,
  })

  const { data: cves = [], isLoading: cveLoading } = useQuery<any[]>({
    queryKey: ['security-cve', serverId],
    queryFn: () => adminSecurity.listCVEs(serverId).then((r: any) => r.data ?? []),
    refetchInterval: 60_000,
  })

  const { data: scoreData, refetch: refetchScore } = useQuery<Score>({
    queryKey: ['security-score', serverId],
    queryFn: () => adminSecurity.getScore(serverId).then((r: any) => r.data),
    staleTime: 5 * 60_000,
  })

  const auditMut = useMutation({
    mutationFn: () => adminSecurity.triggerAudit(serverId, scanOpts),
    onMutate: () => setScanning(true),
    onSettled: () => {
      setScanning(false)
      setTimeout(() => {
        refetchFindings()
        refetchScore()
        qc.invalidateQueries({ queryKey: ['security-cve', serverId] })
      }, 2000)
    },
  })

  const computeScore = useMutation({
    mutationFn: () => adminSecurity.computeScore(serverId),
    onSuccess: () => refetchScore(),
  })

  const dismissFinding = useMutation({
    mutationFn: (id: number) => adminSecurity.dismissFinding(serverId, id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['security-findings', serverId] }),
  })

  const clearFindings = useMutation({
    mutationFn: () => adminSecurity.clearFindings(serverId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['security-findings', serverId] }),
  })

  const criticalCount = findings.filter(f => f.severity === 'critical').length
  const highCount     = findings.filter(f => f.severity === 'high').length

  const tabs = [
    { id: 'findings', label: `Findings${findings.length > 0 ? ` (${findings.length})` : ''}` },
    { id: 'cve',      label: `CVEs${cves.length > 0 ? ` (${cves.length})` : ''}` },
    { id: 'score',    label: 'Score' },
  ] as const

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center"
               style={{ background: 'var(--nc-bg-hover)' }}>
            <ShieldCheck size={16} strokeWidth={1.5} style={{ color: '#6366f1' }} />
          </div>
          <div>
            <h1 className="text-base font-semibold" style={{ color: 'var(--nc-text)' }}>Security Audit</h1>
            <p className="text-xs" style={{ color: 'var(--nc-text-3)' }}>
              Scan server for vulnerabilities, CVEs, and misconfigurations
            </p>
          </div>
        </div>

        {/* Quick stats */}
        <div className="flex items-center gap-3">
          {criticalCount > 0 && (
            <span className="badge badge-red flex items-center gap-1">
              <ShieldX size={11} /> {criticalCount} critical
            </span>
          )}
          {highCount > 0 && (
            <span className="badge badge-yellow flex items-center gap-1">
              <AlertTriangle size={11} /> {highCount} high
            </span>
          )}
        </div>
      </div>

      {/* Scan controls */}
      <div className="card p-4 mb-4">
        <p className="text-[10px] font-semibold uppercase tracking-widest mb-3"
           style={{ color: 'var(--nc-text-3)' }}>Run Security Scan</p>
        <div className="grid grid-cols-2 gap-3 mb-3">
          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: 'var(--nc-text-3)' }}>Scan Path</label>
            <input className="input text-xs"
              value={scanOpts.scan_path}
              onChange={e => setScanOpts(o => ({ ...o, scan_path: e.target.value }))}
              placeholder="/var/www"
            />
          </div>
          <div className="flex flex-col gap-2 pt-5">
            {[
              { key: 'run_malware',  label: 'ClamAV / Maldet' },
              { key: 'run_rkhunter', label: 'rkhunter' },
              { key: 'run_aide',     label: 'AIDE integrity' },
            ].map(opt => (
              <label key={opt.key} className="flex items-center gap-2 text-xs cursor-pointer"
                     style={{ color: 'var(--nc-text-2)' }}>
                <input
                  type="checkbox"
                  checked={scanOpts[opt.key as keyof typeof scanOpts] as boolean}
                  onChange={e => setScanOpts(o => ({ ...o, [opt.key]: e.target.checked }))}
                  className="rounded"
                />
                {opt.label}
              </label>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            className="btn btn-primary btn-sm flex items-center gap-1.5"
            disabled={auditMut.isPending || scanning}
            onClick={() => auditMut.mutate()}
          >
            <RefreshCw size={12} className={scanning ? 'animate-spin' : ''} />
            {scanning ? 'Scanning…' : 'Run Audit'}
          </button>
          {scanning && (
            <p className="text-xs" style={{ color: 'var(--nc-text-3)' }}>
              Audit queued — results will appear automatically
            </p>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-0.5 mb-4 p-1 rounded-lg" style={{ background: 'var(--nc-bg-hover)' }}>
        {tabs.map(t => (
          <button
            key={t.id}
            className="flex-1 py-1.5 px-3 rounded-md text-xs font-medium transition-colors"
            style={tab === t.id
              ? { background: 'var(--nc-bg-card)', color: '#6366f1' }
              : { color: 'var(--nc-text-3)' }
            }
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Findings tab */}
      {tab === 'findings' && (
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between px-4 py-2"
               style={{ borderBottom: '1px solid var(--nc-border)' }}>
            <p className="text-xs" style={{ color: 'var(--nc-text-3)' }}>
              {findings.length} open finding{findings.length !== 1 ? 's' : ''}
            </p>
            {findings.length > 0 && (
              <button
                className="btn btn-xs btn-ghost flex items-center gap-1"
                onClick={() => clearFindings.mutate()}
              >
                <Trash2 size={11} /> Clear all
              </button>
            )}
          </div>
          {fLoading ? (
            <div className="p-6 text-center text-xs" style={{ color: 'var(--nc-text-3)' }}>Loading…</div>
          ) : findings.length === 0 ? (
            <div className="p-8 text-center">
              <ShieldCheck size={24} className="mx-auto mb-2" style={{ color: '#10b981' }} />
              <p className="text-sm font-medium" style={{ color: 'var(--nc-text)' }}>No open findings</p>
              <p className="text-xs mt-1" style={{ color: 'var(--nc-text-3)' }}>Run an audit to check for issues</p>
            </div>
          ) : (
            SEVERITY_ORDER.flatMap(sev =>
              findings.filter(f => f.severity === sev).map(f => (
                <FindingRow key={f.id} f={f} onDismiss={id => dismissFinding.mutate(id)} />
              ))
            )
          )}
        </div>
      )}

      {/* CVE tab */}
      {tab === 'cve' && (
        <div className="card overflow-hidden">
          <div className="px-4 py-2" style={{ borderBottom: '1px solid var(--nc-border)' }}>
            <p className="text-xs" style={{ color: 'var(--nc-text-3)' }}>
              {cves.length} CVE{cves.length !== 1 ? 's' : ''} detected
            </p>
          </div>
          {cveLoading ? (
            <div className="p-6 text-center text-xs" style={{ color: 'var(--nc-text-3)' }}>Loading…</div>
          ) : cves.length === 0 ? (
            <div className="p-8 text-center">
              <ShieldCheck size={24} className="mx-auto mb-2" style={{ color: '#10b981' }} />
              <p className="text-sm font-medium" style={{ color: 'var(--nc-text)' }}>No CVEs found</p>
              <p className="text-xs mt-1" style={{ color: 'var(--nc-text-3)' }}>Run an audit with CVE scan enabled</p>
            </div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>CVE ID</th>
                  <th>Package</th>
                  <th>Version</th>
                  <th>Fixed In</th>
                  <th>CVSS</th>
                  <th>Severity</th>
                </tr>
              </thead>
              <tbody>
                {cves.map((c: any) => (
                  <tr key={c.id}>
                    <td className="font-mono text-xs">{c.cve_id}</td>
                    <td className="text-xs">{c.package_name}</td>
                    <td className="font-mono text-xs">{c.installed_ver}</td>
                    <td className="font-mono text-xs" style={{ color: '#10b981' }}>{c.fixed_ver || '—'}</td>
                    <td className="font-mono text-xs">{c.cvss_score ?? '—'}</td>
                    <td><span className={severityBadge(c.severity)}>{c.severity}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Score tab */}
      {tab === 'score' && (
        <div className="space-y-4">
          <div className="card p-5 flex items-center gap-6">
            <ScoreGauge score={scoreData?.score ?? 0} />
            <div className="flex-1">
              <p className="text-sm font-semibold mb-1" style={{ color: 'var(--nc-text)' }}>
                {scoreData?.score !== undefined
                  ? scoreData.score >= 80 ? 'Good' : scoreData.score >= 60 ? 'Needs Attention' : 'Critical Issues'
                  : 'Not computed yet'}
              </p>
              <p className="text-xs mb-3" style={{ color: 'var(--nc-text-3)' }}>
                Score is calculated from open security findings weighted by severity.
              </p>
              <button
                className="btn btn-sm btn-primary"
                disabled={computeScore.isPending}
                onClick={() => computeScore.mutate()}
              >
                {computeScore.isPending ? 'Computing…' : 'Recompute Score'}
              </button>
            </div>
          </div>

          {scoreData?.breakdown && Object.keys(scoreData.breakdown).length > 0 && (
            <div className="card p-4">
              <p className="text-[10px] font-semibold uppercase tracking-widest mb-3"
                 style={{ color: 'var(--nc-text-3)' }}>Score Breakdown</p>
              <div className="space-y-2">
                {Object.entries(scoreData.breakdown).map(([cat, val]) => (
                  <div key={cat} className="flex items-center gap-3">
                    <span className="text-xs w-24 capitalize" style={{ color: 'var(--nc-text-3)' }}>
                      {cat.replace('_', ' ')}
                    </span>
                    <div className="flex-1 h-1.5 rounded-full" style={{ background: 'var(--nc-bg-hover)' }}>
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${val}%`,
                          background: val >= 80 ? '#10b981' : val >= 60 ? '#f59e0b' : '#ef4444',
                        }}
                      />
                    </div>
                    <span className="text-xs font-mono w-8 text-right"
                          style={{ color: 'var(--nc-text-2)' }}>{val}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
