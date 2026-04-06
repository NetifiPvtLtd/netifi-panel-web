'use client'
import { useState } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import { adminTOTP } from '@/lib/api'
import { useAdminAuth } from '@/stores/adminAuthStore'
import QRCode from 'qrcode'
import { useEffect, useRef } from 'react'

type Phase = 'idle' | 'enrolling' | 'disabling'

export default function TOTPSettingsPage() {
  const { user } = useAdminAuth()
  const [phase, setPhase] = useState<Phase>('idle')
  const [secret, setSecret] = useState('')
  const [otpauth, setOtpauth] = useState('')
  const [qrDataUrl, setQrDataUrl] = useState('')
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const canvasRef = useRef<HTMLCanvasElement>(null)

  // Generate QR code when otpauth URL is available
  useEffect(() => {
    if (!otpauth) return
    QRCode.toDataURL(otpauth, { width: 200, margin: 1 })
      .then(setQrDataUrl)
      .catch(() => {})
  }, [otpauth])

  async function handleEnroll() {
    setError('')
    try {
      const { data } = await adminTOTP.enroll()
      setSecret(data.secret)
      setOtpauth(data.otpauth)
      setPhase('enrolling')
    } catch (err: any) {
      setError(err.response?.data?.error ?? 'Failed to start enrollment')
    }
  }

  async function handleConfirm(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    try {
      await adminTOTP.confirm(code)
      setSuccess('Two-factor authentication has been enabled.')
      setPhase('idle')
      setCode('')
      setSecret('')
      setOtpauth('')
      setQrDataUrl('')
    } catch (err: any) {
      setError(err.response?.data?.error ?? 'Invalid code — try again')
      setCode('')
    }
  }

  async function handleDisable(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    try {
      await adminTOTP.disable(code)
      setSuccess('Two-factor authentication has been disabled.')
      setPhase('idle')
      setCode('')
    } catch (err: any) {
      setError(err.response?.data?.error ?? 'Invalid code — try again')
      setCode('')
    }
  }

  return (
    <div className="max-w-lg mx-auto py-10 px-4">
      <h1 className="text-xl font-semibold text-white mb-1">Two-Factor Authentication</h1>
      <p className="text-gray-400 text-sm mb-8">
        Protect your account with a TOTP authenticator app (Google Authenticator, Authy, etc.).
      </p>

      {error && (
        <div className="bg-red-950 border border-red-800 text-red-300 text-sm px-3 py-2 rounded mb-4">
          {error}
        </div>
      )}
      {success && (
        <div className="bg-green-950 border border-green-800 text-green-300 text-sm px-3 py-2 rounded mb-4">
          {success}
        </div>
      )}

      {phase === 'idle' && (
        <div className="bg-gray-900 border border-gray-800 rounded-lg p-6 space-y-4">
          <div className="flex gap-3">
            <button
              onClick={handleEnroll}
              className="bg-brand-600 hover:bg-brand-700 text-white text-sm px-4 py-2 rounded transition-colors"
            >
              Enable 2FA
            </button>
            <button
              onClick={() => { setPhase('disabling'); setError(''); setSuccess('') }}
              className="bg-gray-800 hover:bg-gray-700 text-gray-300 text-sm px-4 py-2 rounded transition-colors"
            >
              Disable 2FA
            </button>
          </div>
          <p className="text-xs text-gray-500">
            If 2FA is already enabled, &quot;Enable 2FA&quot; will re-enroll with a new secret.
          </p>
        </div>
      )}

      {phase === 'enrolling' && (
        <div className="bg-gray-900 border border-gray-800 rounded-lg p-6 space-y-5">
          <div>
            <p className="text-sm text-gray-300 mb-3">
              1. Scan this QR code with your authenticator app:
            </p>
            {qrDataUrl ? (
              <img src={qrDataUrl} alt="TOTP QR Code" className="rounded border border-gray-700" width={200} height={200} />
            ) : (
              <div className="w-[200px] h-[200px] bg-gray-800 rounded animate-pulse" />
            )}
          </div>

          <div>
            <p className="text-xs text-gray-500 mb-1">Manual entry key:</p>
            <code className="text-xs text-gray-300 bg-gray-800 px-2 py-1 rounded font-mono break-all">
              {secret}
            </code>
          </div>

          <form onSubmit={handleConfirm} className="space-y-3">
            <p className="text-sm text-gray-300">2. Enter the 6-digit code to confirm:</p>
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]{6}"
              maxLength={6}
              value={code}
              onChange={e => setCode(e.target.value.replace(/\D/g, ''))}
              required
              autoFocus
              placeholder="000000"
              className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white text-center tracking-widest placeholder-gray-600 focus:outline-none focus:border-brand-500"
            />
            <div className="flex gap-3">
              <button
                type="submit"
                disabled={code.length !== 6}
                className="bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white text-sm px-4 py-2 rounded transition-colors"
              >
                Confirm & enable
              </button>
              <button
                type="button"
                onClick={() => { setPhase('idle'); setCode(''); setError('') }}
                className="text-gray-500 hover:text-gray-300 text-sm transition-colors"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {phase === 'disabling' && (
        <div className="bg-gray-900 border border-gray-800 rounded-lg p-6 space-y-4">
          <p className="text-sm text-gray-300">
            Enter your current authenticator code to disable 2FA:
          </p>
          <form onSubmit={handleDisable} className="space-y-3">
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]{6}"
              maxLength={6}
              value={code}
              onChange={e => setCode(e.target.value.replace(/\D/g, ''))}
              required
              autoFocus
              placeholder="000000"
              className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white text-center tracking-widest placeholder-gray-600 focus:outline-none focus:border-brand-500"
            />
            <div className="flex gap-3">
              <button
                type="submit"
                disabled={code.length !== 6}
                className="bg-red-700 hover:bg-red-600 disabled:opacity-50 text-white text-sm px-4 py-2 rounded transition-colors"
              >
                Disable 2FA
              </button>
              <button
                type="button"
                onClick={() => { setPhase('idle'); setCode(''); setError('') }}
                className="text-gray-500 hover:text-gray-300 text-sm transition-colors"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
