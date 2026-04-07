import { useMemo, useState } from 'react'
import DataTable from '../../components/DataTable'
import { SERVICE_ROUTES } from '../../config/services'
import useAdminResource from '../../hooks/useAdminResource'
import { http } from '../../services/http'
import './Support.css'

const Support = () => {
  const { rows, loading, error } = useAdminResource({ endpoint: SERVICE_ROUTES.support })
  const [selectedTicket, setSelectedTicket] = useState(null)
  const [thread, setThread] = useState([])
  const [threadLoading, setThreadLoading] = useState(false)
  const [actionLoading, setActionLoading] = useState(false)
  const [replyMessage, setReplyMessage] = useState('')
  const [forwardMessage, setForwardMessage] = useState('')
  const [actionError, setActionError] = useState('')

  const toDateTime = (value) => {
    const date = new Date(value)
    if (Number.isNaN(date.getTime())) return '-'
    return date.toLocaleString()
  }

  const toPrettyText = (value) => String(value || '').replaceAll('_', ' ').toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase())

  const openTicket = async (ticket) => {
    if (!ticket?.id) return
    setActionError('')
    setSelectedTicket(ticket)
    setThread([])
    setReplyMessage('')
    setForwardMessage('')
    setThreadLoading(true)
    try {
      const response = await http.get(`${SERVICE_ROUTES.support}/${ticket.id}/messages`)
      const payload = response?.data?.data || {}
      setSelectedTicket((prev) => ({ ...prev, ...(payload.ticket || {}) }))
      setThread(Array.isArray(payload?.messages) ? payload.messages : [])
    } catch (e) {
      setActionError(e?.response?.data?.message || e.message || 'Failed to load ticket messages')
    } finally {
      setThreadLoading(false)
    }
  }

  const closeTicket = () => {
    setSelectedTicket(null)
    setThread([])
    setReplyMessage('')
    setForwardMessage('')
    setActionError('')
    setThreadLoading(false)
    setActionLoading(false)
  }

  const refreshTicket = async () => {
    if (!selectedTicket?.id) return
    try {
      const response = await http.get(`${SERVICE_ROUTES.support}/${selectedTicket.id}/messages`)
      const payload = response?.data?.data || {}
      setSelectedTicket((prev) => ({ ...prev, ...(payload.ticket || {}) }))
      setThread(Array.isArray(payload?.messages) ? payload.messages : [])
    } catch {
      // ignore silent refresh errors in modal
    }
  }

  const handleReplyToUser = async () => {
    if (!selectedTicket?.id) return
    const message = String(replyMessage || '').trim()
    if (!message) return
    setActionLoading(true)
    setActionError('')
    try {
      await http.post(`${SERVICE_ROUTES.support}/${selectedTicket.id}/reply`, { message })
      setReplyMessage('')
      await Promise.all([refreshTicket()])
    } catch (e) {
      setActionError(e?.response?.data?.message || e.message || 'Failed to send reply')
    } finally {
      setActionLoading(false)
    }
  }

  const handleForwardToRestaurant = async () => {
    if (!selectedTicket?.id) return
    setActionLoading(true)
    setActionError('')
    try {
      await http.post(`${SERVICE_ROUTES.support}/${selectedTicket.id}/forward`, {
        message: String(forwardMessage || '').trim()
      })
      setForwardMessage('')
      await Promise.all([refreshTicket()])
    } catch (e) {
      setActionError(e?.response?.data?.message || e.message || 'Failed to forward message')
    } finally {
      setActionLoading(false)
    }
  }

  const modalTitle = useMemo(() => {
    if (!selectedTicket) return ''
    return selectedTicket?.ticketId || `TKT-${String(selectedTicket?.id || '').slice(-6).toUpperCase()}`
  }, [selectedTicket])

  const senderLabel = (msg) => {
    const senderType = String(msg?.senderType || '').toLowerCase()
    if (senderType === 'user') return 'Customer'
    if (senderType === 'restaurant') return 'Restaurant'
    if (senderType === 'admin') return 'Admin'
    return 'System'
  }

  const columns = [
    { key: 'ticketId', title: 'Ticket' },
    { key: 'type', title: 'Dispute Type' },
    { key: 'priority', title: 'Priority' },
    { key: 'owner', title: 'Owner' },
    { key: 'target', title: 'Target' },
    { key: 'restaurantName', title: 'Restaurant' },
    { key: 'userName', title: 'Customer' },
    { key: 'orderId', title: 'Order' },
    { key: 'lastMessage', title: 'Latest Message' },
    { key: 'status', title: 'Status' },
    { key: 'updatedAt', title: 'Last Updated', render: (v) => toDateTime(v) },
    {
      key: 'actions',
      title: 'Actions',
      render: (_, row) => (
        <button type='button' className='support-open-btn' onClick={() => openTicket(row)}>
          Open
        </button>
      )
    }
  ]

  return (
    <section className='module-page'>
      <div className='module-header support-header'>
        <h2>Support & Escalations</h2>
        <p>Customers can send support messages. Admin can read, reply to user, or forward to restaurant.</p>
      </div>

      <div className='support-table-shell'>
        {loading ? <p>Loading tickets...</p> : <DataTable columns={columns} rows={rows} empty={error || 'No support tickets found'} />}
      </div>

      {selectedTicket ? (
        <div className='modal-overlay' onClick={closeTicket}>
          <div className='modal-card support-modal' onClick={(e) => e.stopPropagation()}>
            <h3 className='support-modal-title'>Support Ticket {modalTitle}</h3>
            <p className='support-meta-line'>
              Order: <strong>{selectedTicket?.orderId || '-'}</strong> • Customer: <strong>{selectedTicket?.userName || '-'}</strong> • Restaurant: <strong>{selectedTicket?.restaurantName || '-'}</strong>
            </p>
            <p className='support-meta-line support-meta-line-soft'>
              Category: <strong>{toPrettyText(selectedTicket?.category || selectedTicket?.type || 'OTHER')}</strong> • Status: <strong>{toPrettyText(selectedTicket?.status || 'OPEN')}</strong>
            </p>

            {threadLoading ? (
              <p className='support-loading'>Loading conversation...</p>
            ) : (
              <div className='support-thread-box'>
                {!thread.length ? <p className='support-empty-thread'>No messages yet.</p> : thread.map((msg) => (
                  <div key={msg.id || `${msg.createdAt}-${msg.message}`} className='support-message-item'>
                    <div className='support-message-head'>
                      <strong>{senderLabel(msg)}{msg?.senderName ? ` • ${msg.senderName}` : ''}</strong>
                      <small>{toDateTime(msg?.createdAt)}</small>
                    </div>
                    <p className='support-message-text'>{msg?.message || '-'}</p>
                    <small className='support-message-channel'>{toPrettyText(msg?.channel || 'SUPPORT')}</small>
                  </div>
                ))}
              </div>
            )}

            {actionError ? <p className='support-action-error'>{actionError}</p> : null}

            <div className='support-actions-grid'>
              <div className='support-action-card'>
                <label>Reply to user</label>
                <textarea
                  value={replyMessage}
                  onChange={(e) => setReplyMessage(e.target.value)}
                  placeholder='Write a support reply for the customer'
                />
                <button type='button' className='support-primary-btn' disabled={actionLoading || !String(replyMessage).trim()} onClick={handleReplyToUser}>
                  {actionLoading ? 'Sending...' : 'Send Reply to User'}
                </button>
              </div>

              <div className='support-action-card'>
                <label>Forward to restaurant</label>
                <textarea
                  value={forwardMessage}
                  onChange={(e) => setForwardMessage(e.target.value)}
                  placeholder='Optional note for restaurant team'
                />
                <button type='button' className='support-primary-btn support-secondary-btn' onClick={handleForwardToRestaurant} disabled={actionLoading}>
                  {actionLoading ? 'Forwarding...' : 'Forward to Restaurant'}
                </button>
              </div>
            </div>

            <div className='support-modal-footer'>
              <button type='button' className='support-close-btn' onClick={closeTicket}>Close</button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  )
}

export default Support
