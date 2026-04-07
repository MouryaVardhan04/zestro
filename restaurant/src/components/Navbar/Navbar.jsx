import React, { useEffect, useState } from 'react'
import './Navbar.css'
import { assets, url } from '../../assets/assets'
import { useAuth } from '../../context/AuthContext'
import { http } from '../../services/http'
import { SERVICE_ROUTES } from '../../config/services'
import { toast } from 'react-toastify'
import { useNavigate } from 'react-router-dom'
import { IoNotifications } from 'react-icons/io5'

const RESTAURANT_LAST_SEEN_KEY = 'restaurant_notif_seen_at'

const Navbar = () => {
  const { profile, logout } = useAuth()
  const navigate = useNavigate()
  const [restaurantMeta, setRestaurantMeta] = useState(profile || null)
  const [isOpen, setIsOpen] = useState(Boolean(profile?.isOpen))
  const [isUpdating, setIsUpdating] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [feed, setFeed] = useState([])

  useEffect(() => {
    http.get(`${SERVICE_ROUTES.restaurant}/me`)
      .then((res) => {
        const fetched = res.data?.data || null
        if (fetched) {
          setRestaurantMeta(fetched)
          setIsOpen(Boolean(fetched.isOpen))
        }
      })
      .catch(() => {})
  }, [])

  const loadNotifications = async () => {
    try {
      const response = await http.get(SERVICE_ROUTES.notifications)
      const rows = Array.isArray(response?.data?.data) ? response.data.data : []
      const next = rows
        .filter((msg) => msg.senderType !== 'restaurant')
        .map((msg) => ({
          ...msg,
          displayName: msg.senderType === 'user' ? (msg.sentBy || 'User') : 'Admin',
          icon: assets.profile_image,
          messageType: msg.messageType || 'text'
        }))
        .sort((a, b) => new Date(b.sentAt || 0).getTime() - new Date(a.sentAt || 0).getTime())
        .slice(0, 8)
      setFeed(next)
    } catch {
      setFeed([])
    }
  }

  useEffect(() => {
    loadNotifications()
    const id = setInterval(loadNotifications, 20000)
    const onSeen = () => loadNotifications()
    window.addEventListener('restaurant-chat-seen-updated', onSeen)
    return () => {
      clearInterval(id)
      window.removeEventListener('restaurant-chat-seen-updated', onSeen)
    }
  }, [])

  useEffect(() => {
    const onSeen = () => loadNotifications()
    window.addEventListener('storage', onSeen)
    return () => window.removeEventListener('storage', onSeen)
  }, [])

  const feedWithReadState = feed.map((item) => {
    // Always show notifications as unread for better UX
    return { ...item, unread: true }
  })

  const unreadCount = feedWithReadState.filter((x) => x.unread).length

  const logoSrc = restaurantMeta?.logo ? `${url}/images/${restaurantMeta.logo}` : assets.profile_image

  const toggleRestaurantOpen = async () => {
    if (isUpdating) return
    const next = !isOpen
    setIsUpdating(true)
    setIsOpen(next)
    try {
      const response = await http.put(`${SERVICE_ROUTES.restaurant}/me`, { isOpen: next })
      if (!response.data?.success) {
        throw new Error(response.data?.message || 'Failed to update status')
      }
      toast.success(`Restaurant is now ${next ? 'Open' : 'Closed'}`)
    } catch (error) {
      setIsOpen(!next)
      toast.error(error?.response?.data?.message || error.message || 'Could not update restaurant status')
    } finally {
      setIsUpdating(false)
    }
  }

  const goNotifications = () => {
    setNotifOpen(false)
    navigate('/notifications')
  }

  return (
    <div className='navbar'>
      <div className='navbar-brand'>
        <img className='navbar-logo' src={assets.logo} alt="Restaurant Panel Logo" />
        <h1 className='navbar-title'>Restaurant Vendor Dashboard</h1>
      </div>
      <div className='navbar-profile'>
        <div className='navbar-bell-wrap'>
          <button className='notif-bell-btn' onClick={() => setNotifOpen((p) => !p)} aria-label='Open notifications'>
            <IoNotifications size={20} />
            {unreadCount > 0 && <span className='notif-count'>{unreadCount > 9 ? '9+' : unreadCount}</span>}
          </button>
          {notifOpen && (
            <div className='notif-dropdown'>
              <div className='notif-dropdown-header'>
                <strong>Notifications</strong>
                <button onClick={goNotifications}>Open</button>
              </div>
              {!feed.length ? (
                <p className='notif-empty'>No new notifications</p>
              ) : (
                feedWithReadState.map((item, idx) => (
                  <button key={`${item.sentAt || idx}-${idx}`} className={`notif-item ${item.unread ? 'unread' : ''}`} onClick={goNotifications}>
                    <div className='notif-item-head'>
                      <img src={item.icon} alt={item.displayName} />
                      <strong>{item.displayName}</strong>
                      <small>{item.sentAt ? new Date(item.sentAt).toLocaleString() : '-'}</small>
                    </div>
                    <p>{item.messageType === 'text' ? item.message : `${item.messageType === 'video' ? '🎬 Video' : '🖼️ Image'} attachment`}</p>
                  </button>
                ))
              )}
            </div>
          )}
        </div>
        <div className='navbar-open-toggle'>
          <span className='status-label'>Store</span>
          <span className={`status-value ${isOpen ? 'open' : 'closed'}`}>{isOpen ? 'Open' : 'Closed'}</span>
          <button
            type='button'
            className={`top-switch ${isOpen ? 'on' : ''}`}
            onClick={toggleRestaurantOpen}
            disabled={isUpdating}
            aria-label='Toggle restaurant open status'
          >
            <span className='top-switch-knob' />
          </button>
        </div>
        <div className='navbar-meta'>
          <p>{restaurantMeta?.name || profile?.name || 'My Restaurant'}</p>
          <small>{restaurantMeta?.status || profile?.status || 'ACTIVE'}</small>
        </div>
        <button className='logout-btn' onClick={logout}>Logout</button>
        <img className='navbar-profile-image' src={logoSrc} alt="Restaurant Logo" />
      </div>
    </div>
  )
}

export default Navbar
