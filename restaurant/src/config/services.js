export const API_GATEWAY_URL = import.meta.env.VITE_API_GATEWAY_URL || 'http://localhost:4005'

export const SERVICE_ROUTES = {
  auth: '/api/user',
  restaurant: '/api/restaurant',
  menu: '/api/food',
  dining: '/api/restaurant/dining',
  orders: '/api/order',
  delivery: '/api/restaurant/delivery',
  payments: '/api/restaurant/payments',
  reviews: '/api/restaurant/reviews',
  complaints: '/api/restaurant/complaints',
  offers: '/api/restaurant/offers',
  inventory: '/api/restaurant/inventory',
  notifications: '/api/restaurant/chat',
  settings: '/api/restaurant/settings',
  support: '/api/restaurant/support'
}

export const WS_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:4005/ws/restaurant'
