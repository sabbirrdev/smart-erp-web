/**
 * JWT Authentication Store
 * Manages JWT token lifecycle, login/logout, and authenticated user session.
 * This is separate from the legacy authStore (which handles role/user management).
 */
import { AuthResponseModel } from '../types/auth'

const TOKEN_KEY = 'msr_auth_token'
const USER_KEY  = 'msr_auth_user'

export interface JwtSession {
  token:           string
  userId:          number
  username:        string
  displayName:     string
  userTypeId?:     number
  userTypeName?:   string
  menuPermissions: string[]
}

type Listener = () => void
const listeners = new Set<Listener>()

function notify() {
  listeners.forEach(fn => fn())
}

export const jwtAuthStore = {
  subscribe: (fn: Listener) => {
    listeners.add(fn)
    return () => { listeners.delete(fn) }
  },

  login: (res: AuthResponseModel): void => {
    const token = res.token || res.accessToken || ''
    localStorage.setItem(TOKEN_KEY, token)
    localStorage.setItem(USER_KEY, JSON.stringify({
      token,
      userId:          res.userId ?? 0,
      username:        res.username ?? '',
      displayName:     res.displayName ?? 'User',
      userTypeId:      res.userTypeId ?? 2,
      userTypeName:    res.userTypeName ?? 'STAFF',
      menuPermissions: res.menuPermissions ?? []
    }))
    notify()
  },

  logout: (): void => {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
    notify()
  },

  isAuthenticated: (): boolean => {
    const token = localStorage.getItem(TOKEN_KEY)
    if (!token) return false
    // Basic JWT expiry check (decode payload)
    try {
      const payload = JSON.parse(atob(token.split('.')[1]))
      if (payload.exp && Date.now() / 1000 > payload.exp) {
        // Token expired — clean up
        localStorage.removeItem(TOKEN_KEY)
        localStorage.removeItem(USER_KEY)
        return false
      }
    } catch { /* ignore decode errors */ }
    return true
  },

  getToken: (): string | null => localStorage.getItem(TOKEN_KEY),

  getSession: (): JwtSession | null => {
    try {
      const raw = localStorage.getItem(USER_KEY)
      if (!raw) return null
      return JSON.parse(raw) as JwtSession
    } catch { return null }
  }
}
