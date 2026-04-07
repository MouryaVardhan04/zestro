import axios from 'axios'
import { API_GATEWAY_URL } from '../config/services'

export const http = axios.create({
  baseURL: API_GATEWAY_URL,
  timeout: 15000
})

http.interceptors.request.use((config) => {
  const token = localStorage.getItem('delivery_partner_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

http.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error?.response?.status === 401) {
      localStorage.removeItem('delivery_partner_token')
      localStorage.removeItem('delivery_partner_profile')
      if (!window.location.pathname.includes('/login')) {
        window.location.href = '/login'
      }
    }
    return Promise.reject(error)
  }
)
