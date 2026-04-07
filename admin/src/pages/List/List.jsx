import React, { useEffect, useMemo, useState } from 'react'
import './List.css'
import { url, currency } from '../../assets/assets'
import { toast } from 'react-toastify'
import { http } from '../../services/http'
import { API_GATEWAY_URL, SERVICE_ROUTES } from '../../config/services'

const resolveRestaurantLogo = (logo) => {
  if (!logo) return 'https://via.placeholder.com/48?text=Logo'
  if (/^https?:\/\//i.test(logo)) return logo
  if (logo.startsWith('/images/')) return `${API_GATEWAY_URL}${logo}`
  return `${API_GATEWAY_URL}/images/${encodeURIComponent(String(logo).replace(/^uploads\//, ''))}`
}

const DetailRow = ({ label, value }) => (
  <div className='detail-row'>
    <span className='detail-label'>{label}</span>
    <span className='detail-value'>{value}</span>
  </div>
)

const List = () => {
  const [loading, setLoading] = useState(true)
  const [restaurants, setRestaurants] = useState([])
  const [menuItems, setMenuItems] = useState([])
  const [selectedRestaurantId, setSelectedRestaurantId] = useState('')
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('ALL')
  const [activeItem, setActiveItem] = useState(null)

  const fetchData = async () => {
    try {
      setLoading(true)
      const [restaurantRes, foodRes] = await Promise.all([
        http.get(SERVICE_ROUTES.restaurants),
        http.get('/api/food/list')
      ])

      const restaurantRows = Array.isArray(restaurantRes?.data?.data) ? restaurantRes.data.data : []
      const foodRows = Array.isArray(foodRes?.data?.data) ? foodRes.data.data : []

      setRestaurants(restaurantRows)
      setMenuItems(foodRows)

      if (restaurantRows.length && !selectedRestaurantId) {
        setSelectedRestaurantId(restaurantRows[0].id || restaurantRows[0]._id)
      }
    } catch (error) {
      toast.error(error?.response?.data?.message || 'Failed to load menu data')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  const restaurantById = useMemo(() => {
    const map = new Map()
    restaurants.forEach((r) => map.set(String(r.id || r._id), r))
    return map
  }, [restaurants])

  const selectedRestaurant = restaurantById.get(String(selectedRestaurantId)) || null

  const restaurantMenuItems = useMemo(
    () => menuItems.filter((item) => String(item.restaurantId || '') === String(selectedRestaurantId || '')),
    [menuItems, selectedRestaurantId]
  )

  const categoryOptions = useMemo(
    () => ['ALL', ...Array.from(new Set(restaurantMenuItems.map((item) => item.category || item.catalog).filter(Boolean)))],
    [restaurantMenuItems]
  )

  useEffect(() => {
    setCategoryFilter('ALL')
  }, [selectedRestaurantId])

  const filteredMenu = useMemo(() => {
    const keyword = search.trim().toLowerCase()
    return restaurantMenuItems.filter((item) => {
      const bySearch = !keyword || [item.name, item.category, item.subCategory, item.catalog, item.description]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(keyword)
      const byCategory = categoryFilter === 'ALL' || (item.category || item.catalog) === categoryFilter
      return bySearch && byCategory
    })
  }, [restaurantMenuItems, search, categoryFilter])

  const getRestaurantItemCount = (restaurantId) => {
    const id = String(restaurantId || '')
    return menuItems.filter((item) => String(item.restaurantId || '') === id).length
  }

  return (
    <section className='module-page menu-page'>
      <div className='module-header'>
        <h2>Menu</h2>
        <p>Select a restaurant to view its menu. Click an item to see complete details.</p>
      </div>

      {loading ? (
        <p>Loading menu data...</p>
      ) : (
        <div className='menu-layout'>
          <aside className='restaurant-list-panel'>
            <h3>Restaurants</h3>
            {!restaurants.length ? (
              <p className='empty-state'>No restaurants found</p>
            ) : (
              <div className='restaurant-list'>
                {restaurants.map((restaurant) => {
                  const rid = restaurant.id || restaurant._id
                  const active = String(selectedRestaurantId) === String(rid)
                  return (
                    <button
                      key={rid}
                      type='button'
                      className={`restaurant-list-item ${active ? 'active' : ''}`}
                      onClick={() => setSelectedRestaurantId(rid)}
                    >
                      <img
                        src={resolveRestaurantLogo(restaurant.logo)}
                        alt={restaurant.name}
                      />
                      <div>
                        <h4>{restaurant.name}</h4>
                        <p>{restaurant.phone || '-'}</p>
                        <small>
                          <span className='status-pill'>{restaurant.status}</span>
                          <span className='count-text'>{getRestaurantItemCount(rid)} items</span>
                        </small>
                      </div>
                    </button>
                  )
                })}
              </div>
            )}
          </aside>

          <div className='restaurant-menu-panel'>
            <div className='toolbar'>
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder='Search in selected restaurant menu'
              />
              <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
                {categoryOptions.map((option) => (
                  <option key={option} value={option}>{option === 'ALL' ? 'All Categories' : option}</option>
                ))}
              </select>
            </div>

            <div className='selected-restaurant-meta'>
              <h3>{selectedRestaurant?.name || 'Select a restaurant'}</h3>
              <p>
                {selectedRestaurant ? (
                  <>
                    <span className='status-pill'>{selectedRestaurant.status}</span>
                    <span className='count-text'>Rating {Number(selectedRestaurant.rating || 0).toFixed(1)}</span>
                  </>
                ) : 'No restaurant selected'}
              </p>
            </div>

            <div className='menu-card-grid'>
              {filteredMenu.map((item) => (
                <button key={item._id} className='menu-card' type='button' onClick={() => setActiveItem(item)}>
                  <img src={`${url}/images/${item.image}`} alt={item.name} />
                  <div className='menu-card-content'>
                    <h4>{item.name}</h4>
                    <p>{item.category || item.catalog || '-'}</p>
                    <div className='menu-card-meta'>
                      <p>{currency}{item.price}</p>
                      <small className={`food-type-badge ${item.veg !== false ? 'veg' : 'nonveg'}`}>
                        {item.veg !== false ? '🟢 Veg' : '🔴 Non-Veg'}
                      </small>
                      <small className={item.available ? 'tag-ok' : 'tag-off'}>{item.available ? 'Available' : 'Unavailable'}</small>
                    </div>
                  </div>
                </button>
              ))}

              {!filteredMenu.length && <p className='empty-state'>No menu items for this restaurant</p>}
            </div>
          </div>
        </div>
      )}

      {activeItem && (
        <div className='modal-overlay' onClick={() => setActiveItem(null)}>
          <div className='modal-card menu-item-modal' onClick={(e) => e.stopPropagation()}>
            <div className='modal-header'>
              <h3>{activeItem.name}</h3>
              <button className='table-action danger' type='button' onClick={() => setActiveItem(null)}>Close</button>
            </div>

            <div className='menu-item-modal-body'>
              <div className='menu-item-modal-left'>
                <div className='menu-item-image-badges'>
                  {activeItem.tags ? <span className='image-badge'>{activeItem.tags}</span> : null}
                  <span className='image-badge rating-badge'>★ {Number(activeItem.rating || selectedRestaurant?.rating || 0).toFixed(1)}</span>
                </div>
                <img className='menu-item-modal-image' src={`${url}/images/${activeItem.image}`} alt={activeItem.name} />
              </div>

              <div className='menu-item-modal-right'>
                <div className='menu-item-meta-grid'>
                  <DetailRow label='Restaurant' value={selectedRestaurant?.name || '-'} />
                  <DetailRow label='Price' value={`${currency}${activeItem.price}`} />
                  <DetailRow label='Category' value={activeItem.category || activeItem.catalog || '-'} />
                  <DetailRow label='Sub Category' value={activeItem.subCategory || '-'} />
                  <DetailRow label='Food Type' value={activeItem.veg !== false ? '🟢 Vegetarian' : '🔴 Non-Vegetarian'} />
                  <DetailRow label='Availability' value={activeItem.available ? 'Available' : 'Not Available'} />
                  <DetailRow label='Discount' value={`${Number(activeItem.discountPct || 0)}%`} />
                </div>

                <div className='menu-item-description'>
                  <h4>Description</h4>
                  <p>{activeItem.description || '-'}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

export default List
