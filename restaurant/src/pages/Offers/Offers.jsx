import { useState } from 'react'
import { toast } from 'react-toastify'
import DataTable from '../../components/DataTable'
import { SERVICE_ROUTES } from '../../config/services'
import useRestaurantResource from '../../hooks/useRestaurantResource'
import { http } from '../../services/http'
import './Offers.css'

const defaultOffer = {
  code: '',
  title: '',
  description: '',
  discountType: 'PERCENTAGE',
  discountValue: 10,
  maxDiscount: 200,
  minOrderValue: 199,
  totalLimit: 1000,
  perUserLimit: 1,
  startDate: '',
  endDate: '',
  isActive: true
}

const Offers = () => {
  const { rows, loading, error, fetchRows } = useRestaurantResource({ endpoint: SERVICE_ROUTES.offers })
  const [offer, setOffer] = useState(defaultOffer)
  const [editingId, setEditingId] = useState('')

  const toPayload = () => ({
    code: offer.code.trim().toUpperCase(),
    title: offer.title.trim(),
    description: offer.description,
    discount: {
      type: offer.discountType,
      value: Number(offer.discountValue || 0),
      maxDiscount: Number(offer.maxDiscount || 0)
    },
    conditions: {
      minOrderValue: Number(offer.minOrderValue || 0),
      applicableCategories: [],
      applicableRestaurants: [],
      userType: 'ALL',
      paymentMethods: ['CARD', 'UPI', 'COD']
    },
    usage: {
      totalLimit: Number(offer.totalLimit || 0),
      usedCount: 0,
      perUserLimit: Number(offer.perUserLimit || 1)
    },
    validity: {
      startDate: offer.startDate || new Date().toISOString(),
      endDate: offer.endDate || new Date().toISOString(),
      validDays: []
    },
    status: {
      isActive: Boolean(offer.isActive),
      isDeleted: false
    }
  })

  const saveOffer = async (e) => {
    e.preventDefault()
    try {
      if (editingId) {
        await http.put(`${SERVICE_ROUTES.offers}/${editingId}`, toPayload())
        toast.success('Offer updated')
      } else {
        await http.post(SERVICE_ROUTES.offers, toPayload())
        toast.success('Offer created')
      }
      setOffer(defaultOffer)
      setEditingId('')
      fetchRows()
    } catch {
      toast.error('Could not save offer')
    }
  }

  const editOffer = (row) => {
    setEditingId(row._id)
    setOffer({
      code: row?.code || '',
      title: row?.title || '',
      description: row?.description || '',
      discountType: row?.discount?.type || 'PERCENTAGE',
      discountValue: Number(row?.discount?.value || 0),
      maxDiscount: Number(row?.discount?.maxDiscount || 0),
      minOrderValue: Number(row?.conditions?.minOrderValue || 0),
      totalLimit: Number(row?.usage?.totalLimit || 0),
      perUserLimit: Number(row?.usage?.perUserLimit || 1),
      startDate: row?.validity?.startDate ? new Date(row.validity.startDate).toISOString().slice(0, 10) : '',
      endDate: row?.validity?.endDate ? new Date(row.validity.endDate).toISOString().slice(0, 10) : '',
      isActive: Boolean(row?.status?.isActive)
    })
  }

  const cancelEdit = () => {
    setEditingId('')
    setOffer(defaultOffer)
  }

  const toggleOfferStatus = async (row) => {
    try {
      await http.put(`${SERVICE_ROUTES.offers}/${row._id}`, {
        status: { isActive: !row?.status?.isActive }
      })
      toast.success(`Offer ${row?.status?.isActive ? 'disabled' : 'enabled'}`)
      fetchRows()
    } catch {
      toast.error('Status update failed')
    }
  }

  const deleteOffer = async (row) => {
    try {
      await http.delete(`${SERVICE_ROUTES.offers}/${row._id}`)
      toast.success('Offer deleted')
      fetchRows()
    } catch {
      toast.error('Could not delete offer')
    }
  }

  const columns = [
    { key: 'title', title: 'Discount Title' },
    {
      key: 'discountType',
      title: 'Discount Type',
      render: (_, row) => row?.discount?.type || '-'
    },
    {
      key: 'discountValue',
      title: 'Value',
      render: (_, row) => {
        const type = row?.discount?.type || 'PERCENTAGE'
        const value = Number(row?.discount?.value || 0)
        if (type === 'FREE_DELIVERY') return 'FREE DELIVERY'
        if (type === 'FLAT') return `₹${value}`
        return `${value}%`
      }
    },
    {
      key: 'totalLimit',
      title: 'Total Limit',
      render: (_, row) => Number(row?.usage?.totalLimit || 0)
    },
    {
      key: 'currentAvailable',
      title: 'Current Available',
      render: (_, row) => {
        const total = Number(row?.usage?.totalLimit || 0)
        const used = Number(row?.usage?.usedCount || 0)
        return Math.max(total - used, 0)
      }
    },
    {
      key: 'status',
      title: 'Status',
      render: (_, row) => (row?.status?.isActive ? 'Active' : 'Inactive')
    },
    {
      key: 'action',
      title: 'Action',
      render: (_, row) => (
        <div className='row-actions'>
          <button type='button' className='table-action' onClick={() => editOffer(row)}>Edit</button>
          <button className='table-action' onClick={() => toggleOfferStatus(row)}>{row?.status?.isActive ? 'Disable' : 'Enable'}</button>
          <button className='table-action danger' onClick={() => deleteOffer(row)}>Delete</button>
        </div>
      )
    }
  ]

  return (
    <section className='module-page offers-page'>
      <div className='module-header'>
        <h2>Offers & Discounts</h2>
        <p>Create coupons, combo offers and campaign discounts.</p>
      </div>

      <form className='form-card offers-form' onSubmit={saveOffer}>
        <div className='offers-grid-two'>
          <div className='flex-col'>
            <label>Code</label>
            <input value={offer.code} onChange={(e) => setOffer((p) => ({ ...p, code: e.target.value }))} required />
          </div>
          <div className='flex-col'>
            <label>Title</label>
            <input value={offer.title} onChange={(e) => setOffer((p) => ({ ...p, title: e.target.value }))} required />
          </div>
          <div className='flex-col offer-field-full'>
            <label>Description</label>
            <textarea rows={3} value={offer.description} onChange={(e) => setOffer((p) => ({ ...p, description: e.target.value }))} />
          </div>
          <div className='flex-col'>
            <label>Discount Type</label>
            <select value={offer.discountType} onChange={(e) => setOffer((p) => ({ ...p, discountType: e.target.value }))}>
              <option value='PERCENTAGE'>PERCENTAGE</option>
              <option value='FLAT'>FLAT</option>
              <option value='FREE_DELIVERY'>FREE DELIVERY</option>
            </select>
          </div>
          <div className='flex-col'>
            <label>Discount Value</label>
            <input type='number' value={offer.discountValue} onChange={(e) => setOffer((p) => ({ ...p, discountValue: Number(e.target.value) }))} required />
          </div>
          <div className='flex-col'>
            <label>Max Discount</label>
            <input type='number' value={offer.maxDiscount} onChange={(e) => setOffer((p) => ({ ...p, maxDiscount: Number(e.target.value) }))} />
          </div>
          <div className='flex-col'>
            <label>Minimum Order Value</label>
            <input type='number' value={offer.minOrderValue} onChange={(e) => setOffer((p) => ({ ...p, minOrderValue: Number(e.target.value) }))} required />
          </div>
          <div className='flex-col'>
            <label>Total Usage Limit</label>
            <input type='number' value={offer.totalLimit} onChange={(e) => setOffer((p) => ({ ...p, totalLimit: Number(e.target.value) }))} />
          </div>
          <div className='flex-col'>
            <label>Per User Limit</label>
            <input type='number' value={offer.perUserLimit} onChange={(e) => setOffer((p) => ({ ...p, perUserLimit: Number(e.target.value) }))} />
          </div>
          <div className='flex-col'>
            <label>Start Date</label>
            <input type='date' value={offer.startDate} onChange={(e) => setOffer((p) => ({ ...p, startDate: e.target.value }))} />
          </div>
          <div className='flex-col'>
            <label>End Date</label>
            <input type='date' value={offer.endDate} onChange={(e) => setOffer((p) => ({ ...p, endDate: e.target.value }))} />
          </div>
          <label className='checkbox-row offer-field-full'>
            <input type='checkbox' checked={offer.isActive} onChange={(e) => setOffer((p) => ({ ...p, isActive: e.target.checked }))} />
            Active
          </label>
        </div>
        <div className='offer-actions'>
          <button className='offer-submit-btn' type='submit'>{editingId ? 'Update Offer' : 'Create Offer'}</button>
          {editingId && <button className='table-action danger' type='button' onClick={cancelEdit}>Cancel Edit</button>}
        </div>
      </form>

      <div className='module-header offer-list-header'>
        <h2>All Discounts ({rows.length})</h2>
      </div>

      <div className='offers-list-wrap'>
        {loading && !rows.length ? <p>Loading offers...</p> : <DataTable columns={columns} rows={rows} empty={error || 'No discounts found'} />}
      </div>
    </section>
  )
}

export default Offers
