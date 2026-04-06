'use client'
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { panelApi } from '@/lib/api'
import { Mail, Plus, Trash2, Key, Settings, BookOpen, Clock, Inbox } from 'lucide-react'

type MailSettings = {
  enabled: boolean
  catch_all_address: { String: string; Valid: boolean }
  dmarc_policy: string
  hourly_limit_per_addr: number
  hourly_limit_domain: number
  max_message_size_mb: number
  spam_threshold: number
  greylisting_enabled: boolean
}

type MailAccount = {
  id: string
  username: string
  full_address: string
  quota_mb: number
  used_mb: number
  enabled: boolean
  last_login_at: string | null
}

type MailAlias = {
  id: string
  source: string
  destination: string
  enabled: boolean
}

type JournalRule = {
  id: string
  target_address: string
  journal_inbound: boolean
  journal_outbound: boolean
  enabled: boolean
}

const api = {
  getSettings:       () => panelApi.get('/mail/settings').then(r => r.data as MailSettings),
  enableMail:        () => panelApi.post('/mail/enable'),
  disableMail:       () => panelApi.post('/mail/disable'),
  updateSettings:    (d: Partial<MailSettings>) => panelApi.put('/mail/settings', d),
  listAccounts:      () => panelApi.get('/mail/accounts').then(r => r.data as MailAccount[]),
  createAccount:     (d: { username: string; password: string; quota_mb: number }) => panelApi.post('/mail/accounts', d),
  deleteAccount:     (id: string) => panelApi.delete(`/mail/accounts/${id}`),
  changePassword:    (id: string, password: string) => panelApi.post(`/mail/accounts/${id}/password`, { password }),
  listAliases:       () => panelApi.get('/mail/aliases').then(r => r.data as MailAlias[]),
  createAlias:       (d: { source: string; destination: string }) => panelApi.post('/mail/aliases', d),
  deleteAlias:       (id: string) => panelApi.delete(`/mail/aliases/${id}`),
  listJournal:       () => panelApi.get('/mail/journal').then(r => r.data as JournalRule[]),
  createJournal:     (d: object) => panelApi.post('/mail/journal', d),
  deleteJournal:     (id: string) => panelApi.delete(`/mail/journal/${id}`),
}

type Tab = 'accounts' | 'aliases' | 'journal' | 'settings'

