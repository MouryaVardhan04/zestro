import { useEffect, useMemo, useState } from 'react'
import { SERVICE_ROUTES } from '../config/services'
import { http } from '../services/http'
import { useAuth } from '../context/AuthContext'

function Dashboard() {
  const { partner } = useAuth()
  const [orders, setOrders] = useState([])
  const [summary, setSummary] = useState({ totalEarnings: 0, totalDeliveries: 0 })

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [ordersRes, earningsRes] = await Promise.all([
          http.get(`${SERVICE_ROUTES.partner}/orders`),
          http.get(`${SERVICE_ROUTES.partner}/earnings`)
        ])

        setOrders(Array.isArray(ordersRes?.data?.data) ? ordersRes.data.data : [])
        setSummary(earningsRes?.data?.data || { totalEarnings: 0, totalDeliveries: 0 })

      } catch {
        setOrders([])
      }
    }

    fetchData()
  }, [])

  const assignedToday = useMemo(() => {
    const today = new Date()
    const y = today.getFullYear()
    const m = today.getMonth()
    const d = today.getDate()

    return orders.filter((order) => {
      const assignedAt = order?.deliveryTimeline?.assignedAt || order?.assignmentRequestedAt || order?.date
      if (!assignedAt) return false
      const date = new Date(assignedAt)
      return date.getFullYear() === y && date.getMonth() === m && date.getDate() === d
    }).length
  }, [orders])

  const cards = [
    { label: 'Assigned Today', value: assignedToday },
    { label: 'Completed Deliveries', value: Number(summary?.totalDeliveries || 0) },
    { label: 'Total Earnings', value: `₹${Number(summary?.totalEarnings || 0).toFixed(2)}` },
    { label: 'Avg. Rating', value: Number(partner?.rating || 0).toFixed(1) }
  ]

  const activeOrder = useMemo(() => {
    const activeStatuses = ['assigned', 'accepted', 'arrived_at_restaurant', 'picked_up', 'out_for_delivery']
    return orders.find((order) => activeStatuses.includes(String(order?.deliveryStatus || '').toLowerCase()))
  }, [orders])

  return (
    <section className="page">
      <div className="dashboard-hero">
        <div>
          <h3>Dashboard</h3>
          <p className="muted">Welcome back, {partner?.name || 'Partner'}.</p>
        </div>
        <div className="hero-meta">
          <span className="status-pill">Status: {partner?.isOnline ? 'Online' : 'Offline'}</span>
        </div>
      </div>
      <div className="card-grid">
        {cards.map((item) => (
          <article className="card" key={item.label}>
            <p>{item.label}</p>
            <h3>{item.value}</h3>
          </article>
        ))}
      </div>

      <div className="form-card">
        <h4>Active Order</h4>
        {activeOrder ? (
          <>
            <p><strong>Order:</strong> #{String(activeOrder?._id || '').slice(-8).toUpperCase()}</p>
            <p><strong>Status:</strong> {activeOrder?.deliveryStatus || 'assigned'}</p>
            <p><strong>Amount:</strong> ₹{Number(activeOrder?.amount || 0).toFixed(2)}</p>
          </>
        ) : (
          <p className="muted">No active order assigned.</p>
        )}
      </div>

    </section>
  )
}

export default Dashboard
