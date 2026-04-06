'use client'
import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import axios from 'axios'

interface InviteInfo {
  domain_name: string
  email?: string
  expires_at: string
}

type State = 'loading' | 'valid' | 'invalid' | 'submitting' | 'success'

export default function InviteAcceptPage() {
  const { token } = useParams<{ token: string }>()
  const router = useRouter()

  const [state, setState] = useState<State>('loading')
  const [info, setInfo] = useState<InviteInfo | null>(null)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    axios.get(`/api/v1/invite/${token}`)
      .then(r => { setInfo(r.data); setState('valid') })
      .catch(() => setState('invalid'))
  }, [token])

  async function handleAccept(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    if (password !== confirm) { setError('Passwords do not match'); return }
    if (password.length < 8) { setError('Password must be at least 8 characters'); return }

    setState('submitting')
    try {
      await axios.post(`/api/v1/invite/${token}/accept`, { username, password })
      setState('success')
    } catch (err: any) {
      setError(err.response?.data?.error ?? 'Failed to create account')
      setState('valid')
    }
  }

  if (state === 'loading') {
    return <CenteredCard><p className="text-gray-400 text-sm">Validating invitation…</p></CenteredCard>
  }

  if (state === 'invalid') {
    return (
      <CenteredCard>
        <div className="text-center">
          <p className="text-2xl mb-2">⛔</p>
          <p className="text-white font-medium mb-1">Invalid or Expired Link</p>
          <p className="text-gray-400 text-sm">This invitation link has expired or already been used.</p>
          <a href="/panel/login" className="block mt-4 text-brand-500 text-sm hover:underline">
            Go to Panel Login
          </a>
        </div>
      </CenteredCard>
    )
  }

  if (state === 'success') {
    return (
      <CenteredCard>
        <div className="text-center">
          <p className="text-3xl mb-3">✓</p>
          <p className="text-white font-medium mb-1">Account Created</p>
          <p className="text-gray-400 text-sm mb-4">
            You can now log in to <strong className="text-white">{info?.domain_name}</strong>.
          </p>
          <button
            onClick={() => router.push('/panel/login')}
            className="bg-brand-600 hover:bg-brand-700 text-white text-sm px-6 py-2 rounded"
          >
            Go to Login
          </button>
        </div>
      </CenteredCard>
    )
  }

  return (
    <CenteredCard>
      <div className="text-center mb-6">
        <h1 className="text-xl font-bold text-white">Create Your Account</h1>
        <p className="text-gray-400 text-sm mt-1">
          You've been invited to manage{' '}
          <span className="text-white font-medium">{info?.domain_name}</span>
        </p>
        {info?.email && (
          <p className="text-gray-500 text-xs mt-1">Invited as: {info.email}</p>
        )}
      </div>

      <form onSubmit={handleAccept} className="space-y-4">
        {error && (
          <div className="bg-red-950 border border-red-800 text-red-300 text-sm px-3 py-2 rounded">
            {error}
          </div>
        )}

        <div>
          <label className="block text-sm text-gray-400 mb-1.5">Username</label>
          <input
            type="text"
            value={username}
            onChange={e => setUsername(e.target.value)}
            required
            autoFocus
            autoComplete="username"
            className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white focus:outline-none focus:border-brand-500"
            placeholder="yourname"
          />
          <p className="text-xs text-gray-600 mt-1">
            You will log in as {username || 'username'}@{info?.domain_name}
          </p>
        </div>

        <div>
          <label className="block text-sm text-gray-400 mb-1.5">Password</label>
          <input
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            required
            autoComplete="new-password"
            className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white focus:outline-none focus:border-brand-500"
            placeholder="Min. 8 characters"
          />
        </div>

        <div>
          <label className="block text-sm text-gray-400 mb-1.5">Confirm Password</label>
          <input
            type="password"
            value={confirm}
            onChange={e => setConfirm(e.target.value)}
            required
            autoComplete="new-password"
            className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white focus:outline-none focus:border-brand-500"
            placeholder="Repeat password"
          />
        </div>

        <button
          type="submit"
          disabled={state === 'submitting'}
          className="w-full bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white rounded px-4 py-2.5 text-sm font-medium transition-colors"
        >
          {state === 'submitting' ? 'Creating account…' : 'Create Account'}
        </button>
      </form>
    </CenteredCard>
  )
}

function CenteredCard({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center">
      <div className="w-full max-w-sm bg-gray-900 border border-gray-800 rounded-lg p-8">
        {children}
      </div>
    </div>
  )
}
