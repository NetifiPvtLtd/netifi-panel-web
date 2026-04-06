import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { adminAuth } from '@/lib/api'

interface AdminUser {
  id: string
  role: 'root' | 'admin' | 'viewer'
  realm: 'admin'
}

interface AdminAuthState {
  user: AdminUser | null
  token: string | null
  isLoading: boolean
  login: (email: string, password: string) => Promise<void>
  logout: () => Promise<void>
  fetchProfile: () => Promise<void>
  setToken: (token: string) => Promise<void>
}

export const useAdminAuth = create<AdminAuthState>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      isLoading: false,

      login: async (email, password) => {
        set({ isLoading: true })
        try {
          const { data } = await adminAuth.login(email, password)
          localStorage.setItem('admin_token', data.access_token)
          set({ token: data.access_token })
          await get().fetchProfile()
        } finally {
          set({ isLoading: false })
        }
      },

      setToken: async (token) => {
        localStorage.setItem('admin_token', token)
        set({ token })
        await get().fetchProfile()
      },

      logout: async () => {
        try { await adminAuth.logout() } catch {}
        localStorage.removeItem('admin_token')
        set({ user: null, token: null })
      },

      fetchProfile: async () => {
        try {
          const { data } = await adminAuth.profile()
          set({ user: data })
        } catch {
          set({ user: null, token: null })
        }
      },
    }),
    {
      name: 'admin-auth',
      partialize: state => ({ token: state.token }),
    }
  )
)