export default function MailPage() {
  const qc = useQueryClient()
  const [tab, setTab] = useState<Tab>('accounts')

  const { data: settings, isLoading } = useQuery({ queryKey: ['panel-mail-settings'], queryFn: api.getSettings })
  const { data: accounts = [] } = useQuery({ queryKey: ['panel-mail-accounts'], queryFn: api.listAccounts, enabled: !!settings?.enabled })
  const { data: aliases = [] } = useQuery({ queryKey: ['panel-mail-aliases'], queryFn: api.listAliases, enabled: !!settings?.enabled })
  const { data: journal = [] } = useQuery({ queryKey: ['panel-mail-journal'], queryFn: api.listJournal, enabled: !!settings?.enabled })

  const toggleMail = useMutation({
    mutationFn: () => settings?.enabled ? api.disableMail() : api.enableMail(),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['panel-mail-settings'] }),
  })

  const inv = () => {
    qc.invalidateQueries({ queryKey: ['panel-mail-accounts'] })
    qc.invalidateQueries({ queryKey: ['panel-mail-aliases'] })
    qc.invalidateQueries({ queryKey: ['panel-mail-journal'] })
  }

  if (isLoading) return <div className="p-8 text-gray-400 text-sm">Loading…</div>

  return (
    <div className="p-8 max-w-4xl">
      <div className="mb-6">
        <h1 className="text-xl font-semibold text-gray-100">Mail</h1>
        <p className="text-sm text-gray-400 mt-1">Manage mailboxes, aliases, journaling and mail settings.</p>
      </div>

      {/* Enable / disable */}
      <div className="bg-gray-900 border border-gray-800 rounded-lg p-5 mb-6 flex items-center justify-between">
        <div>
          <div className="text-sm font-medium text-gray-100">Mail System</div>
          <div className="text-xs text-gray-400 mt-0.5">
            {settings?.enabled ? 'Active — IMAP, SMTP and CalDAV/CardDAV ready.' : 'Disabled — enable to create mailboxes.'}
          </div>
        </div>
        <button
          onClick={() => toggleMail.mutate()}
          disabled={toggleMail.isPending}
          className={`px-4 py-1.5 rounded text-xs font-medium transition-colors ${
            settings?.enabled
              ? 'bg-red-900/40 text-red-300 border border-red-800 hover:bg-red-900/60'
              : 'bg-indigo-600 text-white hover:bg-indigo-500'
          }`}
        >
          {toggleMail.isPending ? '…' : settings?.enabled ? 'Disable Mail' : 'Enable Mail'}
        </button>
      </div>

      {!settings?.enabled ? null : (
        <>
          {/* Tabs */}
          <div className="flex gap-1 mb-6 border-b border-gray-800">
            {([
              { id: 'accounts', label: 'Mailboxes',  icon: Mail },
              { id: 'aliases',  label: 'Aliases',    icon: BookOpen },
              { id: 'journal',  label: 'Journaling', icon: Inbox },
              { id: 'settings', label: 'Settings',   icon: Settings },
            ] as const).map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setTab(id)}
                className={`flex items-center gap-2 px-4 py-2.5 text-sm border-b-2 transition-colors -mb-px ${
                  tab === id
                    ? 'border-indigo-500 text-indigo-400'
                    : 'border-transparent text-gray-400 hover:text-gray-200'
                }`}
              >
                <Icon size={14} /> {label}
              </button>
            ))}
          </div>

          {tab === 'accounts' && <AccountsTab accounts={accounts} onMutate={inv} />}
          {tab === 'aliases'  && <AliasesTab  aliases={aliases}   onMutate={inv} />}
          {tab === 'journal'  && <JournalTab  rules={journal}     onMutate={inv} />}
          {tab === 'settings' && <SettingsTab settings={settings} onSave={() => qc.invalidateQueries({ queryKey: ['panel-mail-settings'] })} />}
        </>
      )}
    </div>
  )
}

