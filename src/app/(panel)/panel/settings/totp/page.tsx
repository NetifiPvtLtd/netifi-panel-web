'use client'
import { useState } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import { panelTOTP } from '@/lib/api'
import QRCode from 'qrcode'
import { useEffect, useRef } from 'react'

export default function PanelTOTPPage() {
  const [enrolling, setEnrolling] = useState(false)
  const [otpauth, setOtpauth] = useState('')
  const [secret, setSecret] = useState('')
  const [code, setCode] = useState('')
  const [disableCode, setDisableCode] = useState('')
  const [disabling, setDisabling] = useState(false)
  const [msg, setMsg] = useState('')
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (otpauth && canvasRef.current) {
      QRCode.toCanvas(canvasRef.current, otpauth, { width: 200 })
    }
  }, [otpauth])

  async function handleEnroll() {
    setMsg('')
    try {
      const { data } = await panelTOTP.enroll()
      setOtpauth(data.otpauth)
      setSecret(data.secret)
      setEnrolling(true)
    } catch (err: any) {
      setMsg(err.response?.data?.error ?? 'Failed to start enrollment')
    }
  }

  async function handleConfirm(e: React.FormEvent) {
    e.preventDefault()
    setMsg('')
    try {
      await panelTOTP.confirm(code)
      setMsg('Two-factor authentication enabled.')
      setEnrolling(false)
      setOtpauth('')
      setSecret('')
      setCode('')
    } catch (err: any) {
      setMsg(err.response?.data?.error ?? 'Invalid code')
    }
  }

  async function handleDisable(e: React.FormEvent) {
    e.preventDefault()
    setMsg('')
    try {
      await panelTOTP.disable(disableCode)
      setMsg('Two-factor authentication disabled.')
      setDisabling(false)
      setDisableCode('')
    } catch (err: any) {
      setMsg(err.response?.data?.error ?? 'Invalid code')
    }
  }

  return (
    <div className="p-8 max-w-lg">
      <h1 className="text-xl font-semibold mb-6">Two-Factor Authentication</h1>

      {msg && (
        <div className="mb-4 bg-gray-800 border border-gray-700 text-sm text-gray-200 px-4 py-3 rounded">
          {msg}
        </div>
      )}

      {!enrolling && !disabling && (
        <div className="flex gap-3">
          <button
            onClick={handleEnroll}
            className="bg-indigo-600 hover:bg-indigo-700 text-white text-sm px-4 py-2 rounded"
          >
            Enable 2FA
          </button>
          <button
            onClick={() => setDisabling(true)}
            className="bg-red-900 hover:bg-red-800 text-white text-sm px-4 py-2 rounded"
          >
            Disable 2FA
          </button>
        </div>
      )}

      {enrolling && (
        <div className="bg-gray-900 border border-gray-800 rounded-lg p-6 space-y-4">
          <p className="text-sm text-gray-300">Scan this QR code with your authenticator app, then enter the 6-digit code to confirm.</p>
          <canvas ref={canvasRef} className="rounded" />
          <p className="text-xs text-gray-500 font-mono break-all">Manual key: {secret}</p>
          <form onSubmit={handleConfirm} className="flex gap-2">
            <input
              type="text"
              value={code}
              onChange={e => setCode(e.target.value)}
              maxLength={6}
              placeholder="000000"
              required
              className="flex-1 bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white"
            />
            <button type="submit" className="bg-green-700 hover:bg-green-600 text-white text-sm px-4 py-2 rounded">
              Confirm
            </button>
            <button type="button" onClick={() => setEnrolling(false)} className="text-gray-500 text-sm px-2">
              Cancel
            </button>
          </form>
        </div>
      )}

      {disabling && (
        <div className="bg-gray-900 border border-gray-800 rounded-lg p-6 space-y-4">
          <p className="text-sm text-gray-300">Enter your current authenticator code to disable 2FA.</p>
          <form onSubmit={handleDisable} className="flex gap-2">
            <input
              type="text"
              value={disableCode}
              onChange={e => setDisableCode(e.target.value)}
              maxLength={6}
              placeholder="000000"
              required
              className="flex-1 bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white"
            />
            <button type="submit" className="bg-red-700 hover:bg-red-600 text-white text-sm px-4 py-2 rounded">
              Disable
            </button>
            <button type="button" onClick={() => setDisabling(false)} className="text-gray-500 text-sm px-2">
              Cancel
            </button>
          </form>
        </div>
      )}
    </div>
  )
}
