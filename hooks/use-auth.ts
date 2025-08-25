'use client'

import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { apiClient, User } from '@/lib/api'

interface AuthState {
  user: User | null
  token: string | null
  loading: boolean
  setUser: (user: User | null) => void
  setToken: (token: string | null) => void
  setLoading: (loading: boolean) => void
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>
  register: (userData: any) => Promise<{ success: boolean; error?: string }>
  logout: () => Promise<void>
  checkAuth: () => Promise<void>
}

export const useAuth = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      loading: true,

      setUser: (user) => set({ user }),
      setToken: (token) => set({ token }),
      setLoading: (loading) => set({ loading }),

      login: async (email, password) => {
        set({ loading: true })
        
        try {
          const response = await apiClient.login(email, password)
          
          if (response.success && response.data) {
            const { user, token } = response.data
            apiClient.setToken(token)
            set({ user, token, loading: false })
            return { success: true }
          } else {
            set({ loading: false })
            return { success: false, error: response.error }
          }
        } catch (error) {
          set({ loading: false })
          return { 
            success: false, 
            error: error instanceof Error ? error.message : 'Login failed' 
          }
        }
      },

      register: async (userData) => {
        set({ loading: true })
        
        try {
          const response = await apiClient.register(userData)
          
          if (response.success && response.data) {
            const { user, token } = response.data
            apiClient.setToken(token)
            set({ user, token, loading: false })
            return { success: true }
          } else {
            set({ loading: false })
            return { success: false, error: response.error }
          }
        } catch (error) {
          set({ loading: false })
          return { 
            success: false, 
            error: error instanceof Error ? error.message : 'Registration failed' 
          }
        }
      },

      logout: async () => {
        try {
          await apiClient.logout()
        } catch (error) {
          console.error('Logout error:', error)
        } finally {
          apiClient.clearToken()
          set({ user: null, token: null, loading: false })
        }
      },

      checkAuth: async () => {
        const { token } = get()
        
        if (!token) {
          set({ loading: false })
          return
        }

        try {
          apiClient.setToken(token)
          const response = await apiClient.getProfile()
          
          if (response.success && response.data) {
            set({ user: response.data, loading: false })
          } else {
            // Token is invalid, clear it
            apiClient.clearToken()
            set({ user: null, token: null, loading: false })
          }
        } catch (error) {
          console.error('Auth check error:', error)
          apiClient.clearToken()
          set({ user: null, token: null, loading: false })
        }
      },
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({ 
        token: state.token,
        user: state.user 
      }),
    }
  )
)