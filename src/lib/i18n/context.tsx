'use client'

import { createContext, useContext, useEffect, useState, useCallback, ReactNode } from 'react'

export type Locale = 'en' | 'es' | 'fr' | 'de' | 'pt' | 'ja' | 'ar'

export const SUPPORTED_LOCALES: { code: Locale; name: string; dir: 'ltr' | 'rtl' }[] = [
  { code: 'en', name: 'English',    dir: 'ltr' },
  { code: 'es', name: 'Español',    dir: 'ltr' },
  { code: 'fr', name: 'Français',   dir: 'ltr' },
  { code: 'de', name: 'Deutsch',    dir: 'ltr' },
  { code: 'pt', name: 'Português',  dir: 'ltr' },
  { code: 'ja', name: '日本語',     dir: 'ltr' },
  { code: 'ar', name: 'العربية',    dir: 'rtl' },
]

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Messages = Record<string, any>

interface I18nContextValue {
  locale: Locale
  setLocale: (locale: Locale) => void
  t: (key: string, vars?: Record<string, string | number>) => string
  dir: 'ltr' | 'rtl'
}

const I18nContext = createContext<I18nContextValue>({
  locale: 'en',
  setLocale: () => {},
  t: (k) => k,
  dir: 'ltr',
})

const cache: Partial<Record<Locale, Messages>> = {}

async function loadMessages(locale: Locale): Promise<Messages> {
  if (cache[locale]) return cache[locale]!
  const msgs = await import(`../../locales/${locale}.json`)
  cache[locale] = msgs.default ?? msgs
  return cache[locale]!
}

function get(obj: Messages, path: string): string | undefined {
  const parts = path.split('.')
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let cur: any = obj
  for (const p of parts) {
    if (cur == null || typeof cur !== 'object') return undefined
    cur = cur[p]
  }
  return typeof cur === 'string' ? cur : undefined
}

function interpolate(template: string, vars?: Record<string, string | number>): string {
  if (!vars) return template
  return template.replace(/\{\{(\w+)\}\}/g, (_, k) => String(vars[k] ?? `{{${k}}}`))
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>('en')
  const [messages, setMessages] = useState<Messages>({})

  useEffect(() => {
    const saved = (localStorage.getItem('nc_locale') as Locale) || 'en'
    setLocaleState(saved)
    loadMessages(saved).then(setMessages)
  }, [])

  const setLocale = useCallback((next: Locale) => {
    localStorage.setItem('nc_locale', next)
    setLocaleState(next)
    loadMessages(next).then(setMessages)
    // Update <html> dir attribute for RTL support
    const localeInfo = SUPPORTED_LOCALES.find(l => l.code === next)
    document.documentElement.dir = localeInfo?.dir ?? 'ltr'
    document.documentElement.lang = next
  }, [])

  const t = useCallback((key: string, vars?: Record<string, string | number>): string => {
    const val = get(messages, key)
    if (val === undefined) return key
    return interpolate(val, vars)
  }, [messages])

  const dir = SUPPORTED_LOCALES.find(l => l.code === locale)?.dir ?? 'ltr'

  return (
    <I18nContext.Provider value={{ locale, setLocale, t, dir }}>
      {children}
    </I18nContext.Provider>
  )
}

export function useI18n() {
  return useContext(I18nContext)
}
