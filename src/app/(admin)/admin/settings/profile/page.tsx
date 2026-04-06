'use client'
import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { adminAuth } from '@/lib/api'
import { Eye, EyeOff, UserCog } from 'lucide-react'
import { useAdminAuth } from '@/stores/adminAuthStore'

export default function ProfilePage() {
  const { user } = useAdminAuth()
  const initials = ((user as any)?.username?.[0] ?? 'A').toUpperCase()

  const [displayName, setDisplayName] = useState((user as any)?.username ?? '')
  const [avatar, setAvatar]           = useState<string | null>(null)
  const [nameSuccess, setNameSuccess] = useState(false)

  const [form, setForm]       = useState({ current: '', next: '', confirm: '' })
  const [show, setShow]       = useState({ current: false, next: false })
  const [pwSuccess, setPwSuccess] = useState(false)

  const pwMut = useMutation({
    mutationFn: () => adminAuth.changePassword(form.current, form.next),
    onSuccess: () => {
      setPwSuccess(true)
      setForm({ current: '', next: '', confirm: '' })
    },
  })

  const pwValid = form.current && form.next.length >= 8 && form.next === form.confirm

  return (
    <div className="p-6 max-w-lg">
      {/* Page header */}
      <div className="flex items-center gap-3 mb-6">
        <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: 'var(--nc-bg-hover)' }}>
          <UserCog size={16} strokeWidth={1.5} style={{ color: '#6366f1' }} />
        </div>
        <div>
          <h1 className="text-base font-semibold" style={{ color: 'var(--nc-text)' }}>Profile</h1>
          <p className="text-xs" style={{ color: 'var(--nc-text-3)' }}>Manage your account information and password</p>
        </div>
      </div>

      {/* ── Account info ─────────────────────────────── */}
      <div className="card p-5 mb-4">
        <p className="text-[10px] font-semibold uppercase tracking-widest mb-4" style={{ color: 'var(--nc-text-3)' }}>
          Account Info
        </p>

        {/* Avatar */}
        <div className="flex items-center gap-4 mb-5">
          <div className="relative flex-shrink-0">
            {avatar ? (
              <img src={avatar} alt="avatar" className="w-14 h-14 rounded-full object-cover" />
            ) : (
              <div className="w-14 h-14 rounded-full bg-indigo-600 flex items-center justify-center text-xl text-white font-semibold select-none">
                {initials}
              </div>
            )}
            {/* Upload trigger */}
            <label
              className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full flex items-center justify-center cursor-pointer transition-colors"
              style={{ background: '#4f46e5' }}
              onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = '#6366f1' }}
              onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = '#4f46e5' }}
              title="Upload avatar"
            >
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={e => {
                  const file = e.target.files?.[0]
                  if (!file) return
                  const reader = new FileReader()
                  reader.onload = ev => setAvatar(ev.target?.result as string)
                  reader.readAsDataURL(file)
                }}
              />
              <span className="text-white text-[11px] font-bold leading-none">+</span>
            </label>
          </div>
          <div>
            <p className="text-sm font-medium" style={{ color: 'var(--nc-text)' }}>{displayName || 'Admin'}</p>
            <p className="text-xs capitalize" style={{ color: 'var(--nc-text-3)' }}>{(user as any)?.role ?? 'admin'}</p>
            <p className="text-[10px] mt-0.5" style={{ color: 'var(--nc-text-3)' }}>Click + to change avatar</p>
          </div>
        </div>

        {/* Display name */}
        <div>
          <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--nc-text-3)' }}>Display Name</label>
          <div className="flex gap-2">
            <input
              className="input flex-1"
              value={displayName}
              onChange={e => { setDisplayName(e.target.value); setNameSuccess(false) }}
              placeholder="Your display name"
            />
            <button
              className="btn btn-primary btn-sm"
              onClick={() => setNameSuccess(true)}
            >
              Save
            </button>
          </div>
          {nameSuccess && (
            <p className="text-xs mt-1.5" style={{ color: '#10b981' }}>Name updated.</p>
          )}
        </div>
      </div>

      {/* ── Change password ───────────────────────────── */}
      <div className="card p-5">
        <p className="text-[10px] font-semibold uppercase tracking-widest mb-4" style={{ color: 'var(--nc-text-3)' }}>
          Change Password
        </p>

        {pwSuccess && <div className="alert alert-success mb-4">Password updated successfully.</div>}
        {pwMut.isError && <div className="alert alert-danger mb-4">Failed. Check your current password.</div>}

        <div className="space-y-3">
          {/* Current password */}
          <div>
            <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--nc-text-3)' }}>Current Password</label>
            <div className="relative">
              <input
                type={show.current ? 'text' : 'password'}
                className="input pr-9"
                value={form.current}
                onChange={e => setForm(p => ({ ...p, current: e.target.value }))}
                placeholder="••••••••"
              />
              <button type="button" className="absolute right-2.5 top-1/2 -translate-y-1/2"
                      style={{ color: 'var(--nc-text-3)' }}
                      onClick={() => setShow(p => ({ ...p, current: !p.current }))}>
                {show.current ? <EyeOff size={14} /> : <Eye size={14} />}
              </button>
            </div>
          </div>

          {/* New password */}
          <div>
            <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--nc-text-3)' }}>New Password</label>
            <div className="relative">
              <input
                type={show.next ? 'text' : 'password'}
                className="input pr-9"
                value={form.next}
                onChange={e => setForm(p => ({ ...p, next: e.target.value }))}
                placeholder="Min. 8 characters"
              />
              <button type="button" className="absolute right-2.5 top-1/2 -translate-y-1/2"
                      style={{ color: 'var(--nc-text-3)' }}
                      onClick={() => setShow(p => ({ ...p, next: !p.next }))}>
                {show.next ? <EyeOff size={14} /> : <Eye size={14} />}
              </button>
            </div>
            {form.next && form.next.length < 8 && (
              <p className="text-xs mt-1" style={{ color: '#d97706' }}>Minimum 8 characters</p>
            )}
          </div>

          {/* Confirm */}
          <div>
            <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--nc-text-3)' }}>Confirm New Password</label>
            <input
              type="password"
              className="input"
              value={form.confirm}
              onChange={e => setForm(p => ({ ...p, confirm: e.target.value }))}
              placeholder="Repeat new password"
            />
            {form.confirm && form.next !== form.confirm && (
              <p className="text-xs mt-1" style={{ color: '#dc2626' }}>Passwords do not match</p>
            )}
          </div>

          <button
            className="btn btn-primary btn-sm w-full"
            disabled={!pwValid || pwMut.isPending}
            onClick={() => { setPwSuccess(false); pwMut.mutate() }}
          >
            {pwMut.isPending ? 'Updating…' : 'Update Password'}
          </button>
        </div>
      </div>
    </div>
  )
}
