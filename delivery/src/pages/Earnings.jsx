import { useEffect, useState } from 'react'
import { SERVICE_ROUTES } from '../config/services'
import { http } from '../services/http'

function Earnings() {
  const [summary, setSummary] = useState({ totalEarnings: 0, totalDeliveries: 0, perOrderEarnings: [] })

  useEffect(() => {
    const fetchEarnings = async () => {
      try {
        const response = await http.get(`${SERVICE_ROUTES.partner}/earnings`)
        setSummary(response?.data?.data || { totalEarnings: 0, totalDeliveries: 0, perOrderEarnings: [] })
      } catch {
        setSummary({ totalEarnings: 0, totalDeliveries: 0, perOrderEarnings: [] })
      }
    }

    fetchEarnings()
  }, [])

  return (
    <section className="page">
      <h3>Earnings</h3>
      <div className="card-grid">
        <article className="card">
          <p>Total Earnings</p>
          <h3>₹{Number(summary?.totalEarnings || 0).toFixed(2)}</h3>
        </article>
        <article className="card">
          <p>Completed Deliveries</p>
          <h3>{Number(summary?.totalDeliveries || 0)}</h3>
        </article>
      </div>

      <div className="table-card">
        <h4 className="section-title">Per Order Earning</h4>
        <table className="table">
          <thead>
            <tr>
              <th>Order</th>
              <th>Amount</th>
              <th>Date</th>
            </tr>
          </thead>
          <tbody>
            {(summary?.perOrderEarnings || []).length === 0 && (
              <tr>
                <td colSpan={3}>No earnings records yet</td>
              </tr>
            )}

            {(summary?.perOrderEarnings || []).map((record) => (
              <tr key={record?._id}>
                <td>{String(record?.orderId || '').slice(-8).toUpperCase()}</td>
                <td>₹{Number(record?.amount || 0).toFixed(2)}</td>
                <td>{record?.createdAt ? new Date(record.createdAt).toLocaleString() : '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

export default Earnings
