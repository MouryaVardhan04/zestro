import { useMemo, useState } from 'react'
import { toast } from 'react-toastify'
import DataTable from '../../components/DataTable'
import { API_GATEWAY_URL, SERVICE_ROUTES } from '../../config/services'
import useAdminResource from '../../hooks/useAdminResource'
import { http } from '../../services/http'

const resolveRestaurantLogo = (logo) => {
  if (!logo) return 'https://via.placeholder.com/44?text=Logo'
  if (/^https?:\/\//i.test(logo)) return logo
  if (logo.startsWith('/images/')) return `${API_GATEWAY_URL}${logo}`
  return `${API_GATEWAY_URL}/images/${encodeURIComponent(String(logo).replace(/^uploads\//, ''))}`
}

const Restaurants = () => {
  const { rows, loading, error, fetchRows } = useAdminResource({ endpoint: SERVICE_ROUTES.restaurants })
  const [activeRestaurant, setActiveRestaurant] = useState(null)
  const [nextStatus, setNextStatus] = useState('')
  const [notifyMessage, setNotifyMessage] = useState('')
  const [saving, setSaving] = useState(false)

  const reviewKyc = async (row, approved) => {
    try {
      await http.patch(`${SERVICE_ROUTES.restaurants}/${row.id || row._id}/approval`, { approved })
      toast.success(`Restaurant ${approved ? 'approved' : 'rejected'}`)
      fetchRows()
    } catch {
      toast.error('Action failed')
    }
  }

  const openDetails = (row) => {
    setActiveRestaurant(row)
    setNextStatus(row.status || 'PENDING_APPROVAL')
    setNotifyMessage('')
  }

  const closeDetails = () => {
    setActiveRestaurant(null)
    setNextStatus('')
    setNotifyMessage('')
  }

  const refreshAndKeepModal = async () => {
    const selectedId = activeRestaurant?.id || activeRestaurant?._id
    await fetchRows()
    if (!selectedId) return
    try {
      const response = await http.get(SERVICE_ROUTES.restaurants)
      const latestRows = Array.isArray(response?.data?.data) ? response.data.data : []
      const next = latestRows.find((x) => (x.id || x._id) === selectedId)
      if (next) {
        setActiveRestaurant(next)
        setNextStatus(next.status || 'PENDING_APPROVAL')
      }
    } catch {
      // no-op
    }
  }

  const updateStatus = async () => {
    if (!activeRestaurant) return
    try {
      setSaving(true)
      await http.patch(`${SERVICE_ROUTES.restaurants}/${activeRestaurant.id || activeRestaurant._id}/status`, {
        status: nextStatus
      })
      toast.success('Restaurant status updated')
      await refreshAndKeepModal()
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to update status')
    } finally {
      setSaving(false)
    }
  }

  const sendNotifyMessage = async () => {
    if (!activeRestaurant) return
    if (!notifyMessage.trim()) {
      toast.error('Type a message first')
      return
    }
    try {
      setSaving(true)
      await http.post(`${SERVICE_ROUTES.restaurants}/${activeRestaurant.id || activeRestaurant._id}/notify`, {
        message: notifyMessage.trim()
      })
      toast.success('Message sent to restaurant')
      setNotifyMessage('')
      await refreshAndKeepModal()
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to send message')
    } finally {
      setSaving(false)
    }
  }

  const messageRows = useMemo(() => activeRestaurant?.adminMessages || [], [activeRestaurant])

  const columns = [
    {
      key: 'logo',
      title: 'Logo',
      render: (v) => (
        <img
          src={resolveRestaurantLogo(v)}
          alt='restaurant-logo'
          style={{ width: 44, height: 44, borderRadius: 8, objectFit: 'cover', border: '1px solid #eee' }}
        />
      )
    },
    {
      key: 'name',
      title: 'Restaurant',
      render: (v, row) => (
        <button className='table-action' onClick={() => openDetails(row)}>{v}</button>
      )
    },
    { key: 'city', title: 'City', render: (v) => v || '-' },
    { key: 'cuisine', title: 'Cuisine', render: (v) => v || '-' },
    { key: 'phone', title: 'Phone' },
    {
      key: 'status',
      title: 'Status',
      render: (v) => <span className='status-pill'>{v || '-'}</span>
    },
    {
      key: 'actions',
      title: 'Actions',
      render: (_, row) => {
        const isApproved = String(row.status || '').toUpperCase() === 'ACTIVE'
        return (
          <div className='row-actions'>
            <button className='table-action' onClick={() => openDetails(row)}>View</button>
            <button
              className={`table-action ${isApproved ? 'danger' : ''}`}
              onClick={() => reviewKyc(row, !isApproved)}
            >
              {isApproved ? 'Disapprove' : 'Approve'}
            </button>
          </div>
        )
      }
    }
  ]

  return (
    <section className='module-page'>
      <div className='module-header'>
        <h2>Restaurant Management</h2>
        <p>Onboarding, approvals, rating watch, menu governance and suspension controls.</p>
      </div>
      {loading ? <p>Loading restaurants...</p> : <DataTable columns={columns} rows={rows} empty={error || 'No restaurants found'} />}

      {activeRestaurant && (
        <div className='modal-overlay' onClick={closeDetails}>
          <div className='modal-card restaurant-modal' onClick={(e) => e.stopPropagation()}>
            <div className='modal-header'>
              <h3>{activeRestaurant.name}</h3>
              <button className='table-action danger' onClick={closeDetails}>Close</button>
            </div>

            <div className='restaurant-modal-top'>
              <img
                src={resolveRestaurantLogo(activeRestaurant.logo)}
                alt={activeRestaurant.name}
                className='restaurant-modal-logo'
              />

              <div className='restaurant-modal-meta'>
                <div className='restaurant-modal-grid'>
                  <p><strong>Status:</strong> <span className='status-pill'>{activeRestaurant.status || '-'}</span></p>
                  <p><strong>Rating:</strong> {Number(activeRestaurant.rating || 0).toFixed(1)}</p>
                  <p><strong>City:</strong> {activeRestaurant.city || '-'}</p>
                  <p><strong>Cuisine:</strong> {activeRestaurant.cuisine || '-'}</p>
                  <p><strong>Email:</strong> {activeRestaurant.email || '-'}</p>
                  <p><strong>Phone:</strong> {activeRestaurant.phone || '-'}</p>
                  <p><strong>Operating Hours:</strong> {activeRestaurant.operatingHours || '-'}</p>
                  <p><strong>Delivery Radius:</strong> {activeRestaurant.deliveryRadiusKm || 0} km</p>
                  <p><strong>Open Now:</strong> {activeRestaurant.isOpen ? 'Yes' : 'No'}</p>
                </div>

                <div className='restaurant-address-box'>
                  <h4>Address</h4>
                  <p>{activeRestaurant.address || '-'}</p>
                </div>
              </div>
            </div>

            <div className='form-card restaurant-form-card' style={{ marginTop: 12 }}>
              <h4>Update Status</h4>
              <div className='row-actions'>
                <button
                  type='button'
                  className={`table-action ${nextStatus === 'ACTIVE' ? '' : 'danger'}`}
                  onClick={() => setNextStatus(nextStatus === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE')}
                >
                  {nextStatus === 'ACTIVE' ? 'Disapprove' : 'Approve'}
                </button>
                <button
                  type='button'
                  className={`table-action ${nextStatus === 'PENDING_APPROVAL' ? '' : 'danger'}`}
                  onClick={() => setNextStatus('PENDING_APPROVAL')}
                >
                  Set Pending
                </button>
              </div>
              <button type='button' onClick={updateStatus} disabled={saving}>Save Status</button>
            </div>

            <div className='form-card restaurant-form-card' style={{ marginTop: 12 }}>
              <h4>Notify Restaurant</h4>
              <textarea
                rows={3}
                value={notifyMessage}
                onChange={(e) => setNotifyMessage(e.target.value)}
                placeholder='Type your message to restaurant'
              />
              <button type='button' onClick={sendNotifyMessage} disabled={saving}>Send Message</button>
            </div>

            <div style={{ marginTop: 12 }}>
              <h4>Recent Admin Messages</h4>
              {!messageRows.length ? (
                <p className='empty-state'>No messages yet</p>
              ) : (
                <div className='table-wrap'>
                  <table className='admin-table'>
                    <thead>
                      <tr>
                        <th>Message</th>
                        <th>Sent By</th>
                        <th>Sent At</th>
                      </tr>
                    </thead>
                    <tbody>
                      {messageRows.map((msg, index) => (
                        <tr key={index}>
                          <td>{msg.message}</td>
                          <td>{msg.senderType === 'restaurant' ? 'Restaurant' : (msg.sentBy || 'Admin')}</td>
                          <td>{msg.sentAt ? new Date(msg.sentAt).toLocaleString() : '-'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

export default Restaurants
