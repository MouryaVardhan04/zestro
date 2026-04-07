import axios from 'axios'
import { API_GATEWAY_URL } from '../config/services'

export const http = axios.create({
  baseURL: API_GATEWAY_URL,
  timeout: 12000
})

http.interceptors.request.use((config) => {
  const token = localStorage.getItem('restaurant_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  config.headers['x-correlation-id'] = crypto.randomUUID()
  return config
})

http.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error?.response?.status === 401) {
      localStorage.removeItem('restaurant_token')
      localStorage.removeItem('restaurant_profile')
      if (!window.location.pathname.includes('/login')) {
        window.location.href = '/login'
      }
    }
    return Promise.reject(error)
  }
)
