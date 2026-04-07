import React, { useContext, useEffect, useMemo, useState } from 'react'
import axios from 'axios'
import './Support.css'
import { StoreContext } from '../../Context/StoreContext'
import { Link } from 'react-router-dom'

const Support = () => {
  const { url, token } = useContext(StoreContext)
  const [tickets, setTickets] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const [selectedTicket, setSelectedTicket] = useState(null)
  const [messages, setMessages] = useState([])
  const [threadLoading, setThreadLoading] = useState(false)
  const [messageText, setMessageText] = useState('')
  const [sending, setSending] = useState(false)
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')

  const toPretty = (value) => String(value || '').replaceAll('_', ' ').toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase())

  const toDateTime = (value) => {
    const date = new Date(value)
    if (Number.isNaN(date.getTime())) return '-'
    return date.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const statusTone = (value) => {
    const status = String(value || '').toUpperCase()
    if (status === 'OPEN') return 'open'
    if (status === 'IN_PROGRESS') return 'progress'
    if (status === 'RESOLVED') return 'resolved'
    if (status === 'CLOSED') return 'closed'
    return 'open'
  }

  const loadTickets = async () => {
    if (!token) return
    setLoading(true)
    setError('')
    try {
      const response = await axios.get(`${url}/api/user/support/tickets`, { headers: { token } })
      setTickets(Array.isArray(response?.data?.data) ? response.data.data : [])
    } catch (e) {
      setError(e?.response?.data?.message || e.message || 'Failed to load support tickets')
      setTickets([])
    } finally {
      setLoading(false)
    }
  }

  const loadTicketMessages = async (ticket) => {
    if (!ticket?.id || !token) return
    setSelectedTicket(ticket)
    setThreadLoading(true)
    setMessages([])
    try {
      const response = await axios.get(`${url}/api/user/support/${ticket.id}/messages`, { headers: { token } })
      const payload = response?.data?.data || {}
      setSelectedTicket((prev) => ({ ...prev, ...(payload.ticket || {}) }))
      setMessages(Array.isArray(payload?.messages) ? payload.messages : [])
    } catch (e) {
      setError(e?.response?.data?.message || e.message || 'Failed to load ticket conversation')
    } finally {
      setThreadLoading(false)
    }
  }

  const sendMessage = async () => {
    const text = String(messageText || '').trim()
    if (!selectedTicket?.id || !text || !token) return

    setSending(true)
    setError('')
    try {
      await axios.post(`${url}/api/user/support/${selectedTicket.id}/message`, { message: text }, { headers: { token } })
      setMessageText('')
      await Promise.all([loadTickets(), loadTicketMessages(selectedTicket)])
    } catch (e) {
      setError(e?.response?.data?.message || e.message || 'Failed to send message')
    } finally {
      setSending(false)
    }
  }

  useEffect(() => {
    loadTickets()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token])

  const filteredTickets = useMemo(() => {
    const q = String(query || '').trim().toLowerCase()
    return tickets.filter((ticket) => {
      const status = String(ticket?.status || '').toUpperCase()
      if (statusFilter !== 'ALL' && status !== statusFilter) return false
      if (!q) return true
      const haystack = [
        ticket?.ticketId,
        ticket?.orderId,
        ticket?.restaurantName,
        ticket?.category,
        ticket?.lastMessage
      ].map((v) => String(v || '').toLowerCase()).join(' ')
      return haystack.includes(q)
    })
  }, [tickets, query, statusFilter])

  const statusCounts = useMemo(() => {
    const counts = { total: tickets.length, open: 0, progress: 0, closed: 0 }
    tickets.forEach((t) => {
      const status = String(t?.status || '').toUpperCase()
      if (status === 'OPEN') counts.open += 1
      else if (status === 'IN_PROGRESS') counts.progress += 1
      else if (status === 'CLOSED' || status === 'RESOLVED') counts.closed += 1
    })
    return counts
  }, [tickets])

  useEffect(() => {
    if (!selectedTicket?.id && filteredTickets.length) {
      loadTicketMessages(filteredTickets[0])
      return
    }

    if (selectedTicket?.id && !filteredTickets.some((item) => item.id === selectedTicket.id)) {
      setSelectedTicket(null)
      setMessages([])
      setMessageText('')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filteredTickets])

  if (!token) {
    return (
      <section className='support-page'>
        <div className='support-auth-card'>
          <h2>Customer Support</h2>
          <p>Please sign in to view and manage your support tickets.</p>
        </div>
      </section>
    )
  }

  return (
    <section className='support-page'>
      <div className='support-hero'>
        <div>
          <h2>Customer Support</h2>
          <p>Track complaints, view updates, and chat directly with support.</p>
          <div className='support-kpi-row'>
            <span>Total: {statusCounts.total}</span>
            <span>Open: {statusCounts.open}</span>
            <span>In Progress: {statusCounts.progress}</span>
            <span>Closed/Resolved: {statusCounts.closed}</span>
          </div>
        </div>
        <div className='support-hero-actions'>
          <Link to='/myorders' className='support-secondary-link'>Raise New Issue</Link>
          <button type='button' className='support-refresh-btn' onClick={loadTickets} disabled={loading}>
            {loading ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>
      </div>

      <div className='support-toolbar'>
        <input
          type='text'
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder='Search by ticket, order, restaurant, message...'
        />
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value='ALL'>All Statuses</option>
          <option value='OPEN'>Open</option>
          <option value='IN_PROGRESS'>In Progress</option>
          <option value='CLOSED'>Closed</option>
          <option value='RESOLVED'>Resolved</option>
        </select>
      </div>

      <div className='support-quick-filters'>
        {[
          { key: 'ALL', label: 'All' },
          { key: 'OPEN', label: 'Open' },
          { key: 'IN_PROGRESS', label: 'In Progress' },
          { key: 'RESOLVED', label: 'Resolved' },
          { key: 'CLOSED', label: 'Closed' }
        ].map((item) => (
          <button
            key={item.key}
            type='button'
            className={`quick-filter-chip ${statusFilter === item.key ? 'active' : ''}`}
            onClick={() => setStatusFilter(item.key)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {error ? <p className='support-error'>{error}</p> : null}
      {loading ? <p className='support-loading'>Loading support tickets...</p> : null}

      <div className='support-layout'>
        <aside className='support-ticket-list'>
          <div className='support-list-head'>
            <strong>Tickets</strong>
            <span>{filteredTickets.length}</span>
          </div>

          {!loading && !filteredTickets.length ? (
            <div className='support-empty-card'>
              <p>No support tickets found.</p>
              <small>Raise an issue from your orders to create a ticket.</small>
              <Link to='/myorders'>Go to My Orders</Link>
            </div>
          ) : null}

          {filteredTickets.map((ticket) => (
            <button
              key={ticket.id}
              type='button'
              className={`ticket-card ${selectedTicket?.id === ticket.id ? 'active' : ''}`}
              onClick={() => loadTicketMessages(ticket)}
            >
              <div className='ticket-top'>
                <strong>{ticket.ticketId || `TKT-${String(ticket.id || '').slice(-6).toUpperCase()}`}</strong>
                <span className={`ticket-status ${statusTone(ticket.status)}`}>{toPretty(ticket.status || 'OPEN')}</span>
              </div>
              <p className='ticket-meta'>Order: {ticket.orderId || '-'}</p>
              <p className='ticket-meta'>Category: {toPretty(ticket.category || 'OTHER')} • Target: {toPretty(ticket.target || 'ADMIN')}</p>
              <p className='ticket-message'>{ticket.lastMessage || 'No message'}</p>
              <div className='ticket-bottom'>
                <small className='ticket-updated'>Updated: {toDateTime(ticket.updatedAt)}</small>
                <small className='ticket-count'>{Number(ticket?.messageCount || 0)} msg</small>
              </div>
            </button>
          ))}
        </aside>

        <section className='support-thread-panel'>
          {!selectedTicket ? (
            <div className='support-thread-empty'>
              <h3>Select a ticket</h3>
              <p>Choose a support ticket from the left to view full conversation.</p>
            </div>
          ) : (
            <>
              <div className='thread-head'>
                <h3>{selectedTicket.ticketId || `TKT-${String(selectedTicket.id || '').slice(-6).toUpperCase()}`}</h3>
                <p>
                  {toPretty(selectedTicket.category || 'OTHER')} • {toPretty(selectedTicket.status || 'OPEN')} • Restaurant: {selectedTicket.restaurantName || '-'}
                </p>
              </div>

              <div className='thread-box'>
                {threadLoading ? <p>Loading conversation...</p> : null}
                {!threadLoading && !messages.length ? <p>No messages yet.</p> : null}
                {!threadLoading && messages.map((msg) => (
                  <div key={msg.id || `${msg.createdAt}-${msg.message}`} className={`thread-message ${String(msg.senderType || '').toLowerCase() === 'user' ? 'mine' : 'other'}`}>
                    <div className='thread-message-head'>
                      <strong>{String(msg.senderType || '').toLowerCase() === 'user' ? 'You' : (msg.senderName || toPretty(msg.senderType || 'support'))}</strong>
                      <small>{toDateTime(msg.createdAt)}</small>
                    </div>
                    <p>{msg.message || '-'}</p>
                    <small className='thread-channel'>{toPretty(msg.channel || 'SUPPORT')}</small>
                  </div>
                ))}
              </div>

              <div className='thread-compose'>
                <textarea
                  value={messageText}
                  onChange={(e) => setMessageText(e.target.value)}
                  maxLength={1000}
                  placeholder='Write your message to customer support...'
                  onKeyDown={(e) => {
                    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                      e.preventDefault()
                      sendMessage()
                    }
                  }}
                />
                <div className='thread-compose-footer'>
                  <small>{String(messageText || '').trim().length}/1000 • Tip: Press Cmd/Ctrl + Enter to send</small>
                  <button type='button' onClick={sendMessage} disabled={sending || !String(messageText).trim()}>
                    {sending ? 'Sending...' : 'Send Message'}
                  </button>
                </div>
              </div>
            </>
          )}
        </section>
      </div>
    </section>
  )
}

export default Support
