import React from 'react'
import  './Sidebar.css'
import { NavLink } from 'react-router-dom'
import { ADMIN_ROLES } from '../../config/services'
import { useAuth } from '../../context/AuthContext'

const Sidebar = () => {
  const { profile } = useAuth()
  const role = profile?.role || ADMIN_ROLES.SUPER_ADMIN

  const navItems = [
    { to: '/', label: 'Analytics', roles: [ADMIN_ROLES.SUPER_ADMIN, ADMIN_ROLES.OPS_ADMIN, ADMIN_ROLES.SUPPORT_ADMIN] },
    { to: '/users', label: 'Users', roles: [ADMIN_ROLES.SUPER_ADMIN, ADMIN_ROLES.OPS_ADMIN, ADMIN_ROLES.SUPPORT_ADMIN] },
    { to: '/restaurants', label: 'Restaurants', roles: [ADMIN_ROLES.SUPER_ADMIN, ADMIN_ROLES.OPS_ADMIN] },
    { to: '/delivery-partners', label: 'Delivery', roles: [ADMIN_ROLES.SUPER_ADMIN, ADMIN_ROLES.OPS_ADMIN] },
    { to: '/orders', label: 'Orders', roles: [ADMIN_ROLES.SUPER_ADMIN, ADMIN_ROLES.OPS_ADMIN, ADMIN_ROLES.SUPPORT_ADMIN] },
    { to: '/payments', label: 'Payments', roles: [ADMIN_ROLES.SUPER_ADMIN, ADMIN_ROLES.OPS_ADMIN] },
    { to: '/complaints', label: 'Complaints', roles: [ADMIN_ROLES.SUPER_ADMIN, ADMIN_ROLES.SUPPORT_ADMIN] },
    { to: '/reviews', label: 'Reviews', roles: [ADMIN_ROLES.SUPER_ADMIN, ADMIN_ROLES.SUPPORT_ADMIN] },
    { to: '/chat', label: 'Notifications', roles: [ADMIN_ROLES.SUPER_ADMIN, ADMIN_ROLES.OPS_ADMIN, ADMIN_ROLES.SUPPORT_ADMIN] },
    { to: '/settings', label: 'Settings', roles: [ADMIN_ROLES.SUPER_ADMIN] },
    { to: '/catalogs', label: 'Food Catalog', roles: [ADMIN_ROLES.SUPER_ADMIN, ADMIN_ROLES.OPS_ADMIN] },
    { to: '/audit-logs', label: 'Audit Logs', roles: [ADMIN_ROLES.SUPER_ADMIN] },
    { to: '/support', label: 'Support Desk', roles: [ADMIN_ROLES.SUPER_ADMIN, ADMIN_ROLES.SUPPORT_ADMIN] },
    { to: '/list', label: 'Menu', roles: [ADMIN_ROLES.SUPER_ADMIN, ADMIN_ROLES.OPS_ADMIN] }
  ]

  return (
    <div className='sidebar'>
      <div className="sidebar-options">
        {navItems.filter((item) => item.roles.includes(role)).map((item) => (
          <NavLink key={item.to} to={item.to} className="sidebar-option">
            <p>{item.label}</p>
          </NavLink>
        ))}
      </div>
    </div>
  )
}

export default Sidebar
