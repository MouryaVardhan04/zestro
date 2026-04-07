export const API_GATEWAY_URL = import.meta.env.VITE_API_GATEWAY_URL || 'http://localhost:4005'

export const SERVICE_ROUTES = {
  auth: '/api/user',
  users: '/api/admin/users',
  restaurants: '/api/admin/restaurants',
  delivery: '/api/admin/delivery-partners',
  orders: '/api/order',
  payments: '/api/admin/payments',
  complaints: '/api/admin/complaints',
  reviews: '/api/admin/reviews',
  notifications: '/api/admin/notifications',
  settings: '/api/admin/settings',
  audit: '/api/admin/audit-logs',
  support: '/api/admin/support',
  analytics: '/api/admin/analytics',
  catalogs: '/api/admin/inventory-catalog'
}

export const WS_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:4005/ws/admin'

export const ADMIN_ROLES = {
  SUPER_ADMIN: 'SUPER_ADMIN',
  OPS_ADMIN: 'OPS_ADMIN',
  SUPPORT_ADMIN: 'SUPPORT_ADMIN'
}
