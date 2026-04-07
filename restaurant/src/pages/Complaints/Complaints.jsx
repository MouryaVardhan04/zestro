import { useState } from 'react'
import { toast } from 'react-toastify'
import './Complaints.css'
import { SERVICE_ROUTES } from '../../config/services'
import useRestaurantResource from '../../hooks/useRestaurantResource'
import { http } from '../../services/http'

const Complaints = () => {
  const { rows, loading, error, fetchRows } = useRestaurantResource({ endpoint: SERVICE_ROUTES.complaints })
  const [replyingId, setReplyingId] = useState('')
  const [drafts, setDrafts] = useState({})

  const sendReply = async (row) => {
    const id = String(row?.id || row?._id || '').trim()
    const defaultApology = 'We apologize for the inconvenience caused for your order and the items. We are working to improve this.'
    const text = String(drafts?.[id] ?? defaultApology).trim()

    if (!id || !text) {
      toast.error('Please type apology/reply message')
      return
    }

    try {
      setReplyingId(id)
      await http.post(`${SERVICE_ROUTES.complaints}/${id}/reply`, { message: text })
      toast.success('Reply sent to customer')
      setDrafts((prev) => ({ ...prev, [id]: '' }))
      fetchRows()
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to send reply')
    } finally {
      setReplyingId('')
    }
  }

  return (
    <section className='module-page'>
      <div className='module-header'>
        <h2>Complaints</h2>
        <p>View complaints for your restaurant and reply with apology to customers.</p>
      </div>

      <div className='complaints-toolbar-row'>
        <button className='table-action' onClick={fetchRows} disabled={loading}>
          {loading ? 'Refreshing...' : 'Refresh Complaints'}
        </button>
      </div>

      {loading ? <p>Loading complaints...</p> : null}
      {!loading && error ? <p className='empty-state'>{error}</p> : null}

      {!loading && !error && !(Array.isArray(rows) && rows.length) ? (
        <p className='empty-state'>No complaints found</p>
      ) : null}

      {!loading && !error && Array.isArray(rows) && rows.length ? (
        <div className='restaurant-complaint-list'>
          {rows.map((item, idx) => {
            const complaintId = String(item?.id || item?._id || `complaint-${idx}`)
            const status = String(item?.status || 'OPEN').toUpperCase()
            const note = String(item?.resolutionNote || '').trim()
            const defaultApology = 'We apologize for the inconvenience caused for your order and the items. We are working to improve this.'

            return (
              <article key={complaintId} className='restaurant-complaint-card'>
                <div className='restaurant-complaint-top'>
                  <h4>#{complaintId.slice(-8).toUpperCase()} • {item?.categoryLabel || String(item?.category || '').replaceAll('_', ' ')}</h4>
                  <span className='restaurant-complaint-status'>{status}</span>
                </div>
                <p><strong>Customer:</strong> {item?.userFullName || 'Customer'}</p>
                <p><strong>Order:</strong> {item?.orderId || '-'}</p>
                <p><strong>Message:</strong> {item?.message || '-'}</p>
                {note ? <p><strong>Admin Note:</strong> {note}</p> : null}
                {item?.restaurantReply ? <p><strong>Your Reply:</strong> {item.restaurantReply}</p> : null}

                <textarea
                  value={drafts?.[complaintId] ?? defaultApology}
                  onChange={(e) => setDrafts((prev) => ({ ...prev, [complaintId]: e.target.value }))}
                  placeholder='Write apology message to customer'
                  rows={3}
                />
                <button
                  type='button'
                  onClick={() => sendReply(item)}
                  disabled={replyingId === complaintId}
                >
                  {replyingId === complaintId ? 'Sending...' : 'Send Apology'}
                </button>
              </article>
            )
          })}
        </div>
      ) : null}
    </section>
  )
}

export default Complaints
