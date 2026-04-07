import { createContext, useContext, useMemo, useState } from 'react'
import { SERVICE_ROUTES, ADMIN_ROLES } from '../config/services'
import { http } from '../services/http'

const AuthContext = createContext(null)

const fallbackRoles = [ADMIN_ROLES.SUPER_ADMIN, ADMIN_ROLES.OPS_ADMIN, ADMIN_ROLES.SUPPORT_ADMIN]

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(localStorage.getItem('admin_token') || '')
  const [profile, setProfile] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('admin_profile') || 'null')
    } catch {
      return null
    }
  })

  const login = async ({ email, password }) => {
    const response = await http.post(`${SERVICE_ROUTES.auth}/admin/login`, { email, password })
    const receivedToken = response.data?.token || response.data?.data?.token
    const admin = response.data?.admin || response.data?.data?.admin || {
      email,
      role: ADMIN_ROLES.SUPER_ADMIN,
      allowedRoles: fallbackRoles
    }

    if (!receivedToken) {
      throw new Error(response.data?.message || 'Invalid login response')
    }

    localStorage.setItem('admin_token', receivedToken)
    localStorage.setItem('admin_profile', JSON.stringify(admin))

    setToken(receivedToken)
    setProfile(admin)
  }

  const logout = () => {
    localStorage.removeItem('admin_token')
    localStorage.removeItem('admin_profile')
    setToken('')
    setProfile(null)
  }

  const hasRole = (allowedRoles = []) => {
    if (!allowedRoles.length) return true
    const role = profile?.role
    return allowedRoles.includes(role)
  }

  const value = useMemo(
    () => ({ token, profile, isAuthenticated: Boolean(token), login, logout, hasRole }),
    [token, profile]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider')
  }
  return ctx
}
