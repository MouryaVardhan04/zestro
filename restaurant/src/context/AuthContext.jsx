import { createContext, useContext, useMemo, useState } from 'react'
import { SERVICE_ROUTES } from '../config/services'
import { http } from '../services/http'

const AuthContext = createContext(null)

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(localStorage.getItem('restaurant_token') || '')
  const [profile, setProfile] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('restaurant_profile') || 'null')
    } catch {
      return null
    }
  })

  const storeSession = (receivedToken, restaurant) => {
    localStorage.setItem('restaurant_token', receivedToken)
    localStorage.setItem('restaurant_profile', JSON.stringify(restaurant))
    setToken(receivedToken)
    setProfile(restaurant)
  }

  const login = async ({ identifier, password }) => {
    const response = await http.post(`${SERVICE_ROUTES.auth}/restaurant/login`, { identifier, password })
    const receivedToken = response.data?.token || response.data?.data?.token
    const restaurant = response.data?.restaurant || response.data?.data?.restaurant || {
      name: 'My Restaurant',
      email: identifier,
      status: 'PENDING_APPROVAL'
    }

    if (!receivedToken) {
      throw new Error(response.data?.message || 'Invalid login response')
    }

    storeSession(receivedToken, restaurant)
  }

  const signup = async ({
    name,
    email,
    password,
    phone,
    housePlotNumber,
    street,
    district,
    state,
    pincode,
    image
  }) => {
    const formData = new FormData()
    formData.append('name', name)
    formData.append('email', email)
    formData.append('password', password)
    formData.append('phone', phone || '')
    formData.append('housePlotNumber', housePlotNumber || '')
    formData.append('street', street || '')
    formData.append('district', district || '')
    formData.append('state', state || '')
    formData.append('pincode', pincode || '')
    if (image) {
      formData.append('image', image)
    }

    const response = await http.post(`${SERVICE_ROUTES.auth}/restaurant/register`, formData)
    const receivedToken = response.data?.token || response.data?.data?.token
    const restaurant = response.data?.restaurant || response.data?.data?.restaurant

    if (!receivedToken || !restaurant) {
      throw new Error(response.data?.message || 'Invalid signup response')
    }

    storeSession(receivedToken, restaurant)
  }

  const logout = () => {
    localStorage.removeItem('restaurant_token')
    localStorage.removeItem('restaurant_profile')
    setToken('')
    setProfile(null)
  }

  const value = useMemo(
    () => ({ token, profile, isAuthenticated: Boolean(token), login, signup, logout }),
    [token, profile]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
