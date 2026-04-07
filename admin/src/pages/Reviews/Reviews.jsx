import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import { SERVICE_ROUTES } from '../../config/services'
import useAdminResource from '../../hooks/useAdminResource'
import { http } from '../../services/http'

const Reviews = () => {
  const navigate = useNavigate()
  const { rows, loading, error, fetchRows } = useAdminResource({ endpoint: `${SERVICE_ROUTES.reviews}/restaurants` })
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('ALL')
  const [minRating, setMinRating] = useState('0')
  const [selected, setSelected] = useState(null)
  const [restaurantReviews, setRestaurantReviews] = useState([])
  const [detailsLoading, setDetailsLoading] = useState(false)

  const renderRating = (value) => {
    const score = Math.max(0, Math.min(5, Number(value || 0)))
    const filled = Math.round(score)
    return `${'★'.repeat(filled)}${'☆'.repeat(5 - filled)} (${score.toFixed(1)})`
  }

  const toDateTime = (value) => {
    const date = new Date(value)
    if (Number.isNaN(date.getTime())) return '-'
    return date.toLocaleString()
  }

  const applyFilters = async () => {
    await fetchRows({ q: query, status, minRating })
  }

  const filteredRows = useMemo(() => {
    const q = String(query || '').trim().toLowerCase()
    return (Array.isArray(rows) ? rows : []).filter((row) => {
      if (status !== 'ALL' && String(row?.status || '').toUpperCase() !== status) return false
      if (Number(minRating) > 0 && Number(row?.avgRating || 0) < Number(minRating)) return false
      if (!q) return true
      return `${row?.name || ''} ${row?.cuisine || ''}`.toLowerCase().includes(q)
    })
  }, [rows, query, status, minRating])

  const openRestaurantReviews = async (row) => {
    try {
      setDetailsLoading(true)
      const response = await http.get(`${SERVICE_ROUTES.reviews}/restaurants/${row.id}`)
      const payload = response?.data?.data || {}
      setSelected(payload.restaurant || row)
      setRestaurantReviews(Array.isArray(payload.reviews) ? payload.reviews : [])
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to load restaurant reviews')
    } finally {
      setDetailsLoading(false)
    }
  }

  const forwardReview = async (review) => {
    if (!selected?.id) return
    try {
      await http.post(`${SERVICE_ROUTES.reviews}/forward`, {
        restaurantId: selected.id,
        sourceType: 'RESTAURANT',
        reviewId: review.id,
        customerName: review.customerName,
        rating: review.rating,
        comment: review.comment
      })
      toast.success('Review forwarded to restaurant')
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not forward review')
    }
  }

  return (
    <section className='module-page'>
      <div className='module-header'>
        <h2>Review Monitoring</h2>
        <p>Browse restaurant ratings, open reviews popup, and drill down into menu item reviews.</p>
      </div>

      <div className='toolbar'>
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder='Search restaurant or cuisine' />
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value='ALL'>All Status</option>
          <option value='ACTIVE'>Active</option>
          <option value='PENDING_APPROVAL'>Pending</option>
          <option value='SUSPENDED'>Suspended</option>
        </select>
        <select value={minRating} onChange={(e) => setMinRating(e.target.value)}>
          <option value='0'>All Ratings</option>
          <option value='3'>3★ and above</option>
          <option value='4'>4★ and above</option>
          <option value='4.5'>4.5★ and above</option>
        </select>
        <button onClick={applyFilters}>Apply</button>
      </div>

      {loading ? <p>Loading restaurants...</p> : null}
      {!loading && error ? <p className='empty-state'>{error}</p> : null}

      {!loading && !error ? (
        filteredRows.length ? (
          <div className='table-wrap'>
            <table className='admin-table'>
              <thead>
                <tr>
                  <th>Restaurant</th>
                  <th>Cuisine</th>
                  <th>Status</th>
                  <th>Avg Rating</th>
                  <th>Review Count</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredRows.map((row) => (
                  <tr key={row.id}>
                    <td>{row.name}</td>
                    <td>{row.cuisine || '-'}</td>
                    <td>{row.status}</td>
                    <td>{renderRating(row.avgRating)}</td>
                    <td>{row.reviewCount}</td>
                    <td>
                      <div className='row-actions'>
                        <button className='table-action' onClick={() => openRestaurantReviews(row)}>Restaurant Reviews</button>
                        <button className='table-action' onClick={() => navigate(`/reviews/menu/${row.id}`)}>Menu</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className='empty-state'>No restaurants found</p>
      ) : null}

      {selected ? (
        <div className='modal-overlay' onClick={() => setSelected(null)}>
          <div className='modal-card' onClick={(e) => e.stopPropagation()}>
            <div className='modal-header'>
              <h3>{selected.name} • Reviews</h3>
              <button className='table-action danger' onClick={() => setSelected(null)}>Close</button>
            </div>

            {detailsLoading ? <p>Loading reviews...</p> : null}
            {!detailsLoading && !restaurantReviews.length ? <p className='empty-state'>No restaurant reviews</p> : null}

            {!detailsLoading && restaurantReviews.length ? (
              <div className='table-wrap'>
                <table className='admin-table'>
                  <thead>
                    <tr>
                      <th>Customer</th>
                      <th>Rating</th>
                      <th>Comment</th>
                      <th>Created</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {restaurantReviews.map((review) => (
                      <tr key={review.id}>
                        <td>{review.customerName}</td>
                        <td>{renderRating(review.rating)}</td>
                        <td>{review.comment || '-'}</td>
                        <td>{toDateTime(review.createdAt)}</td>
                        <td>
                          <button className='table-action' onClick={() => forwardReview(review)}>Forward</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </section>
  )
}

export default Reviews
