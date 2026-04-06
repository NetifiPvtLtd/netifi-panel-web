'use client'
import { useEffect, useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { adminSecurityPolicy } from '@/lib/api'
import { ShieldAlert, AlertTriangle } from 'lucide-react'

interface SecurityPolicy {
  enforce_admin_2fa: boolean
  enforce_panel_2fa: boolean
}

function Toggle({
  checked,
  onChange,
  disabled,
}: {
  checked: boolean
  onChange: (v: boolean) => void
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors disabled:opacity-50 ${
        checked ? 'bg-brand-600' : 'bg-gray-700'
      }`}
    >
      <span
        className={`inline-block h-4 w-4 rounded-full bg-white transition-transform ${
          checked ? 'translate-x-6' : 'translate-x-1'
        }`}
      />
    </button>
  )
}

export default function SecurityPolicyPage() {
  const qc = useQueryClient()
  const { data, isLoading } = useQuery<SecurityPolicy>({
    queryKey: ['admin-security-policy'],
    queryFn: () => adminSecurityPolicy.get().then(r => r.data),
  })

  const [local, setLocal] = useState<SecurityPolicy>({ enforce_admin_2fa: false, enforce_panel_2fa: false })

  useEffect(() => {
    if (data) setLocal(data)
  }, [data])

  const saveMut = useMutation({
    mutationFn: () => adminSecurityPolicy.set(local),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-security-policy'] }),
  })

  const dirty =
    data &&
    (local.enforce_admin_2fa !== data.enforce_admin_2fa ||
      local.enforce_panel_2fa !== data.enforce_panel_2fa)

  return (
    <div className="p-6 max-w-2xl">
      <div className="flex items-center gap-3 mb-6">
        <ShieldAlert size={20} className="text-gray-400" />
        <div>
          <h1 className="text-xl font-semibold text-white">Security Policy</h1>
          <p className="text-gray-500 text-xs mt-0.5">Configure 2FA enforcement for admins and panel users</p>
        </div>
      </div>

      {/* Warning */}
      <div className="flex items-start gap-3 bg-yellow-950/30 border border-yellow-800/50 rounded-lg px-4 py-3 mb-6">
        <AlertTriangle size={15} className="text-yellow-400 mt-0.5 flex-shrink-0" />
        <p className="text-yellow-300 text-xs">
          Enabling 2FA enforcement will lock out any accounts that have not yet set up two-factor
          authentication. Make sure all users have enrolled before enabling.
        </p>
      </div>

      {isLoading ? (
        <p className="text-gray-500 text-sm">Loading…</p>
      ) : (
        <div className="space-y-4">
          {/* Admin 2FA */}
          <div className="bg-gray-900 border border-gray-800 rounded-lg px-5 py-4 flex items-center justify-between">
            <div>
              <p className="text-white text-sm font-medium">Require 2FA for all admins</p>
              <p className="text-gray-500 text-xs mt-1">
                Admin users without TOTP set up will be blocked from logging in.
              </p>
            </div>
            <Toggle
              checked={local.enforce_admin_2fa}
              onChange={v => setLocal(l => ({ ...l, enforce_admin_2fa: v }))}
            />
          </div>

          {/* Panel 2FA */}
          <div className="bg-gray-900 border border-gray-800 rounded-lg px-5 py-4 flex items-center justify-between">
            <div>
              <p className="text-white text-sm font-medium">Require 2FA for all panel users</p>
              <p className="text-gray-500 text-xs mt-1">
                Domain panel users without TOTP set up will be blocked from logging in.
              </p>
            </div>
            <Toggle
              checked={local.enforce_panel_2fa}
              onChange={v => setLocal(l => ({ ...l, enforce_panel_2fa: v }))}
            />
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button
              onClick={() => saveMut.mutate()}
              disabled={!dirty || saveMut.isPending}
              className="bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white text-sm px-4 py-2 rounded transition-colors"
            >
              {saveMut.isPending ? 'Saving…' : 'Save Changes'}
            </button>
            {saveMut.isSuccess && !dirty && (
              <span className="text-green-400 text-xs">Saved.</span>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
