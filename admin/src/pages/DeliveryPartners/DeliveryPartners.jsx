import { useMemo, useState } from 'react'
import { toast } from 'react-toastify'
import DataTable from '../../components/DataTable'
import { API_GATEWAY_URL, SERVICE_ROUTES } from '../../config/services'
import useAdminResource from '../../hooks/useAdminResource'
import { http } from '../../services/http'
import './DeliveryPartners.css'

const DeliveryPartners = () => {
  const { rows, loading, error, fetchRows } = useAdminResource({ endpoint: SERVICE_ROUTES.delivery })
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [activePartner, setActivePartner] = useState(null)
  const [saving, setSaving] = useState(false)

  const resolvePartnerImage = (image) => {
    if (!image) return 'https://via.placeholder.com/200?text=Partner'
    if (/^https?:\/\//i.test(image)) return image
    if (image.startsWith('/images/')) return `${API_GATEWAY_URL}${image}`
    return `${API_GATEWAY_URL}/images/${encodeURIComponent(String(image).replace(/^uploads\//, ''))}`
  }

  const updatePartner = async (row, isActive) => {
    try {
      setSaving(true)
      await http.patch(`${SERVICE_ROUTES.delivery}/${row.id || row._id}/active`, { isActive })
      toast.success(`Partner ${isActive ? 'verified' : 'unverified'}`)
      await refreshAndKeepModal(row)
    } catch {
      toast.error('Failed to update delivery partner')
    } finally {
      setSaving(false)
    }
  }

  const openDetails = (row) => setActivePartner(row)
  const closeDetails = () => setActivePartner(null)

  const refreshAndKeepModal = async (row) => {
    const selectedId = String((row?.id || row?._id || activePartner?.id || activePartner?._id) || '')
    await fetchRows()
    if (!selectedId) return
    try {
      const response = await http.get(SERVICE_ROUTES.delivery)
      const latestRows = Array.isArray(response?.data?.data) ? response.data.data : []
      const next = latestRows.find((item) => String(item.id || item._id) === selectedId)
      if (next) setActivePartner(next)
    } catch {
      // no-op
    }
  }

  const filteredRows = useMemo(() => {
    const value = query.trim().toLowerCase()
    return rows
      .filter((row) => {
        if (statusFilter === 'ACTIVE') return row.isVerified
        if (statusFilter === 'INACTIVE') return !row.isVerified
        return true
      })
      .filter((row) => {
        if (!value) return true
        const haystack = [row.name, row.email, row.phone, row.vehicleNumber]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
        return haystack.includes(value)
      })
  }, [rows, query, statusFilter])

  const stats = useMemo(() => {
    const total = rows.length
    const verified = rows.filter((row) => row.isVerified).length
    const pending = total - verified
    const online = rows.filter((row) => row.isOnline).length
    return { total, verified, pending, online }
  }, [rows])

  const columns = [
    {
      key: 'name',
      title: 'Partner',
      render: (v, row) => (
        <button className='partner-link' onClick={() => openDetails(row)}>
          <div>
            <strong>{v}</strong>
            <small>{row.phone || '-'}</small>
          </div>
        </button>
      )
    },
    {
      key: 'vehicleType',
      title: 'Vehicle',
      render: (v, row) => (
        <span className='muted'>
          {v || '-'} {row.vehicleNumber ? `· ${row.vehicleNumber}` : ''}
        </span>
      )
    },
    {
      key: 'isVerified',
      title: 'Verification',
      render: (v) => (
        <span className={`partner-status ${v ? 'verified' : 'pending'}`}>
          {v ? 'Verified' : 'Pending'}
        </span>
      )
    },
    {
      key: 'isOnline',
      title: 'Live Status',
      render: (v) => (
        <span className={`partner-status ${v ? 'online' : 'offline'}`}>
          {v ? 'Online' : 'Offline'}
        </span>
      )
    },
    {
      key: 'rating',
      title: 'Rating',
      render: (v, row) => `${Number(v || 0).toFixed(1)} (${row.ratingCount || 0})`
    },
    {
      key: 'actions',
      title: 'Action',
      render: (_, row) => (
        <div className='row-actions'>
          <button className='table-action' onClick={() => openDetails(row)}>View</button>
          <button
            className={`table-action ${row.isVerified ? 'danger' : ''}`}
            onClick={() => updatePartner(row, !row.isVerified)}
            disabled={saving}
          >
            {row.isVerified ? 'Revoke' : 'Verify'}
          </button>
        </div>
      )
    }
  ]

  return (
    <section className='module-page'>
      <div className='module-header'>
        <h2>Delivery Partner Management</h2>
        <p>KYC verification, live status tracking, and performance supervision.</p>
      </div>

      <div className='kpi-grid'>
        <div className='kpi-card'>
          <small>Total Partners</small>
          <h3>{stats.total}</h3>
        </div>
        <div className='kpi-card'>
          <small>Verified</small>
          <h3>{stats.verified}</h3>
        </div>
        <div className='kpi-card'>
          <small>Pending</small>
          <h3>{stats.pending}</h3>
        </div>
        <div className='kpi-card'>
          <small>Online Now</small>
          <h3>{stats.online}</h3>
        </div>
      </div>

      <div className='toolbar'>
        <input
          type='text'
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder='Search name, phone, email, vehicle...'
        />
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value='ALL'>All Status</option>
          <option value='ACTIVE'>Verified</option>
          <option value='INACTIVE'>Pending</option>
        </select>
        <button type='button' onClick={() => fetchRows()} disabled={loading}>
          {loading ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      {loading ? <p>Loading partners...</p> : <DataTable columns={columns} rows={filteredRows} empty={error || 'No partners found'} />}

      {activePartner && (
        <div className='modal-overlay' onClick={closeDetails}>
          <div className='modal-card partner-modal' onClick={(e) => e.stopPropagation()}>
            <div className='modal-header'>
              <h3>{activePartner.name}</h3>
              <div className='row-actions'>
                <button
                  className={`table-action ${activePartner.isVerified ? 'danger' : ''}`}
                  onClick={() => updatePartner(activePartner, !activePartner.isVerified)}
                  disabled={saving}
                >
                  {activePartner.isVerified ? 'Revoke Verification' : 'Verify Partner'}
                </button>
                <button className='table-action danger' onClick={closeDetails}>Close</button>
              </div>
            </div>

            <div className='partner-modal-top'>
              <img
                src={resolvePartnerImage(activePartner.profileImage)}
                alt={activePartner.name}
                className='partner-avatar'
              />
              <div className='partner-meta'>
                <div className='partner-meta-grid'>
                  <p><strong>Status:</strong> <span className={`partner-status ${activePartner.isVerified ? 'verified' : 'pending'}`}>{activePartner.isVerified ? 'Verified' : 'Pending'}</span></p>
                  <p><strong>Live:</strong> <span className={`partner-status ${activePartner.isOnline ? 'online' : 'offline'}`}>{activePartner.isOnline ? 'Online' : 'Offline'}</span></p>
                  <p><strong>Email:</strong> {activePartner.email || '-'}</p>
                  <p><strong>Phone:</strong> {activePartner.phone || '-'}</p>
                  <p><strong>Vehicle:</strong> {activePartner.vehicleType || '-'} {activePartner.vehicleNumber ? `(${activePartner.vehicleNumber})` : ''}</p>
                  <p><strong>Aadhaar:</strong> {activePartner.aadhaarNumber || '-'}</p>
                  <p><strong>License:</strong> {activePartner.licenseNumber || '-'}</p>
                  <p><strong>Rating:</strong> {Number(activePartner.rating || 0).toFixed(1)} ({activePartner.ratingCount || 0})</p>
                </div>

                <div className='partner-bank'>
                  <h4>Bank Details</h4>
                  <p><strong>Account Holder:</strong> {activePartner.bankDetails?.accountHolderName || '-'}</p>
                  <p><strong>Account Number:</strong> {activePartner.bankDetails?.accountNumber || '-'}</p>
                  <p><strong>IFSC:</strong> {activePartner.bankDetails?.ifsc || '-'}</p>
                  <p><strong>UPI:</strong> {activePartner.bankDetails?.upiId || '-'}</p>
                </div>
              </div>
            </div>

            <div className='partner-docs'>
              <div className='partner-doc-card'>
                <h4>License Image</h4>
                {activePartner.licenseImage ? (
                  <img
                    src={resolvePartnerImage(activePartner.licenseImage)}
                    alt='License'
                  />
                ) : (
                  <p className='empty-state'>No license image uploaded.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

export default DeliveryPartners
