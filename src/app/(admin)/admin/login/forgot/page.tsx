'use client'
import { useState } from 'react'
import { adminAuth } from '@/lib/api'

export default function AdminForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    try {
      await adminAuth.forgotPassword(email)
    } finally {
      setLoading(false)
      setSent(true) // always show success to avoid user enumeration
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
          {sent ? (
            <div className="text-center space-y-3">
              <p className="text-white font-medium">Check your inbox</p>
              <p className="text-gray-400 text-sm">
                If an account with that email exists, a reset link has been sent. It expires in 1 hour.
              </p>
              <a href="/admin/login" className="block text-brand-400 text-sm hover:underline mt-4">
                Back to login
              </a>
            </div>
          ) : (
            <>
              <div>
                <p className="text-white font-medium mb-1">Reset your password</p>
                <p className="text-gray-400 text-sm">Enter your admin email address and we'll send a reset link.</p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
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

                <button
                  type="submit"
                  disabled={loading || !email}
                  className="w-full bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white rounded px-4 py-2.5 text-sm font-medium transition-colors"
                >
                  {loading ? 'Sending…' : 'Send reset link'}
                </button>
              </form>

              <div className="text-center">
                <a href="/admin/login" className="text-xs text-gray-500 hover:text-gray-300">
                  Back to login
                </a>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
