import React, { useContext, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import axios from 'axios'
import './Home.css'
import Header from '../../components/Header/Header'
import ExploreMenu from '../../components/ExploreMenu/ExploreMenu'
import FoodDisplay from '../../components/FoodDisplay/FoodDisplay'
import AppDownload from '../../components/AppDownload/AppDownload'
import RestaurantDisplay from '../../components/RestaurantDisplay/RestaurantDisplay'
import RecommendedFoods from '../../components/RecommendedFoods/RecommendedFoods'
import { StoreContext } from '../../Context/StoreContext'

const Home = () => {

  const [category,setCategory] = useState("All")
  const { url, selectedLocationCity, cartItems, token } = useContext(StoreContext)
  const [activeOrder, setActiveOrder] = useState(null)
  const [showTracker, setShowTracker] = useState(false)
  const [partnerRating, setPartnerRating] = useState(0)
  const cartItemCount = useMemo(
    () => Object.values(cartItems || {}).reduce((sum, qty) => sum + Math.max(0, Number(qty || 0)), 0),
    [cartItems]
  )

  const getDeliveryStage = (order) => {
    const delivery = String(order?.deliveryStatus || '').toLowerCase()
    if (delivery.includes('delivered')) return 5
    if (delivery.includes('out_for_delivery') || delivery.includes('out for')) return 4
    if (delivery.includes('picked_up') || delivery.includes('picked up')) return 3
    if (delivery.includes('arrived_at_restaurant') || delivery.includes('arrived')) return 2
    if (delivery.includes('accepted') || delivery.includes('assigned')) return 1
    return 0
  }

  const getImageUrl = (imagePath) => {
    if (!imagePath) return ''
    const raw = String(imagePath || '').trim()
    if (!raw) return ''
    if (/^https?:\/\//i.test(raw)) return raw
    return `${url}/images/${raw.replace(/^uploads\//, '')}`
  }

  const ratePartner = async (score) => {
    if (!activeOrder?.partner || !token) return
    try {
      await axios.post(`${url}/api/partner/rating`, {
        orderId: activeOrder._id,
        score
      }, { headers: { token } })
      setPartnerRating(score)
      alert('Rating submitted!')
    } catch (error) {
      alert('Failed to submit rating')
    }
  }

  useEffect(() => {
    if (!token) {
      setActiveOrder(null)
      return
    }

    const fetchOrders = async () => {
      try {
        const response = await axios.post(`${url}/api/order/userorders`, {}, { headers: { token } })
        const orders = Array.isArray(response?.data?.data) ? response.data.data : []
        // Sort orders by creation date (most recent first)
        const sortedOrders = orders.sort((a, b) => new Date(b.createdAt || b.date) - new Date(a.createdAt || a.date))
        const active = sortedOrders.find((order) => {
          const delivery = String(order?.deliveryStatus || '').toLowerCase()
          return !delivery.includes('delivered') && !delivery.includes('cancelled')
        })
        setActiveOrder(active || null)
      } catch {
        setActiveOrder(null)
      }
    }

    fetchOrders()
    const interval = setInterval(fetchOrders, 15000)
    return () => clearInterval(interval)
  }, [token, url])

  return (
    <>
      <Header/>
      <RecommendedFoods />
      <RestaurantDisplay url={url} city={selectedLocationCity} />
      <ExploreMenu setCategory={setCategory} category={category}/>
      <FoodDisplay category={category}/>
      <AppDownload/>

      <Link to='/cart' className='floating-cart-fab-home' title='Go to cart' aria-label='Go to cart'>
        <span className='floating-cart-icon-home'>
          <svg viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'>
            <circle cx='9' cy='20' r='1'></circle>
            <circle cx='19' cy='20' r='1'></circle>
            <path d='M1 1h4l2.7 12.4a2 2 0 0 0 2 1.6h7.8a2 2 0 0 0 2-1.6L23 6H6'></path>
          </svg>
        </span>
        {cartItemCount > 0 ? <span className='floating-cart-count-home'>{cartItemCount}</span> : null}
      </Link>
      <Link to='/myorders' className='floating-track-fab-home' title='Track orders' aria-label='Track orders'>
        <span className='floating-track-icon-home'>
          <svg viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'>
            <path d='M9 11l3 3L22 4'></path>
            <path d='M21 12a9 9 0 11-18 0 9 9 0 0118 0z'></path>
          </svg>
        </span>
      </Link>

      {activeOrder ? (
        <div className='delivery-tracker'>
          <button className='tracker-toggle' onClick={() => setShowTracker((prev) => !prev)} aria-label='Toggle delivery details'>
            🚚
          </button>
          {showTracker ? (
            <div className='tracker-modal-backdrop-home' onClick={() => setShowTracker(false)}>
              <div className='tracker-modal-home' onClick={(e) => e.stopPropagation()}>
                <div className='tracker-modal-header-home'>
                  <div>
                    <h3>Track Order</h3>
                    <p>Order #{String(activeOrder?._id || activeOrder?.id || '').slice(-6).toUpperCase()}</p>
                  </div>
                  <button type='button' className='tracker-modal-close-home' onClick={() => setShowTracker(false)}>✕</button>
                </div>

              <div className='track-status-container'>
                <div className='track-status-display'>
                  <div className='track-status-icon'>
                    {getDeliveryStage(activeOrder) === 5 ? '✅' : getDeliveryStage(activeOrder) >= 3 ? '🚚' : '👨‍🍳'}
                  </div>
                  <div className='track-status-text'>
                    <h4 className='track-status-title'>
                      {getDeliveryStage(activeOrder) === 5 ? 'Delivered' :
                       getDeliveryStage(activeOrder) === 4 ? 'Out for Delivery' :
                       getDeliveryStage(activeOrder) === 3 ? 'Picked Up' :
                       getDeliveryStage(activeOrder) === 2 ? 'Food Ready' :
                       getDeliveryStage(activeOrder) === 1 ? 'Order Accepted' : 'Processing'}
                    </h4>
                    <p className='track-status-description'>
                      {getDeliveryStage(activeOrder) === 5 ? 'Your order has been delivered successfully!' :
                       getDeliveryStage(activeOrder) === 4 ? 'Your order is on the way to you.' :
                       getDeliveryStage(activeOrder) === 3 ? 'Your order has been picked up by the delivery partner.' :
                       getDeliveryStage(activeOrder) === 2 ? 'Your food is ready and waiting for pickup.' :
                       getDeliveryStage(activeOrder) === 1 ? 'Restaurant has accepted your order.' : 'Your order is being processed.'}
                    </p>
                  </div>
                </div>
              </div>

              {getDeliveryStage(activeOrder) >= 3 && activeOrder?.partner ? (
                <section className='track-modal-section-home'>
                  <h4>Your delivery partner</h4>
                  <div className='partner-summary-home'>
                    {activeOrder.partner.profileImage ? (
                      <img src={getImageUrl(activeOrder.partner.profileImage)} alt='Partner' className='partner-avatar-lg-home' />
                    ) : (
                      <div className='partner-avatar-lg-home partner-avatar-placeholder-home'>{String(activeOrder.partner.name || 'DP').slice(0, 2).toUpperCase()}</div>
                    )}
                    <div className='partner-info-home'>
                      <p className='partner-name-home'>{activeOrder.partner.name || 'Delivery Partner'}</p>
                      <p className='partner-meta-home'>{activeOrder.partner.vehicleType ? activeOrder.partner.vehicleType.charAt(0).toUpperCase() + activeOrder.partner.vehicleType.slice(1) : 'Vehicle'} • {activeOrder.partner.vehicleNumber || 'N/A'}</p>
                      <p className='partner-meta-home partner-rating-home'>⭐ {activeOrder.partner.rating || 'N/A'} / 5</p>
                    </div>
                  </div>
                  <div className='track-detail-row-home'>
                    <span>📞 Contact</span>
                    <a href={`tel:${activeOrder.partner.phone}`} className='partner-contact-btn-home'>{activeOrder.partner.phone || '-'}</a>
                  </div>
                </section>
              ) : null}

              {!activeOrder?.payment ? (
                <div className='track-detail-box-home track-pay-box-home'>
                  <p>Pay online now to convert COD into prepaid and speed up delivery</p>
                  <button type='button' className='track-modal-pay-home' onClick={() => setShowTracker(false)}>
                    Pay Online Now
                  </button>
                </div>
              ) : null}
            </div>
            </div>
          ) : null}
        </div>
      ) : null}
    </>
  )
}

export default Home
