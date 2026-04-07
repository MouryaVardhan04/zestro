import { useEffect, useMemo, useState } from 'react'
import { API_GATEWAY_URL, SERVICE_ROUTES } from '../config/services'
import { http } from '../services/http'
import { useAuth } from '../context/AuthContext'

function Nearby() {
  const { partner } = useAuth()
  const [nearbyRestaurants, setNearbyRestaurants] = useState([])

  const partnerCity = useMemo(() => {
    const raw = partner?.city || partner?.address?.city || partner?.address?.district || ''
    return String(raw || '').trim()
  }, [partner])

  const resolveLogo = (logo) => {
    if (!logo) return 'https://via.placeholder.com/60?text=Logo'
    if (/^https?:\/\//i.test(logo)) return logo
    if (logo.startsWith('/images/')) return `${API_GATEWAY_URL}${logo}`
    return `${API_GATEWAY_URL}/images/${encodeURIComponent(String(logo).replace(/^uploads\//, ''))}`
  }

  useEffect(() => {
    const fetchNearby = async () => {
      try {
        const restaurantsRes = await http.get(`${SERVICE_ROUTES.partner}/restaurants`)
        setNearbyRestaurants(Array.isArray(restaurantsRes?.data?.data) ? restaurantsRes.data.data : [])
      } catch {
        setNearbyRestaurants([])
      }
    }

    fetchNearby()
  }, [])

  return (
    <section className="page">
      <div className="dashboard-hero">
        <div>
          <h3>Nearby Restaurants</h3>
          <p className="muted">Showing restaurants in {partnerCity || 'your city'}.</p>
        </div>
        <div className="hero-meta">
          <span className="status-pill">City: {partnerCity || 'Not set'}</span>
        </div>
      </div>

      <div className="form-card">
        {nearbyRestaurants.length ? (
          <div className="restaurant-grid">
            {nearbyRestaurants.map((item) => (
              <article className="restaurant-card" key={item.id}>
                <img src={resolveLogo(item.logo)} alt={item.name} />
                <div>
                  <h5>{item.name}</h5>
                  <p className="muted">{item.cuisine || 'Cuisine not set'}</p>
                  <p className="muted">{item.address || '-'}</p>
                  <p className="muted">⭐ {Number(item.rating || 0).toFixed(1)} ({item.reviewCount || 0})</p>
                  <span className={`status-pill ${item.isOpen ? '' : 'danger'}`}>{item.isOpen ? 'Open' : 'Closed'}</span>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <p className="muted">No nearby restaurants for your city yet.</p>
        )}
      </div>
    </section>
  )
}

export default Nearby