/* ── Accounts Tab ─────────────────────────────────────────────────────────── */
function AccountsTab({ accounts, onMutate }: { accounts: MailAccount[]; onMutate: () => void }) {
  const [showAdd, setShowAdd] = useState(false)
  const [form, setForm] = useState({ username: '', password: '', quota_mb: 1024 })
  const [err, setErr] = useState('')
  const [pwTarget, setPwTarget] = useState<string | null>(null)
  const [newPw, setNewPw] = useState('')

  const create = useMutation({
    mutationFn: () => api.createAccount(form),
    onSuccess: () => { setShowAdd(false); setForm({ username: '', password: '', quota_mb: 1024 }); onMutate() },
    onError: (e: any) => setErr(e?.response?.data || 'Error'),
  })

  const remove = useMutation({
    mutationFn: (id: string) => api.deleteAccount(id),
    onSuccess: onMutate,
  })

  const changePw = useMutation({
    mutationFn: () => api.changePassword(pwTarget!, newPw),
    onSuccess: () => { setPwTarget(null); setNewPw('') },
  })

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-lg overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-800">
        <span className="text-sm font-medium text-gray-100">Mailboxes</span>
        <button onClick={() => setShowAdd(v => !v)} className="flex items-center gap-1 text-xs text-indigo-400 hover:text-indigo-300">
          <Plus size={13} /> Add Mailbox
        </button>
      </div>

      {showAdd && (
        <div className="p-4 border-b border-gray-800 bg-gray-950/50 grid grid-cols-3 gap-3">
          <div>
            <label className="block text-xs text-gray-400 mb-1">Username</label>
            <input className="w-full bg-gray-900 border border-gray-700 rounded px-3 py-1.5 text-sm text-gray-100 outline-none focus:border-indigo-500"
              placeholder="alice" value={form.username} onChange={e => setForm(f => ({ ...f, username: e.target.value }))} />
          </div>
          <div>
            <label className="block text-xs text-gray-400 mb-1">Password</label>
            <input type="password" className="w-full bg-gray-900 border border-gray-700 rounded px-3 py-1.5 text-sm text-gray-100 outline-none focus:border-indigo-500"
              value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} />
          </div>
          <div>
            <label className="block text-xs text-gray-400 mb-1">Quota (MB)</label>
            <input type="number" className="w-full bg-gray-900 border border-gray-700 rounded px-3 py-1.5 text-sm text-gray-100 outline-none focus:border-indigo-500"
              value={form.quota_mb} onChange={e => setForm(f => ({ ...f, quota_mb: +e.target.value }))} />
          </div>
          {err && <p className="col-span-3 text-xs text-red-400">{err}</p>}
          <div className="col-span-3 flex gap-2">
            <button onClick={() => create.mutate()} disabled={!form.username || !form.password || create.isPending}
              className="px-3 py-1.5 bg-indigo-600 text-white text-xs rounded hover:bg-indigo-500 disabled:opacity-50">
              {create.isPending ? 'Creating…' : 'Create'}
            </button>
            <button onClick={() => setShowAdd(false)} className="px-3 py-1.5 bg-gray-800 text-gray-300 text-xs rounded hover:bg-gray-700">Cancel</button>
          </div>
        </div>
      )}

      {accounts.length === 0 ? (
        <div className="px-4 py-8 text-center text-xs text-gray-500">No mailboxes yet.</div>
      ) : accounts.map(a => (
        <div key={a.id} className="flex items-center gap-3 px-4 py-3 border-b border-gray-800 last:border-0">
          <div className="flex-1 min-w-0">
            <div className="text-sm text-gray-100 font-medium">{a.full_address}</div>
            <div className="text-xs text-gray-500 mt-0.5">
              {a.used_mb.toFixed(0)} / {a.quota_mb} MB used
              {a.last_login_at && ` · Last login ${new Date(a.last_login_at).toLocaleDateString()}`}
            </div>
          </div>
          {pwTarget === a.id ? (
            <div className="flex items-center gap-2">
              <input type="password" placeholder="New password" value={newPw} onChange={e => setNewPw(e.target.value)}
                className="bg-gray-800 border border-gray-700 rounded px-2 py-1 text-xs text-gray-100 outline-none focus:border-indigo-500 w-36" />
              <button onClick={() => changePw.mutate()} disabled={!newPw || changePw.isPending}
                className="px-2 py-1 bg-indigo-600 text-white text-xs rounded hover:bg-indigo-500 disabled:opacity-50">Save</button>
              <button onClick={() => setPwTarget(null)} className="text-xs text-gray-500 hover:text-gray-300">✕</button>
            </div>
          ) : (
            <button onClick={() => setPwTarget(a.id)} className="text-xs text-gray-500 hover:text-indigo-400 px-2 py-1 rounded hover:bg-gray-800">
              <Key size={13} />
            </button>
          )}
          <button onClick={() => remove.mutate(a.id)} className="text-xs text-red-400 hover:text-red-300 px-2 py-1 rounded hover:bg-red-900/20">
            <Trash2 size={13} />
          </button>
        </div>
      ))}
    </div>
  )
}

