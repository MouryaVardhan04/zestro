import React from 'react'
import  './Sidebar.css'
import { NavLink } from 'react-router-dom'

const Sidebar = () => {
  const navSections = [
    {
      title: 'Dinning',
      items: [
        { to: '/dining', label: 'Table Booking' },
        { to: '/profile', label: 'Profile' }
      ]
    },
    {
      title: 'Takeaway',
      items: [
        { to: '/', label: 'Dashboard' },
        { to: '/menu/add', label: 'Menu Add' },
        { to: '/menu/list', label: 'Menu List' },
        { to: '/inventory', label: 'Inventory' },
        { to: '/orders', label: 'Orders (Live)' },
        { to: '/earnings', label: 'Payments & Earnings' },
        { to: '/complaints', label: 'Complaints' },
        { to: '/reviews', label: 'Reviews' },
        { to: '/offers', label: 'Offers' },
        { to: '/notifications', label: 'Notifications' },
        { to: '/settings', label: 'Settings' },
        { to: '/support', label: 'Support' }
      ]
    }
  ]

  return (
    <div className='sidebar'>
      <div className="sidebar-options">
        {navSections.map((section) => (
          <div className='sidebar-section' key={section.title}>
            <p className='sidebar-section-title'>{section.title}</p>
            {section.items.map((item) => (
              <NavLink key={item.to} to={item.to} className="sidebar-option">
                <p>{item.label}</p>
              </NavLink>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}

export default Sidebar
