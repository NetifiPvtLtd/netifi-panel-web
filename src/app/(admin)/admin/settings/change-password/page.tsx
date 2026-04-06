'use client'
import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { adminAuth } from '@/lib/api'
import { Eye, EyeOff, KeyRound } from 'lucide-react'

export default function ChangePasswordPage() {
  const [form, setForm] = useState({ current: '', next: '', confirm: '' })
  const [show, setShow] = useState({ current: false, next: false })
  const [success, setSuccess] = useState(false)

  const mut = useMutation({
    mutationFn: () => adminAuth.changePassword(form.current, form.next),
    onSuccess: () => {
      setSuccess(true)
      setForm({ current: '', next: '', confirm: '' })
    },
  })

  const valid = form.current && form.next.length >= 8 && form.next === form.confirm

  return (
    <div className="p-6 max-w-md">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: 'var(--nc-bg-hover)' }}>
          <KeyRound size={16} strokeWidth={1.5} style={{ color: '#6366f1' }} />
        </div>
        <div>
          <h1 className="text-base font-semibold" style={{ color: 'var(--nc-text)' }}>Change Password</h1>
          <p className="text-xs" style={{ color: 'var(--nc-text-3)' }}>Update your admin account password</p>
        </div>
      </div>

      {success && (
        <div className="alert alert-success mb-4">Password updated successfully.</div>
      )}
      {mut.isError && (
        <div className="alert alert-danger mb-4">Failed to update password. Check your current password.</div>
      )}

      <div className="card p-5 space-y-4">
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
          className="btn btn-primary btn-sm w-full mt-2"
          disabled={!valid || mut.isPending}
          onClick={() => { setSuccess(false); mut.mutate() }}
        >
          {mut.isPending ? 'Updating…' : 'Update Password'}
        </button>
      </div>
    </div>
  )
}