/* ── Aliases Tab ──────────────────────────────────────────────────────────── */
function AliasesTab({ aliases, onMutate }: { aliases: MailAlias[]; onMutate: () => void }) {
  const [showAdd, setShowAdd] = useState(false)
  const [form, setForm] = useState({ source: '', destination: '' })
  const [err, setErr] = useState('')

  const create = useMutation({
    mutationFn: () => api.createAlias(form),
    onSuccess: () => { setShowAdd(false); setForm({ source: '', destination: '' }); onMutate() },
    onError: (e: any) => setErr(e?.response?.data || 'Error'),
  })

  const remove = useMutation({
    mutationFn: (id: string) => api.deleteAlias(id),
    onSuccess: onMutate,
  })

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-lg overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-800">
        <span className="text-sm font-medium text-gray-100">Aliases</span>
        <button onClick={() => setShowAdd(v => !v)} className="flex items-center gap-1 text-xs text-indigo-400 hover:text-indigo-300">
          <Plus size={13} /> Add Alias
        </button>
      </div>

      {showAdd && (
        <div className="p-4 border-b border-gray-800 bg-gray-950/50 grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-gray-400 mb-1">From (source)</label>
            <input className="w-full bg-gray-900 border border-gray-700 rounded px-3 py-1.5 text-sm text-gray-100 outline-none focus:border-indigo-500"
              placeholder="info or info@example.com" value={form.source} onChange={e => setForm(f => ({ ...f, source: e.target.value }))} />
          </div>
          <div>
            <label className="block text-xs text-gray-400 mb-1">To (destination)</label>
            <input className="w-full bg-gray-900 border border-gray-700 rounded px-3 py-1.5 text-sm text-gray-100 outline-none focus:border-indigo-500"
              placeholder="alice@example.com" value={form.destination} onChange={e => setForm(f => ({ ...f, destination: e.target.value }))} />
          </div>
          {err && <p className="col-span-2 text-xs text-red-400">{err}</p>}
          <div className="col-span-2 flex gap-2">
            <button onClick={() => create.mutate()} disabled={!form.source || !form.destination || create.isPending}
              className="px-3 py-1.5 bg-indigo-600 text-white text-xs rounded hover:bg-indigo-500 disabled:opacity-50">
              {create.isPending ? 'Adding…' : 'Add'}
            </button>
            <button onClick={() => setShowAdd(false)} className="px-3 py-1.5 bg-gray-800 text-gray-300 text-xs rounded hover:bg-gray-700">Cancel</button>
          </div>
        </div>
      )}

      {aliases.length === 0 ? (
        <div className="px-4 py-8 text-center text-xs text-gray-500">No aliases yet.</div>
      ) : aliases.map(a => (
        <div key={a.id} className="flex items-center gap-3 px-4 py-3 border-b border-gray-800 last:border-0">
          <div className="flex-1 min-w-0 font-mono text-sm">
            <span className="text-gray-100">{a.source}</span>
            <span className="text-gray-500 mx-2">→</span>
            <span className="text-gray-400">{a.destination}</span>
          </div>
          <button onClick={() => remove.mutate(a.id)} className="text-xs text-red-400 hover:text-red-300 px-2 py-1 rounded hover:bg-red-900/20">
            <Trash2 size={13} />
          </button>
        </div>
      ))}
    </div>
  )
}

