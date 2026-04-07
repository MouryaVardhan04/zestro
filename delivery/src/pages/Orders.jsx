import { useEffect, useMemo, useState } from 'react'
import { SERVICE_ROUTES } from '../config/services'
import { http } from '../services/http'

const actionByStatus = {
  assigned: [
    { label: 'Accept', status: 'accepted' },
    { label: 'Reject', status: 'rejected', danger: true }
  ],
  accepted: [{ label: 'Arrived at Restaurant', status: 'arrived_at_restaurant' }],
  arrived_at_restaurant: [{ label: 'Picked Up', status: 'picked_up' }],
  picked_up: [{ label: 'Out for Delivery', status: 'out_for_delivery' }],
  out_for_delivery: [{ label: 'Payment Done & Deliver', status: 'delivered', markPaid: true }],
  delivered: []
}

const statusLabel = {
  assigned: 'Assigned',
  accepted: 'Accepted',
  arrived_at_restaurant: 'Arrived at Restaurant',
  picked_up: 'Picked Up',
  out_for_delivery: 'Out for Delivery',
  delivered: 'Delivered',
  rejected: 'Rejected'
}

function Orders() {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState('')

  const fetchOrders = async () => {
    try {
      const response = await http.get(`${SERVICE_ROUTES.partner}/orders`)
      const rows = Array.isArray(response?.data?.data) ? response.data.data : []
      setOrders(rows)
    } catch {
      setOrders([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchOrders()
  }, [])

  const rows = useMemo(
    () =>
      [...orders].sort(
        (a, b) => new Date(b?.date || b?.createdAt || 0).getTime() - new Date(a?.date || a?.createdAt || 0).getTime()
      ),
    [orders]
  )

  const updateStatus = async (orderId, status, markPaid = false) => {
    setBusyId(orderId)
    try {
      const response = await http.patch(`${SERVICE_ROUTES.order}/update-status`, {
        orderId,
        status,
        markPaid
      })
      if (!response?.data?.success) {
        throw new Error(response?.data?.message || 'Failed')
      }
      await fetchOrders()
    } catch (error) {
      alert(error?.response?.data?.message || error?.message || 'Status update failed')
    } finally {
      setBusyId('')
    }
  }

  const activeOrder = useMemo(() => {
    const activeStatuses = ['assigned', 'accepted', 'arrived_at_restaurant', 'picked_up', 'out_for_delivery']
    return rows.find((order) => activeStatuses.includes(String(order?.deliveryStatus || '').toLowerCase()))
  }, [rows])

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

  return (
    <section className="page">
      <h3>Orders</h3>

      <div className="form-card">
        <h4>Active Order</h4>
        {activeOrder ? (
          <div className="order-card-list">
            {loading ? <p className="muted">Loading orders...</p> : null}

            {!loading && rows.length === 0 ? (
              <p className="muted">No assigned orders</p>
            ) : null}

            {rows.map((order) => {
              const currentStatus = String(order?.deliveryStatus || 'assigned').toLowerCase()
              const actions = actionByStatus[currentStatus] || []

              return (
                <article className="order-card" key={order?._id}>
                  <div className="order-card-header">
                    <div>
                      <p className="order-id">Order #{String(order?._id || '').slice(-8).toUpperCase()}</p>
                      <p className="muted">{order?.restaurant?.name || 'Restaurant'}</p>
                    </div>
                    <span className="status">{statusLabel[currentStatus] || currentStatus}</span>
                  </div>

                  <div className="order-card-body">
                    <p><strong>Customer:</strong> {order?.address?.fullName || order?.address?.name || 'Customer'}</p>
                    <p><strong>Amount:</strong> ₹{Number(order?.amount || 0).toFixed(2)}</p>
                    <p><strong>Payment:</strong> {order?.payment ? 'Paid Online' : 'Cash/UPI (COD)'}</p>
                  </div>

                  <div className="row-actions">
                    {actions.length === 0 ? (
                      <span className="muted">No actions</span>
                    ) : (
                      actions.map((action) => {
                        const isDeliveredAction = action.status === 'delivered'
                        const label = isDeliveredAction && order?.payment
                          ? 'Deliver'
                          : action.label
                        const shouldMarkPaid = isDeliveredAction && !order?.payment
                          ? Boolean(action.markPaid)
                          : false
                        return (
                          <button
                            key={action.status}
                            className={`table-action ${action.danger ? 'danger' : ''}`}
                            onClick={() => updateStatus(order._id, action.status, shouldMarkPaid)}
                            disabled={busyId === order._id}
                          >
                            {busyId === order._id ? 'Please wait...' : label}
                          </button>
                        )
                      })
                    )}
                  </div>
                </article>
              )
            })}
          </div>
        ) : (
          <p className="muted">No active order</p>
        )}
      </div>
    </section>
  )
}

export default Orders
