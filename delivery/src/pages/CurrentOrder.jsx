import { useEffect, useMemo, useState } from 'react'
import { SERVICE_ROUTES } from '../config/services'
import { http } from '../services/http'

const statusLabel = {
  assigned: 'Assigned',
  accepted: 'Accepted',
  arrived_at_restaurant: 'Arrived at Restaurant',
  picked_up: 'Picked Up',
  out_for_delivery: 'Out for Delivery',
  delivered: 'Delivered',
  rejected: 'Rejected'
}

function CurrentOrder() {
  const [orders, setOrders] = useState([])
  const [busy, setBusy] = useState(false)

  const fetchOrders = async () => {
    try {
      const response = await http.get(`${SERVICE_ROUTES.partner}/orders`)
      const rows = Array.isArray(response?.data?.data) ? response.data.data : []
      setOrders(rows)
    } catch {
      setOrders([])
    }
  }

  useEffect(() => {
    fetchOrders()

    const onOrderAccepted = () => {
      fetchOrders()
    }

    window.addEventListener('partner-order-accepted', onOrderAccepted)
    return () => window.removeEventListener('partner-order-accepted', onOrderAccepted)
  }, [])

  const activeOrder = useMemo(() => {
    const activeStatuses = ['assigned', 'accepted', 'arrived_at_restaurant', 'picked_up', 'out_for_delivery']
    return orders.find((order) => activeStatuses.includes(String(order?.deliveryStatus || '').toLowerCase()))
  }, [orders])

  const formatAddress = (address = {}) => {
    return [
      address?.fullAddress || [address?.houseNo, address?.street].filter(Boolean).join(', '),
      address?.landmark,
      address?.city || address?.district,
      address?.state,
      address?.country,
      address?.pincode
    ]
      .filter(Boolean)
      .join(', ')
  }

  const updateStatus = async (orderId, status, markPaid = false) => {
    setBusy(true)
    try {
      await http.patch(`${SERVICE_ROUTES.order}/update-status`, {
        orderId,
        status,
        markPaid
      })
      await fetchOrders()
    } finally {
      setBusy(false)
    }
  }

  if (!activeOrder) {
    return (
      <section className="page">
        <h3>Current Order</h3>
        <div className="form-card">
          <p className="muted">No active order assigned.</p>
        </div>
      </section>
    )
  }

  const currentStatus = String(activeOrder?.deliveryStatus || 'assigned').toLowerCase()
  const isPaid = Boolean(activeOrder?.payment)

  return (
    <section className="page">
      <h3>Current Order</h3>
      <div className="form-card">
        <p><strong>Order ID:</strong> #{String(activeOrder?._id || '').slice(-8).toUpperCase()}</p>
        <p><strong>Status:</strong> {statusLabel[currentStatus] || currentStatus}</p>
        <p><strong>Restaurant:</strong> {activeOrder?.restaurant?.name || 'Restaurant'}</p>
        <p><strong>Restaurant Phone:</strong> {activeOrder?.restaurant?.phone || '-'}</p>
        <p><strong>Customer:</strong> {activeOrder?.address?.fullName || activeOrder?.address?.name || 'Customer'}</p>
        <p><strong>Customer Phone:</strong> {activeOrder?.address?.phone || '-'}</p>
        <p><strong>Customer Address:</strong> {formatAddress(activeOrder?.address)}</p>
        <p><strong>Payment:</strong> {isPaid ? 'Paid' : 'Collect on delivery (Cash/UPI)'}</p>
        {!isPaid ? (
          <div className="payment-box">
            <p className="muted">UPI QR (scan to pay)</p>
            <img
              className="upi-qr"
              src={`https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent('upi://pay?pa=zesto@upi&pn=ZESTO&am=' + Number(activeOrder?.amount || 0).toFixed(2))}`}
              alt="UPI QR"
            />
          </div>
        ) : null}
      </div>

      <div className="form-card">
        <h4>Actions</h4>
        <div className="row-actions">
          {currentStatus === 'accepted' ? (
            <button className="table-action" onClick={() => updateStatus(activeOrder._id, 'arrived_at_restaurant')} disabled={busy}>
              Arrived at Restaurant
            </button>
          ) : null}
          {currentStatus === 'arrived_at_restaurant' ? (
            <button className="table-action" onClick={() => updateStatus(activeOrder._id, 'picked_up')} disabled={busy}>
              Picked Up
            </button>
          ) : null}
          {currentStatus === 'picked_up' ? (
            <button className="table-action" onClick={() => updateStatus(activeOrder._id, 'out_for_delivery')} disabled={busy}>
              Out for Delivery
            </button>
          ) : null}
          {currentStatus === 'out_for_delivery' && !isPaid ? (
            <button className="table-action" onClick={() => updateStatus(activeOrder._id, 'out_for_delivery', true)} disabled={busy}>
              Payment Done
            </button>
          ) : null}
          {currentStatus === 'out_for_delivery' && isPaid ? (
            <button className="table-action" onClick={() => updateStatus(activeOrder._id, 'delivered')} disabled={busy}>
              Deliver
            </button>
          ) : null}
        </div>
      </div>
    </section>
  )
}

export default CurrentOrder
