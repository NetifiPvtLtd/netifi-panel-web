'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { adminApi } from '@/lib/api'
import { Server, Globe, UserPlus, Shield, Check, X, ChevronRight } from 'lucide-react'

const STEPS = [
  { icon: Server,   title: 'Add a Server',   desc: 'Connect your first managed server to start hosting websites.' },
  { icon: Globe,    title: 'Create a Domain', desc: 'Set up your first domain with nginx/Apache and PHP.' },
  { icon: UserPlus, title: 'Invite a User',   desc: 'Invite a domain user with panel access.' },
  { icon: Shield,   title: 'Enable 2FA',      desc: 'Secure your admin account with two-factor authentication.' },
]

interface Props {
  onComplete: () => void
}

export function OnboardingWizard({ onComplete }: Props) {
  const [step, setStep] = useState(0)
  const router = useRouter()

  async function completeOnboarding() {
    try {
      await adminApi.post('/settings/onboarding-complete', {})
    } catch { /* best-effort */ }
    onComplete()
  }

  function goTo(href: string) {
    completeOnboarding()
    router.push(href)
  }

  const destinations = [
    '/admin/servers',
    '/admin/domains',
    '/admin/domains',
    '/admin/settings/totp',
  ]

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ background: 'rgba(0,0,0,0.7)' }}>
      <div className="w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden" style={{ background: 'var(--nc-bg-card)', border: '1px solid var(--nc-border2)' }}>

        {/* Header */}
        <div className="px-6 pt-6 pb-4 flex items-start justify-between">
          <div>
            <h2 className="text-base font-semibold" style={{ color: 'var(--nc-text)' }}>Welcome to Netifi Cloud</h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--nc-text-3)' }}>Complete these steps to get started</p>
          </div>
          <button onClick={completeOnboarding} className="p-1.5 rounded hover:bg-gray-700" style={{ color: 'var(--nc-text-3)' }}>
            <X size={14} />
          </button>
        </div>

        {/* Steps */}
        <div className="px-6 pb-2">
          {STEPS.map((s, i) => {
            const done = i < step
            const active = i === step
            return (
              <div
                key={i}
                className={`flex items-start gap-3 p-3 rounded-lg mb-1.5 cursor-pointer transition-colors ${active ? 'ring-1' : ''}`}
                style={{
                  background: active ? 'var(--nc-bg-hover)' : undefined,
                  ringColor: active ? '#6366f1' : undefined,
                  opacity: i > step + 1 ? 0.4 : 1,
                }}
                onClick={() => active ? goTo(destinations[i]) : (i <= step && setStep(i))}
              >
                <div className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 ${done ? 'bg-green-600' : active ? 'bg-indigo-600' : 'bg-gray-700'}`}>
                  {done ? <Check size={13} className="text-white" /> : <s.icon size={13} className="text-white" />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium" style={{ color: 'var(--nc-text)' }}>{s.title}</p>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--nc-text-3)' }}>{s.desc}</p>
                </div>
                {active && (
                  <ChevronRight size={14} className="flex-shrink-0 mt-1.5" style={{ color: '#6366f1' }} />
                )}
              </div>
            )
          })}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 flex items-center justify-between" style={{ borderTop: '1px solid var(--nc-border)' }}>
          <div className="flex gap-1">
            {STEPS.map((_, i) => (
              <div key={i} className="w-1.5 h-1.5 rounded-full transition-colors"
                style={{ background: i === step ? '#6366f1' : i < step ? '#22c55e' : 'var(--nc-border)' }} />
            ))}
          </div>
          <div className="flex gap-2">
            {step < STEPS.length - 1 && (
              <button
                onClick={() => setStep(s => s + 1)}
                className="px-3 py-1.5 rounded text-xs text-gray-400 hover:text-gray-200"
              >Skip this step</button>
            )}
            <button
              onClick={() => goTo(destinations[step])}
              className="px-4 py-1.5 rounded text-xs font-medium bg-indigo-600 text-white hover:bg-indigo-700"
            >
              {step === STEPS.length - 1 ? 'Finish' : 'Go →'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
