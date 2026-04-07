import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { toast } from 'react-toastify'
import { SERVICE_ROUTES } from '../../config/services'
import { http } from '../../services/http'

const MenuReviews = () => {
  const { restaurantId } = useParams()
  const navigate = useNavigate()
  const [restaurantName, setRestaurantName] = useState('Restaurant')
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(false)
  const [selectedFood, setSelectedFood] = useState(null)
  const [foodReviews, setFoodReviews] = useState([])
  const [foodLoading, setFoodLoading] = useState(false)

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

  const fetchMenu = async () => {
    try {
      setLoading(true)
      const response = await http.get(`${SERVICE_ROUTES.reviews}/restaurants/${restaurantId}/menu`)
      const payload = response?.data?.data || {}
      setRestaurantName(payload.restaurantName || 'Restaurant')
      setItems(Array.isArray(payload.items) ? payload.items : [])
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to load menu ratings')
      setItems([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchMenu()
  }, [restaurantId])

  const openFoodReviews = async (item) => {
    try {
      setFoodLoading(true)
      const response = await http.get(`${SERVICE_ROUTES.reviews}/foods/${item.id}`)
      const payload = response?.data?.data || {}
      setSelectedFood(payload.food || item)
      setFoodReviews(Array.isArray(payload.reviews) ? payload.reviews : [])
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to load food reviews')
    } finally {
      setFoodLoading(false)
    }
  }

  const forwardFoodReview = async (review) => {
    if (!selectedFood?.restaurantId || !selectedFood?.id) return
    try {
      await http.post(`${SERVICE_ROUTES.reviews}/forward`, {
        restaurantId: selectedFood.restaurantId,
        sourceType: 'FOOD',
        reviewId: review.id,
        customerName: review.customerName,
        rating: review.rating,
        comment: review.comment,
        foodName: selectedFood.name
      })
      toast.success('Review forwarded to restaurant')
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not forward review')
    }
  }

  return (
    <section className='module-page'>
      <div className='module-header'>
        <h2>{restaurantName} • Menu Ratings</h2>
        <p>Click a food item to see all reviews and forward any review to restaurant.</p>
      </div>

      <div className='toolbar'>
        <button onClick={() => navigate('/reviews')}>Back to Restaurants</button>
        <button onClick={fetchMenu} disabled={loading}>{loading ? 'Refreshing...' : 'Refresh'}</button>
      </div>

      {loading ? <p>Loading food items...</p> : null}
      {!loading && !items.length ? <p className='empty-state'>No food items found</p> : null}

      {!loading && items.length ? (
        <div className='table-wrap'>
          <table className='admin-table'>
            <thead>
              <tr>
                <th>Food Item</th>
                <th>Avg Rating</th>
                <th>Review Count</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <td>{item.name}</td>
                  <td>{renderRating(item.avgRating)}</td>
                  <td>{item.reviewCount}</td>
                  <td>
                    <button className='table-action' onClick={() => openFoodReviews(item)}>Food Reviews</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      {selectedFood ? (
        <div className='modal-overlay' onClick={() => setSelectedFood(null)}>
          <div className='modal-card' onClick={(e) => e.stopPropagation()}>
            <div className='modal-header'>
              <h3>{selectedFood.name} • Reviews</h3>
              <button className='table-action danger' onClick={() => setSelectedFood(null)}>Close</button>
            </div>

            {foodLoading ? <p>Loading reviews...</p> : null}
            {!foodLoading && !foodReviews.length ? <p className='empty-state'>No food reviews</p> : null}

            {!foodLoading && foodReviews.length ? (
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
                    {foodReviews.map((review) => (
                      <tr key={review.id}>
                        <td>{review.customerName}</td>
                        <td>{renderRating(review.rating)}</td>
                        <td>{review.comment || '-'}</td>
                        <td>{toDateTime(review.createdAt)}</td>
                        <td>
                          <button className='table-action' onClick={() => forwardFoodReview(review)}>Forward</button>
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

export default MenuReviews