/* ── Journal Tab ──────────────────────────────────────────────────────────── */
function JournalTab({ rules, onMutate }: { rules: JournalRule[]; onMutate: () => void }) {
  const [showAdd, setShowAdd] = useState(false)
  const [form, setForm] = useState({ target_address: '', journal_inbound: true, journal_outbound: true })

  const create = useMutation({
    mutationFn: () => api.createJournal(form),
    onSuccess: () => { setShowAdd(false); setForm({ target_address: '', journal_inbound: true, journal_outbound: true }); onMutate() },
  })

  const remove = useMutation({
    mutationFn: (id: string) => api.deleteJournal(id),
    onSuccess: onMutate,
  })

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-lg overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-800">
        <div>
          <span className="text-sm font-medium text-gray-100">BCC Journaling</span>
          <p className="text-xs text-gray-500 mt-0.5">Blind copies of all inbound/outbound mail sent to a backup address.</p>
        </div>
        <button onClick={() => setShowAdd(v => !v)} className="flex items-center gap-1 text-xs text-indigo-400 hover:text-indigo-300">
          <Plus size={13} /> Add Rule
        </button>
      </div>

      {showAdd && (
        <div className="p-4 border-b border-gray-800 bg-gray-950/50 space-y-3">
          <div>
            <label className="block text-xs text-gray-400 mb-1">Journal target address</label>
            <input className="w-full bg-gray-900 border border-gray-700 rounded px-3 py-1.5 text-sm text-gray-100 outline-none focus:border-indigo-500"
              placeholder="archive@company.com" value={form.target_address}
              onChange={e => setForm(f => ({ ...f, target_address: e.target.value }))} />
          </div>
          <div className="flex gap-6">
            <label className="flex items-center gap-2 text-xs text-gray-300 cursor-pointer">
              <input type="checkbox" checked={form.journal_inbound} onChange={e => setForm(f => ({ ...f, journal_inbound: e.target.checked }))} />
              Journal inbound mail
            </label>
            <label className="flex items-center gap-2 text-xs text-gray-300 cursor-pointer">
              <input type="checkbox" checked={form.journal_outbound} onChange={e => setForm(f => ({ ...f, journal_outbound: e.target.checked }))} />
              Journal outbound mail
            </label>
          </div>
          <div className="flex gap-2">
            <button onClick={() => create.mutate()} disabled={!form.target_address || create.isPending}
              className="px-3 py-1.5 bg-indigo-600 text-white text-xs rounded hover:bg-indigo-500 disabled:opacity-50">
              {create.isPending ? 'Adding…' : 'Add Rule'}
            </button>
            <button onClick={() => setShowAdd(false)} className="px-3 py-1.5 bg-gray-800 text-gray-300 text-xs rounded hover:bg-gray-700">Cancel</button>
          </div>
        </div>
      )}

      {rules.length === 0 ? (
        <div className="px-4 py-8 text-center text-xs text-gray-500">No journal rules configured.</div>
      ) : rules.map(rule => (
        <div key={rule.id} className="flex items-center gap-3 px-4 py-3 border-b border-gray-800 last:border-0">
          <div className="flex-1 min-w-0">
            <div className="text-sm text-gray-100">{rule.target_address}</div>
            <div className="text-xs text-gray-500 mt-0.5">
              {[rule.journal_inbound && 'Inbound', rule.journal_outbound && 'Outbound'].filter(Boolean).join(' + ')}
            </div>
          </div>
          <button onClick={() => remove.mutate(rule.id)} className="text-xs text-red-400 hover:text-red-300 px-2 py-1 rounded hover:bg-red-900/20">
            <Trash2 size={13} />
          </button>
        </div>
      ))}
    </div>
  )
}

