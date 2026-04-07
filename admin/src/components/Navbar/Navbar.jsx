import React, { useEffect, useMemo, useState } from 'react'
import './Navbar.css'
import { assets, url } from '../../assets/assets'
import { useAuth } from '../../context/AuthContext'
import { http } from '../../services/http'
import { SERVICE_ROUTES } from '../../config/services'
import { useNavigate } from 'react-router-dom'
import { IoNotifications } from 'react-icons/io5'

const ADMIN_READ_MAP_KEY = 'admin_chat_seen_map'

const parseReadMap = () => {
  try {
    return JSON.parse(localStorage.getItem(ADMIN_READ_MAP_KEY) || '{}')
  } catch {
    return {}
  }
}

const Navbar = () => {
  const { profile, logout } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [feed, setFeed] = useState([])

  const loadNotifications = async () => {
    try {
      const response = await http.get(SERVICE_ROUTES.restaurants)
      const rows = Array.isArray(response?.data?.data) ? response.data.data : []
      const items = rows
        .flatMap((restaurant) => {
          const msgs = Array.isArray(restaurant.adminMessages) ? restaurant.adminMessages : []
          return msgs
            .filter((msg) => msg.senderType === 'restaurant')
            .map((msg) => ({
              restaurantName: restaurant.name,
              restaurantId: restaurant.id || restaurant._id,
              message: msg.message,
              sentAt: msg.sentAt,
              logo: restaurant.logo ? `${url}/images/${restaurant.logo}` : assets.profile_image,
              messageType: msg.messageType || 'text'
            }))
        })
        .sort((a, b) => new Date(b.sentAt || 0).getTime() - new Date(a.sentAt || 0).getTime())
        .slice(0, 8)
      setFeed(items)
    } catch {
      setFeed([])
    }
  }

  useEffect(() => {
    loadNotifications()
    const id = setInterval(loadNotifications, 20000)
    const onSeen = () => loadNotifications()
    window.addEventListener('admin-chat-seen-updated', onSeen)
    return () => {
      clearInterval(id)
      window.removeEventListener('admin-chat-seen-updated', onSeen)
    }
  }, [])

  useEffect(() => {
    const onSeen = () => loadNotifications()
    window.addEventListener('storage', onSeen)
    return () => window.removeEventListener('storage', onSeen)
  }, [])

  const feedWithReadState = useMemo(() => {
    return feed.map((item) => {
      // Always show notifications as unread for better UX
      return { ...item, unread: true }
    })
  }, [feed])

  const unreadCount = useMemo(() => feedWithReadState.filter((x) => x.unread).length, [feedWithReadState])

  const gotoNotifications = () => {
    setOpen(false)
    navigate('/chat')
  }

  return (
    <div className='navbar'>
      <div className='navbar-brand'>
        <img className='navbar-logo' src={assets.logo} alt="Admin Panel Logo" />
        <h1 className='navbar-title'>Super Admin Dashboard</h1>
      </div>
      <div className='navbar-profile'>
        <div className='navbar-bell-wrap'>
          <button className='notif-bell-btn' onClick={() => setOpen((p) => !p)} aria-label='Open notifications'>
            <IoNotifications size={20} />
            {unreadCount > 0 && <span className='notif-count'>{unreadCount > 9 ? '9+' : unreadCount}</span>}
          </button>
          {open && (
            <div className='notif-dropdown'>
              <div className='notif-dropdown-header'>
                <strong>Notifications</strong>
                <button onClick={gotoNotifications}>View all</button>
              </div>
              {!feed.length ? (
                <p className='notif-empty'>No new notifications</p>
              ) : (
                feedWithReadState.map((item, idx) => (
                  <button key={`${item.sentAt || idx}-${idx}`} className={`notif-item ${item.unread ? 'unread' : ''}`} onClick={gotoNotifications}>
                    <div className='notif-item-head'>
                      <img src={item.logo} alt={item.restaurantName} />
                      <strong>{item.restaurantName}</strong>
                      <small>{item.sentAt ? new Date(item.sentAt).toLocaleString() : '-'}</small>
                    </div>
                    <p>{item.messageType === 'text' ? item.message : `${item.messageType === 'video' ? '🎬 Video' : '🖼️ Image'} attachment`}</p>
                  </button>
                ))
              )}
            </div>
          )}
        </div>
        <div className='navbar-meta'>
          <p>{profile?.email || 'admin@platform.com'}</p>
          <small>{profile?.role || 'SUPER_ADMIN'}</small>
        </div>
        <button className='logout-btn' onClick={logout}>Logout</button>
        <img className='navbar-profile-image' src={assets.profile_image} alt="Admin Profile" />
      </div>
    </div>
  )
}

export default Navbar
