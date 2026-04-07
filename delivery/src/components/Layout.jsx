import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useEffect, useMemo, useRef, useState } from 'react'
import { io } from 'socket.io-client'
import { useAuth } from '../context/AuthContext'
import { API_GATEWAY_URL, SERVICE_ROUTES } from '../config/services'
import { http } from '../services/http'

function Layout() {
  const { logout, partner, toggleOnlineStatus, setPartner } = useAuth()
  const [updating, setUpdating] = useState(false)
  const [orderRequest, setOrderRequest] = useState(null)
  const [requestExpiresAt, setRequestExpiresAt] = useState(null)
  const [requestLoading, setRequestLoading] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const timerRef = useRef(null)
  const navigate = useNavigate()

  const partnerCity = useMemo(() => {
    const raw = partner?.city || partner?.address?.city || partner?.address?.district || ''
    return String(raw || '').trim()
  }, [partner])

  const isBusy = Boolean(partner?.currentOrderId)

  const navItems = [
    { label: 'Nearby', path: '/' },
    { label: 'Dashboard', path: '/dashboard' },
    { label: 'Current Order', path: '/current-order' },
    { label: 'Orders', path: '/orders' },
    { label: 'Earnings', path: '/earnings' },
    { label: 'Profile', path: '/profile' }
  ]

  const handleToggle = async () => {
    setUpdating(true)
    try {
      await toggleOnlineStatus(!partner?.isOnline)
    } catch (error) {
      alert(error?.response?.data?.message || error?.message || 'Failed to update status')
    } finally {
      setUpdating(false)
    }
  }

  useEffect(() => {
    if (!partner) return
    const token = localStorage.getItem('delivery_partner_token')
    if (!token) return

    const socket = io(API_GATEWAY_URL, {
      auth: { token }
    })

    socket.on('partner:order_request', async (payload = {}) => {
      if (!partner?.isVerified) return
      if (!payload?.orderId) return
      try {
        setRequestLoading(true)
        const response = await http.get(`${SERVICE_ROUTES.order}/partner-request/${payload.orderId}`)
        const data = response?.data?.data
        if (data) {
          setOrderRequest(data)
          setRequestExpiresAt(payload?.assignmentExpiresAt ? new Date(payload.assignmentExpiresAt) : null)
          if (timerRef.current) clearTimeout(timerRef.current)
          timerRef.current = setTimeout(async () => {
            try {
              await http.patch(`${SERVICE_ROUTES.order}/update-status`, {
                orderId: payload.orderId,
                status: 'rejected'
              })
            } catch {
              // no-op
            } finally {
              setOrderRequest(null)
            }
          }, 20000)
        }
      } catch {
        // no-op
      } finally {
        setRequestLoading(false)
      }
    })

    return () => {
      socket.disconnect()
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [partner])

  useEffect(() => {
    if (!partner?.isVerified) return
    let pollTimer

    const pollAssigned = async () => {
      if (orderRequest) return
      try {
        const response = await http.get(`${SERVICE_ROUTES.partner}/orders`, {
          params: { status: 'assigned' }
        })
        const rows = Array.isArray(response?.data?.data) ? response.data.data : []
        const assignedOrder = rows.find((order) => String(order?.deliveryStatus || '').toLowerCase() === 'assigned')
        if (assignedOrder?._id) {
          const details = await http.get(`${SERVICE_ROUTES.order}/partner-request/${assignedOrder._id}`)
          const data = details?.data?.data
          if (data) {
            setOrderRequest(data)
            setRequestExpiresAt(null)
          }
        }
      } catch {
        // no-op
      }
    }

    pollAssigned()
    pollTimer = setInterval(pollAssigned, 10000)
    return () => clearInterval(pollTimer)
  }, [partner, orderRequest])

  const handleRequestAction = async (status) => {
    if (!orderRequest?.orderId) return
    try {
      setRequestLoading(true)
      await http.patch(`${SERVICE_ROUTES.order}/update-status`, {
        orderId: orderRequest.orderId,
        status
      })
      if (status === 'accepted') {
        setPartner((prev) => ({
          ...(prev || {}),
          isAvailable: false,
          currentOrderId: orderRequest.orderId
        }))
        window.dispatchEvent(new Event('partner-order-accepted'))
        navigate('/current-order')
      }
    } catch {
      // no-op
    } finally {
      setRequestLoading(false)
      setOrderRequest(null)
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }

  return (
    <div className="panel">
      <aside className="sidebar">
        <div className="sidebar-header">
          <h1 className="brand">Delivery Partner</h1>
          <button className="hamburger-btn" onClick={() => setMenuOpen(true)} aria-label="Open menu">
            <span className="hamburger-bar" />
            <span className="hamburger-bar" />
            <span className="hamburger-bar" />
          </button>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div>
            <h2>Panel</h2>
            <p className="muted small">
              {partner?.name || 'Partner'} • {partner?.isOnline ? 'Online' : 'Offline'}
              {partnerCity ? ` • ${partnerCity}` : ''}
            </p>
          </div>
          <div className="topbar-actions">
            {partner?.profileImage ? (
              <img className="topbar-avatar" src={partner.profileImage} alt={partner?.name || 'Partner'} />
            ) : null}
            <label className="online-toggle">
              <input
                type="checkbox"
                checked={Boolean(partner?.isOnline)}
                onChange={handleToggle}
                disabled={updating || isBusy}
              />
              <span className="slider" />
              <span className="toggle-label">
                {isBusy ? 'On Delivery' : partner?.isOnline ? 'Online' : 'Offline'}
              </span>
            </label>
          </div>
        </header>
        <div className="page-nav">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
            >
              {item.label}
            </NavLink>
          ))}
        </div>
        {!partner?.isVerified ? (
          <div className="warn-banner">
            Your account is under verification. Please wait until admin approval.
          </div>
        ) : null}
        <Outlet />
      </main>
      {menuOpen ? (
        <div className="drawer-overlay" onClick={() => setMenuOpen(false)}>
          <aside className="drawer" onClick={(e) => e.stopPropagation()}>
            <div className="drawer-header">
              <strong>{partner?.name || 'Partner'}</strong>
              <button className="drawer-close" onClick={() => setMenuOpen(false)}>✕</button>
            </div>
            <nav className="drawer-links">
              <button onClick={() => { navigate('/'); setMenuOpen(false) }}>Home</button>
              <button onClick={() => { navigate('/profile'); setMenuOpen(false) }}>My Profile</button>
              <button onClick={() => { navigate('/dashboard'); setMenuOpen(false) }}>Dashboard</button>
              <button onClick={() => { navigate('/current-order'); setMenuOpen(false) }}>Current Order</button>
              <button onClick={() => { navigate('/orders'); setMenuOpen(false) }}>Orders</button>
              <button onClick={() => { navigate('/earnings'); setMenuOpen(false) }}>Earnings</button>
              <button className="danger" onClick={() => { logout(); setMenuOpen(false) }}>Logout</button>
            </nav>
          </aside>
        </div>
      ) : null}
      {orderRequest ? (
        <div className="modal-overlay" onClick={() => setOrderRequest(null)}>
          <div className="modal-card request-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>New Delivery Request</h3>
              <span className="muted small">
                {requestExpiresAt ? `Expires ${requestExpiresAt.toLocaleTimeString()}` : ''}
              </span>
            </div>

            <div className="request-section">
              <h4>Restaurant</h4>
              <p>{orderRequest?.restaurant?.name || 'Restaurant'}</p>
            </div>

            <div className="request-section">
              <h4>Customer</h4>
              <p>
                {orderRequest?.address?.fullName || orderRequest?.address?.name || 'Customer'}
              </p>
              <p className="muted">
                {[orderRequest?.address?.fullAddress, orderRequest?.address?.houseNo, orderRequest?.address?.street, orderRequest?.address?.landmark, orderRequest?.address?.city, orderRequest?.address?.state, orderRequest?.address?.country, orderRequest?.address?.pincode]
                  .filter(Boolean)
                  .join(', ')}
              </p>
            </div>

            <div className="request-section">
              <h4>Order</h4>
              <p>{Array.isArray(orderRequest?.items) ? orderRequest.items.map((item) => `${item.name} x${item.quantity || item.qty || 1}`).join(', ') : '-'}</p>
              <p><strong>Total:</strong> ₹{Number(orderRequest?.amount || 0).toFixed(2)}</p>
              <p><strong>Earnings:</strong> ₹{Number(orderRequest?.deliveryEarnings || 0).toFixed(2)}</p>
            </div>

            <div className="row-actions">
              <button className="table-action" onClick={() => handleRequestAction('accepted')} disabled={requestLoading}>Accept</button>
              <button className="table-action danger" onClick={() => handleRequestAction('rejected')} disabled={requestLoading}>Reject</button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}

export default Layout
