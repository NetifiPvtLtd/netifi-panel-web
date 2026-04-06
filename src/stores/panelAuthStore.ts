import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { panelAuth } from '@/lib/api'

interface DomainUser {
  id: string
  username: string
  domain_id: string
  realm: 'panel'
  permissions: {
    can_manage_files: boolean
    can_manage_databases: boolean
    can_manage_dns: boolean
    can_manage_ssl: boolean
    can_manage_subdomains: boolean
    can_manage_cron: boolean
    can_manage_backups: boolean
    can_view_logs: boolean
  }
}

interface PanelAuthState {
  user: DomainUser | null
  token: string | null
  isLoading: boolean
  login: (username: string, password: string) => Promise<void>
  logout: () => Promise<void>
  fetchProfile: () => Promise<void>
}

export const usePanelAuth = create<PanelAuthState>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      isLoading: false,

      login: async (username, password) => {
        set({ isLoading: true })
        try {
          const { data } = await panelAuth.login(username, password)
          localStorage.setItem('panel_token', data.access_token)
          set({ token: data.access_token })
          await get().fetchProfile()
        } finally {
          set({ isLoading: false })
        }
      },

      logout: async () => {
        try { await panelAuth.logout() } catch {}
        localStorage.removeItem('panel_token')
        set({ user: null, token: null })
      },

      fetchProfile: async () => {
        try {
          const { data } = await panelAuth.profile()
          set({ user: data })
        } catch {
          set({ user: null, token: null })
        }
      },
    }),
    {
      name: 'panel-auth',
      partialize: state => ({ token: state.token }),
    }
  )
)
