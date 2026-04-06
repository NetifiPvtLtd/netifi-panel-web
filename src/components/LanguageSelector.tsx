'use client'

import { useI18n, SUPPORTED_LOCALES, type Locale } from '@/lib/i18n/context'

const FLAGS: Record<string, string> = {
  en: '🇺🇸',
  es: '🇪🇸',
  fr: '🇫🇷',
  de: '🇩🇪',
  pt: '🇧🇷',
  ja: '🇯🇵',
  ar: '🇸🇦',
}

export function LanguageSelector() {
  const { locale, setLocale } = useI18n()

  return (
    <div className="relative flex items-center">
      <span className="pointer-events-none absolute left-2 text-sm leading-none select-none">
        {FLAGS[locale] ?? '🌐'}
      </span>
      <select
        value={locale}
        onChange={e => setLocale(e.target.value as Locale)}
        aria-label="Select language"
        className="
          appearance-none pl-7 pr-1.5 py-1 text-[11px] font-medium rounded
          bg-transparent border border-transparent
          text-[color:var(--nc-text-3)] hover:text-[color:var(--nc-text-2)]
          hover:bg-[color:var(--nc-bg-hover)]
          cursor-pointer outline-none transition-colors
        "
      >
        {SUPPORTED_LOCALES.map(l => (
          <option key={l.code} value={l.code}>
            {FLAGS[l.code]} {l.code.toUpperCase()}
          </option>
        ))}
      </select>
    </div>
  )
}
