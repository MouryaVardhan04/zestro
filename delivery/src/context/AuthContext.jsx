import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { SERVICE_ROUTES } from '../config/services'
import { http } from '../services/http'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [token, setToken] = useState(localStorage.getItem('delivery_partner_token') || '')
  const [partner, setPartner] = useState(() => {
    try {
      const raw = localStorage.getItem('delivery_partner_profile')
      return raw ? JSON.parse(raw) : null
    } catch {
      return null
    }
  })

  const [isAuthenticated, setIsAuthenticated] = useState(Boolean(token))

  useEffect(() => {
    setIsAuthenticated(Boolean(token))
  }, [token])

  const login = async ({ identifier, password }) => {
    const response = await http.post(`${SERVICE_ROUTES.partner}/login`, {
      identifier,
      password
    })

    const payload = response?.data || {}
    if (!payload?.success) {
      throw new Error(payload?.message || 'Login failed')
    }

    const nextToken = String(payload?.token || '')
    const nextPartner = payload?.partner || null

    localStorage.setItem('delivery_partner_token', nextToken)
    localStorage.setItem('delivery_partner_profile', JSON.stringify(nextPartner || {}))

    setToken(nextToken)
    setPartner(nextPartner)

    return payload
  }

  const register = async ({
    name,
    email,
    phone,
    password,
    address,
    vehicleType,
    vehicleNumber,
    aadhaarNumber,
    licenseNumber,
    profileImage,
    licenseImage,
    bankDetails
  }) => {
    const response = await http.post(`${SERVICE_ROUTES.partner}/register`, {
      name,
      email,
      phone,
      password,
      address,
      vehicleType,
      vehicleNumber,
      aadhaarNumber,
      licenseNumber,
      profileImage,
      licenseImage,
      bankDetails
    })

    const payload = response?.data || {}
    if (!payload?.success) {
      throw new Error(payload?.message || 'Signup failed')
    }

    const nextToken = String(payload?.token || '')
    const nextPartner = payload?.partner || null

    if (nextToken) {
      localStorage.setItem('delivery_partner_token', nextToken)
      localStorage.setItem('delivery_partner_profile', JSON.stringify(nextPartner || {}))
      setToken(nextToken)
      setPartner(nextPartner)
    }

    return payload
  }

  const toggleOnlineStatus = async (isOnline) => {
    const response = await http.patch(`${SERVICE_ROUTES.partner}/toggle-status`, {
      isOnline
    })

    const payload = response?.data || {}
    if (!payload?.success) {
      throw new Error(payload?.message || 'Unable to toggle availability')
    }

    setPartner((prev) => {
      const next = {
        ...(prev || {}),
        isOnline: Boolean(payload?.data?.isOnline),
        isAvailable: Boolean(payload?.data?.isAvailable)
      }

      localStorage.setItem('delivery_partner_profile', JSON.stringify(next))
      return next
    })

    return payload
  }

  const logout = () => {
    localStorage.removeItem('delivery_partner_token')
    localStorage.removeItem('delivery_partner_profile')
    setToken('')
    setPartner(null)
  }

  const value = useMemo(
    () => ({
      token,
      partner,
      isAuthenticated,
      login,
      register,
      logout,
      toggleOnlineStatus,
      setPartner
    }),
    [token, partner, isAuthenticated]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return context
}
