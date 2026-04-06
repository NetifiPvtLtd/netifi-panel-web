'use client'
import { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { adminAuth } from '@/lib/api'

export default function AdminResetPasswordPage() {
  const router = useRouter()
  const params = useSearchParams()
  const token = params.get('token') ?? ''

  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)

  useEffect(() => {
    if (!token) router.replace('/admin/login/forgot')
  }, [token, router])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (password !== confirm) { setError('Passwords do not match'); return }
    if (password.length < 8) { setError('Password must be at least 8 characters'); return }
    setError('')
    setLoading(true)
    try {
      await adminAuth.resetPassword(token, password)
      setDone(true)
    } catch (err: any) {
      setError(err.response?.data?.error ?? 'Reset failed. The link may have expired.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-white">Netifi Cloud</h1>
          <p className="text-gray-400 text-sm mt-1">Administrator Portal</p>
        </div>

        <div className="bg-gray-900 rounded-lg p-8 space-y-5 border border-gray-800">
          {done ? (
            <div className="text-center space-y-3">
              <p className="text-white font-medium">Password updated</p>
              <p className="text-gray-400 text-sm">Your password has been reset successfully.</p>
              <a href="/admin/login" className="block text-brand-400 text-sm hover:underline mt-4">
                Sign in with new password
              </a>
            </div>
          ) : (
            <>
              <div>
                <p className="text-white font-medium mb-1">Choose a new password</p>
              </div>

              {error && (
                <div className="bg-red-950 border border-red-800 text-red-300 text-sm px-3 py-2 rounded">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm text-gray-400 mb-1.5">New password</label>
                  <input
                    type="password"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    required
                    autoFocus
                    minLength={8}
                    className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-brand-500"
                    placeholder="Min. 8 characters"
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-400 mb-1.5">Confirm password</label>
                  <input
                    type="password"
                    value={confirm}
                    onChange={e => setConfirm(e.target.value)}
                    required
                    className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-brand-500"
                    placeholder="••••••••"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading || !password || !confirm}
                  className="w-full bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white rounded px-4 py-2.5 text-sm font-medium transition-colors"
                >
                  {loading ? 'Saving…' : 'Set new password'}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
