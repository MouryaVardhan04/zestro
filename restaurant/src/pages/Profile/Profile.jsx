import { useEffect, useState } from 'react'
import { toast } from 'react-toastify'
import { SERVICE_ROUTES } from '../../config/services'
import { http } from '../../services/http'
import './Profile.css'

const parseOperatingHours = (value = '') => {
  const raw = String(value || '')
  const parts = raw.split('-').map((p) => p.trim())
  if (parts.length >= 2) {
    return { openTime: parts[0], closeTime: parts[1] }
  }
  return { openTime: '', closeTime: '' }
}

const formatOperatingHours = (openTime, closeTime) => {
  if (openTime && closeTime) return `${openTime} - ${closeTime}`
  if (openTime) return openTime
  if (closeTime) return closeTime
  return ''
}

const Profile = () => {
  const [profile, setProfile] = useState({
    name: '',
    cuisine: '',
    description: '',
    tags: [],
    email: '',
    phone: '',
    address: '',
    operatingHours: '',
    deliveryRadiusKm: 5,
    isOpen: true,
    isDiningAvailable: true,
    rating: 0,
    reviewCount: 0
  })
  const [tagsInput, setTagsInput] = useState('')
  const [timeSlots, setTimeSlots] = useState({ openTime: '', closeTime: '' })
  const [menuItems, setMenuItems] = useState([])
  const [isEdit, setIsEdit] = useState(false)

  const fetchMenuItems = async () => {
    try {
      const response = await http.get(`${SERVICE_ROUTES.menu}/restaurant/list`)
      setMenuItems(response.data?.data || [])
    } catch {
      setMenuItems([])
    }
  }

  useEffect(() => {
    http.get(`${SERVICE_ROUTES.restaurant}/me`)
      .then((res) => {
        const incoming = res.data?.data || res.data || {}
        setProfile((p) => ({ ...p, ...incoming }))
        setTagsInput(Array.isArray(incoming.tags) ? incoming.tags.join(', ') : '')
        setTimeSlots(parseOperatingHours(incoming.operatingHours))
      })
      .catch(() => {})

    fetchMenuItems()
  }, [])

  const save = async (e) => {
    e.preventDefault()
    try {
      await http.put(`${SERVICE_ROUTES.restaurant}/me`, {
        ...profile,
        tags: tagsInput
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean),
        operatingHours: formatOperatingHours(timeSlots.openTime, timeSlots.closeTime)
      })
      toast.success('Profile updated')
      setIsEdit(false)
    } catch {
      toast.error('Could not update profile')
    }
  }

  const toggleItemAvailability = async (item) => {
    try {
      const response = await http.post(`${SERVICE_ROUTES.menu}/restaurant/update-availability`, {
        id: item._id,
        available: !item.available
      })
      if (response.data?.success) {
        fetchMenuItems()
      }
    } catch {
      toast.error('Could not update item availability')
    }
  }

  return (
    <section className='module-page'>
      <div className='module-header'>
        <h2>Restaurant Profile</h2>
        <p>View and edit business info, working hours, cuisine, open/close state, and menu availability.</p>
      </div>
      <form className='form-card profile-form' onSubmit={save}>
        <div className='row-actions'>
          <button type='button' className='table-action' onClick={() => setIsEdit((prev) => !prev)}>
            {isEdit ? 'Cancel Edit' : 'Edit Profile'}
          </button>
          {isEdit && <button type='submit'>Save Profile</button>}
        </div>

        <div className='profile-grid'>
          <div className='profile-stat-tile'>
            <label>Average Rating</label>
            <p>⭐ {Number(profile.rating || 0).toFixed(1)}</p>
            <small>{Number(profile.reviewCount || 0)} reviews</small>
          </div>
          <div className='profile-field'>
            <label>Restaurant Name</label>
            <input disabled={!isEdit} value={profile.name} onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))} />
          </div>
          <div className='profile-field'>
            <label>Email</label>
            <input disabled value={profile.email || ''} />
          </div>
          <div className='profile-field'>
            <label>Cuisine</label>
            <input disabled={!isEdit} value={profile.cuisine} onChange={(e) => setProfile((p) => ({ ...p, cuisine: e.target.value }))} />
          </div>
          <div className='profile-field full-width'>
            <label>Description</label>
            <textarea
              disabled={!isEdit}
              rows={3}
              value={profile.description || ''}
              onChange={(e) => setProfile((p) => ({ ...p, description: e.target.value }))}
            />
          </div>
          <div className='profile-field full-width'>
            <label>Tags (comma separated)</label>
            <input
              disabled={!isEdit}
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              placeholder='Family, Fast Delivery, Budget Friendly'
            />
            <div className='profile-tags-wrap'>
              {(tagsInput
                .split(',')
                .map((item) => item.trim())
                .filter(Boolean)
              ).map((tag) => (
                <span key={tag} className='profile-tag-pill'>{tag}</span>
              ))}
            </div>
          </div>
          <div className='profile-field'>
            <label>Phone</label>
            <input disabled={!isEdit} value={profile.phone} onChange={(e) => setProfile((p) => ({ ...p, phone: e.target.value }))} />
          </div>
          <div className='profile-field full-width'>
            <label>Address</label>
            <textarea disabled rows={4} value={profile.address} />
          </div>
          <div className='profile-field full-width'>
            <label>Operating Hours</label>
            <div className='profile-time-grid'>
              <input
                disabled={!isEdit}
                type='time'
                value={timeSlots.openTime}
                onChange={(e) => setTimeSlots((prev) => ({ ...prev, openTime: e.target.value }))}
              />
              <input
                disabled={!isEdit}
                type='time'
                value={timeSlots.closeTime}
                onChange={(e) => setTimeSlots((prev) => ({ ...prev, closeTime: e.target.value }))}
              />
            </div>
          </div>
          <div className='profile-field'>
            <label>Delivery Radius (km)</label>
            <input disabled={!isEdit} type='number' value={profile.deliveryRadiusKm} onChange={(e) => setProfile((p) => ({ ...p, deliveryRadiusKm: Number(e.target.value) }))} />
          </div>
          <div className='profile-field profile-open-field'>
            <label className='checkbox-row'>
              <input disabled={!isEdit} type='checkbox' checked={profile.isOpen} onChange={(e) => setProfile((p) => ({ ...p, isOpen: e.target.checked }))} />
              Restaurant Open
            </label>
            <label className='checkbox-row'>
              <input disabled={!isEdit} type='checkbox' checked={profile.isDiningAvailable} onChange={(e) => setProfile((p) => ({ ...p, isDiningAvailable: e.target.checked }))} />
              Dining Available
            </label>
          </div>
        </div>
      </form>

      <div className='module-header' style={{ marginTop: 16 }}>
        <h2>Menu Item Availability</h2>
        <p>Toggle each food item available / out of stock.</p>
      </div>
      <div className='table-wrap'>
        <table className='restaurant-table'>
          <thead>
            <tr>
              <th>Item</th>
              <th>Catalog</th>
              <th>Sub Category</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {menuItems.map((item) => (
              <tr key={item._id}>
                <td>{item.name}</td>
                <td>{item.catalog || '-'}</td>
                <td>{item.subCategory || item.category || '-'}</td>
                <td>
                  <button
                    className={`table-action ${item.available ? '' : 'danger'}`}
                    onClick={() => toggleItemAvailability(item)}
                    type='button'
                  >
                    {item.available ? 'Available' : 'Out of stock'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

export default Profile