/* ── Settings Tab ─────────────────────────────────────────────────────────── */
function SettingsTab({ settings, onSave }: { settings: MailSettings; onSave: () => void }) {
  const [form, setForm] = useState({
    catch_all_address: settings.catch_all_address?.Valid ? settings.catch_all_address.String : '',
    dmarc_policy: settings.dmarc_policy || 'none',
    dmarc_rua: '',
    hourly_limit_per_addr: settings.hourly_limit_per_addr,
    hourly_limit_domain: settings.hourly_limit_domain,
    max_message_size_mb: settings.max_message_size_mb,
    spam_threshold: settings.spam_threshold,
    greylisting_enabled: settings.greylisting_enabled,
  })
  const [saved, setSaved] = useState(false)

  const save = useMutation({
    mutationFn: () => panelApi.put('/mail/settings', form),
    onSuccess: () => { setSaved(true); setTimeout(() => setSaved(false), 2000); onSave() },
  })

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-lg p-5 space-y-5">
      <div className="grid grid-cols-2 gap-5">
        <div>
          <label className="block text-xs text-gray-400 mb-1">Catch-all address</label>
          <input className="w-full bg-gray-950 border border-gray-700 rounded px-3 py-1.5 text-sm text-gray-100 outline-none focus:border-indigo-500"
            placeholder="Leave empty to disable" value={form.catch_all_address}
            onChange={e => setForm(f => ({ ...f, catch_all_address: e.target.value }))} />
          <p className="text-xs text-gray-500 mt-1">Receives mail sent to any unknown address at your domain.</p>
        </div>
        <div>
          <label className="block text-xs text-gray-400 mb-1">DMARC policy</label>
          <select className="w-full bg-gray-950 border border-gray-700 rounded px-3 py-1.5 text-sm text-gray-100 outline-none focus:border-indigo-500"
            value={form.dmarc_policy} onChange={e => setForm(f => ({ ...f, dmarc_policy: e.target.value }))}>
            <option value="none">None (monitor only)</option>
            <option value="quarantine">Quarantine (spam folder)</option>
            <option value="reject">Reject (block)</option>
          </select>
        </div>
        <div>
          <label className="block text-xs text-gray-400 mb-1">Hourly send limit per address</label>
          <input type="number" className="w-full bg-gray-950 border border-gray-700 rounded px-3 py-1.5 text-sm text-gray-100 outline-none focus:border-indigo-500"
            value={form.hourly_limit_per_addr} onChange={e => setForm(f => ({ ...f, hourly_limit_per_addr: +e.target.value }))} />
        </div>
        <div>
          <label className="block text-xs text-gray-400 mb-1">Hourly send limit for entire domain</label>
          <input type="number" className="w-full bg-gray-950 border border-gray-700 rounded px-3 py-1.5 text-sm text-gray-100 outline-none focus:border-indigo-500"
            value={form.hourly_limit_domain} onChange={e => setForm(f => ({ ...f, hourly_limit_domain: +e.target.value }))} />
        </div>
        <div>
          <label className="block text-xs text-gray-400 mb-1">Max message size (MB)</label>
          <input type="number" className="w-full bg-gray-950 border border-gray-700 rounded px-3 py-1.5 text-sm text-gray-100 outline-none focus:border-indigo-500"
            value={form.max_message_size_mb} onChange={e => setForm(f => ({ ...f, max_message_size_mb: +e.target.value }))} />
        </div>
        <div>
          <label className="block text-xs text-gray-400 mb-1">Spam score threshold (0–15)</label>
          <input type="number" step="0.5" className="w-full bg-gray-950 border border-gray-700 rounded px-3 py-1.5 text-sm text-gray-100 outline-none focus:border-indigo-500"
            value={form.spam_threshold} onChange={e => setForm(f => ({ ...f, spam_threshold: +e.target.value }))} />
          <p className="text-xs text-gray-500 mt-1">Messages scoring above this are rejected. rspamd default is 5.0.</p>
        </div>
      </div>

      <label className="flex items-center gap-3 text-sm text-gray-300 cursor-pointer">
        <input type="checkbox" checked={form.greylisting_enabled}
          onChange={e => setForm(f => ({ ...f, greylisting_enabled: e.target.checked }))} />
        <div>
          <div>Greylisting</div>
          <div className="text-xs text-gray-500">Temporarily defer first-time senders. Reduces spam, adds small delay to first delivery.</div>
        </div>
      </label>

      <div className="flex items-center gap-3 pt-2">
        <button onClick={() => save.mutate()} disabled={save.isPending}
          className="px-4 py-2 bg-indigo-600 text-white text-sm rounded hover:bg-indigo-500 disabled:opacity-50">
          {save.isPending ? 'Saving…' : 'Save Settings'}
        </button>
        {saved && <span className="text-xs text-green-400">Saved.</span>}
      </div>
    </div>
  )
}
