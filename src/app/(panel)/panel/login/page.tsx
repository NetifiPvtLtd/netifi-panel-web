'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { usePanelAuth } from '@/stores/panelAuthStore'

export default function PanelLoginPage() {
  const router = useRouter()
  const { login, isLoading } = usePanelAuth()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    try {
      await login(username, password)
      router.replace('/panel')
    } catch (err: any) {
      const msg = err.response?.data?.error
      if (msg === 'domain suspended') {
        setError('This domain is suspended. Contact your hosting provider.')
      } else {
        setError(msg ?? 'Login failed')
      }
    }
  }

  return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-white">Netifi Panel</h1>
          <p className="text-gray-400 text-sm mt-1">Domain User Login</p>
        </div>

        <form onSubmit={handleSubmit} className="bg-gray-900 rounded-lg p-8 space-y-5 border border-gray-800">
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
              className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-brand-500"
              placeholder="user@yourdomain.com"
            />
            <p className="text-xs text-gray-600 mt-1">Format: username@domain.com</p>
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
            disabled={isLoading}
            className="w-full bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white rounded px-4 py-2.5 text-sm font-medium transition-colors"
          >
            {isLoading ? 'Signing in…' : 'Sign in'}
          </button>

          <div className="text-center">
            <a href="/panel/login/forgot" className="text-xs text-gray-500 hover:text-brand-400">
              Forgot password?
            </a>
          </div>
        </form>

        <p className="text-center text-xs text-gray-600 mt-6">
          Administrator?{' '}
          <a href="/admin/login" className="text-brand-500 hover:underline">Admin Portal</a>
        </p>
      </div>
    </div>
  )
}
