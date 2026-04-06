'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { adminAuth } from '@/lib/api'
import { useAdminAuth } from '@/stores/adminAuthStore'

type Step = 'credentials' | 'totp'

export default function AdminLoginPage() {
  const router = useRouter()
  const { setToken } = useAdminAuth()
  const [step, setStep] = useState<Step>('credentials')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [mfaToken, setMfaToken] = useState('')
  const [totpCode, setTotpCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleCredentials(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const { data, status } = await adminAuth.login(email, password)
      if (status === 202 && data.totp_required) {
        setMfaToken(data.mfa_token)
        setStep('totp')
      } else {
        setToken(data.access_token)
        router.replace('/admin')
      }
    } catch (err: any) {
      setError(err.response?.data?.error ?? 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  async function handleTOTP(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const { data } = await adminAuth.totpVerify(mfaToken, totpCode)
      setToken(data.access_token)
      router.replace('/admin')
    } catch (err: any) {
      setError(err.response?.data?.error ?? 'Invalid code')
      setTotpCode('')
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

        {step === 'credentials' ? (
          <form onSubmit={handleCredentials} className="bg-gray-900 rounded-lg p-8 space-y-5 border border-gray-800">
            {error && (
              <div className="bg-red-950 border border-red-800 text-red-300 text-sm px-3 py-2 rounded">
                {error}
              </div>
            )}

            <div>
              <label className="block text-sm text-gray-400 mb-1.5">Email</label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                autoFocus
                className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-brand-500"
                placeholder="admin@example.com"
              />
            </div>

            <div>
              <label className="block text-sm text-gray-400 mb-1.5">Password</label>
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
                className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-brand-500"
                placeholder="••••••••"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white rounded px-4 py-2.5 text-sm font-medium transition-colors"
            >
              {loading ? 'Signing in…' : 'Sign in'}
            </button>

            <div className="text-center">
              <a href="/admin/login/forgot" className="text-xs text-gray-500 hover:text-brand-400">
                Forgot password?
              </a>
            </div>
          </form>
        ) : (
          <form onSubmit={handleTOTP} className="bg-gray-900 rounded-lg p-8 space-y-5 border border-gray-800">
            {error && (
              <div className="bg-red-950 border border-red-800 text-red-300 text-sm px-3 py-2 rounded">
                {error}
              </div>
            )}

            <div className="text-center">
              <div className="text-white font-medium mb-1">Two-factor authentication</div>
              <p className="text-gray-400 text-sm">Enter the 6-digit code from your authenticator app.</p>
            </div>

            <div>
              <label className="block text-sm text-gray-400 mb-1.5">Authenticator code</label>
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]{6}"
                maxLength={6}
                value={totpCode}
                onChange={e => setTotpCode(e.target.value.replace(/\D/g, ''))}
                required
                autoFocus
                className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white text-center tracking-widest placeholder-gray-600 focus:outline-none focus:border-brand-500"
                placeholder="000000"
              />
            </div>

            <button
              type="submit"
              disabled={loading || totpCode.length !== 6}
              className="w-full bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white rounded px-4 py-2.5 text-sm font-medium transition-colors"
            >
              {loading ? 'Verifying…' : 'Verify'}
            </button>

            <button
              type="button"
              onClick={() => { setStep('credentials'); setError(''); setTotpCode('') }}
              className="w-full text-gray-500 hover:text-gray-300 text-sm transition-colors"
            >
              Back to login
            </button>
          </form>
        )}

        <p className="text-center text-xs text-gray-600 mt-6">
          Domain user?{' '}
          <a href="/panel/login" className="text-brand-500 hover:underline">
            Go to Panel
          </a>
        </p>
      </div>
    </div>
  )
}
