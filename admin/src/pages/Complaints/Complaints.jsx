import { useMemo, useState } from 'react'
import { toast } from 'react-toastify'
import { SERVICE_ROUTES } from '../../config/services'
import useAdminResource from '../../hooks/useAdminResource'
import { http } from '../../services/http'
import './Complaints.css'

const Complaints = () => {
  const { rows, loading, error, fetchRows } = useAdminResource({ endpoint: SERVICE_ROUTES.complaints })
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [targetFilter, setTargetFilter] = useState('ALL')
  const [activeComplaint, setActiveComplaint] = useState(null)
  const [decisionNote, setDecisionNote] = useState('')

  const normalizeStatus = (status) => String(status || 'OPEN').trim().toUpperCase()
  const normalizeTarget = (target) => String(target || 'ADMIN').trim().toUpperCase()
  const isFinalStatus = (status) => ['RESOLVED', 'CLOSED'].includes(normalizeStatus(status))

  const getStatusTone = (status) => {
    const value = normalizeStatus(status)
    if (value === 'RESOLVED') return 'resolved'
    if (value === 'CLOSED') return 'closed'
    if (value === 'IN_PROGRESS') return 'progress'
    return 'open'
  }

  const resolveImage = (value) => {
    const raw = String(value || '').trim()
    if (!raw) return ''
    if (/^https?:\/\//i.test(raw)) return raw
    return `${import.meta.env.VITE_API_GATEWAY_URL || 'http://localhost:4005'}/images/${raw.replace(/^uploads\//, '')}`
  }

  const resolveComplaint = async (row, decision, noteOverride = '') => {
    const decisionLabel =
      decision === 'APPROVED'
        ? 'Approve refund'
        : decision === 'REPORT_TO_RESTAURANT'
          ? 'Forward to restaurant'
          : 'Reject complaint'
    if (!window.confirm(`${decisionLabel}?`)) return

    try {
      await http.patch(`${SERVICE_ROUTES.complaints}/${row.id || row._id}/review`, {
        decision,
        note: String(noteOverride || '').trim()
      })
      toast.success(`Complaint ${decision}`)
      await fetchRows()
      setActiveComplaint(null)
      setDecisionNote('')
    } catch {
      toast.error('Could not process complaint')
    }
  }

  const filteredRows = useMemo(() => {
    const q = query.trim().toLowerCase()
    return (Array.isArray(rows) ? rows : []).filter((row) => {
      const status = normalizeStatus(row?.status)
      const target = normalizeTarget(row?.target)
      const haystack = [
        row?.complaintId,
        row?.id,
        row?.category,
        row?.orderId,
        row?.userId,
        row?.userFullName,
        row?.restaurantName,
        row?.message,
        row?.resolutionDecision
      ].join(' ').toLowerCase()

      if (statusFilter !== 'ALL' && status !== statusFilter) return false
      if (targetFilter !== 'ALL' && target !== targetFilter) return false
      if (q && !haystack.includes(q)) return false
      return true
    })
  }, [rows, query, statusFilter, targetFilter])

  const stats = useMemo(() => {
    const list = Array.isArray(rows) ? rows : []
    return {
      total: list.length,
      open: list.filter((row) => normalizeStatus(row?.status) === 'OPEN').length,
      inProgress: list.filter((row) => normalizeStatus(row?.status) === 'IN_PROGRESS').length,
      resolved: list.filter((row) => normalizeStatus(row?.status) === 'RESOLVED').length,
      closed: list.filter((row) => normalizeStatus(row?.status) === 'CLOSED').length
    }
  }, [rows])

  const selected = activeComplaint
    ? filteredRows.find((row) => String(row?.id || row?._id) === String(activeComplaint)) || null
    : null

  return (
    <section className='module-page'>
      <div className='module-header complaints-head'>
        <div>
          <h2>Complaint Management</h2>
          <p>Review, route, and resolve customer issues quickly.</p>
        </div>
        <button className='table-action' onClick={() => fetchRows()} disabled={loading}>
          {loading ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      <div className='complaints-kpis'>
        <article className='complaint-kpi-card'>
          <span>Total</span>
          <strong>{stats.total}</strong>
        </article>
        <article className='complaint-kpi-card open'>
          <span>Open</span>
          <strong>{stats.open}</strong>
        </article>
        <article className='complaint-kpi-card progress'>
          <span>In Progress</span>
          <strong>{stats.inProgress}</strong>
        </article>
        <article className='complaint-kpi-card resolved'>
          <span>Resolved</span>
          <strong>{stats.resolved}</strong>
        </article>
        <article className='complaint-kpi-card closed'>
          <span>Closed</span>
          <strong>{stats.closed}</strong>
        </article>
      </div>

      <div className='complaints-toolbar'>
        <input
          type='text'
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder='Search complaint, order, user, category...'
        />
        <select value={targetFilter} onChange={(e) => setTargetFilter(e.target.value)}>
          <option value='ALL'>All Targets</option>
          <option value='ADMIN'>Admin</option>
          <option value='RESTAURANT'>Restaurant</option>
        </select>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value='ALL'>All Status</option>
          <option value='OPEN'>Open</option>
          <option value='IN_PROGRESS'>In Progress</option>
          <option value='RESOLVED'>Resolved</option>
          <option value='CLOSED'>Closed</option>
        </select>
      </div>

      {loading ? <p>Loading complaints...</p> : null}
      {!loading && error ? <p className='empty-state'>{error}</p> : null}

      {!loading && !error ? (
        filteredRows.length ? (
          <div className='complaints-grid'>
            {filteredRows.map((row) => {
              const complaintId = String(row?.complaintId || row?.id || row?._id || '-')
              const status = normalizeStatus(row?.status)
              const tone = getStatusTone(status)
              const target = normalizeTarget(row?.target)
              const finalized = isFinalStatus(status)
              return (
                <article key={complaintId} className='complaint-card'>
                  <div className='complaint-card-top'>
                    <div>
                      <h4>#{complaintId.slice(-8).toUpperCase()}</h4>
                      <p>Order {row?.orderId || '-'}</p>
                    </div>
                    <div className='complaint-badges'>
                      <span className={`status-pill ${tone}`}>{status.replace('_', ' ')}</span>
                      <span className='target-pill'>{target}</span>
                    </div>
                  </div>

                  <div className='complaint-meta'>
                    <span><b>Category:</b> {String(row?.category || '-').replaceAll('_', ' ')}</span>
                    <span><b>User:</b> {row?.userFullName || '-'}</span>
                    <span><b>Restaurant:</b> {row?.restaurantName || '-'}</span>
                  </div>

                  <p className='complaint-message'>{row?.message || 'No message provided.'}</p>

                  <div className='complaint-card-actions'>
                    <button
                      className='table-action'
                      onClick={() => {
                        setActiveComplaint(String(row?.id || row?._id))
                        setDecisionNote('')
                      }}
                    >
                      View
                    </button>
                    {!finalized ? (
                      <>
                        <button className='table-action' onClick={() => resolveComplaint(row, 'APPROVED')}>Approve + Refund</button>
                        <button className='table-action neutral' onClick={() => resolveComplaint(row, 'REPORT_TO_RESTAURANT')}>Forward</button>
                        <button className='table-action danger' onClick={() => resolveComplaint(row, 'REJECTED')}>Reject</button>
                      </>
                    ) : (
                      <span className='complaint-final-note'>Complaint already {status.toLowerCase()}</span>
                    )}
                  </div>
                </article>
              )
            })}
          </div>
        ) : <p className='empty-state'>No complaints found</p>
      ) : null}

      {selected ? (
        <div className='modal-overlay' onClick={() => setActiveComplaint(null)}>
          <div className='modal-card complaint-modal' onClick={(e) => e.stopPropagation()}>
            <div className='modal-header'>
              <h3>Complaint Details</h3>
              <button
                className='table-action danger'
                onClick={() => {
                  setActiveComplaint(null)
                  setDecisionNote('')
                }}
              >
                Close
              </button>
            </div>

            <div className='complaint-detail-grid'>
              <p><b>Complaint ID:</b> {selected?.complaintId || selected?.id || selected?._id}</p>
              <p><b>Order:</b> {selected?.orderId || '-'}</p>
              <p><b>User:</b> {selected?.userFullName || '-'}</p>
              <p><b>Restaurant:</b> {selected?.restaurantName || '-'}</p>
              <p><b>Target:</b> {normalizeTarget(selected?.target)}</p>
              <p><b>Status:</b> {normalizeStatus(selected?.status)}</p>
              <p><b>Category:</b> {String(selected?.category || '-').replaceAll('_', ' ')}</p>
            </div>

            <div className='complaint-detail-box'>
              <h4>Message</h4>
              <p>{selected?.message || 'No message provided.'}</p>
            </div>

            {resolveImage(selected?.image) ? (
              <div className='complaint-detail-box'>
                <h4>Evidence Image</h4>
                <img src={resolveImage(selected?.image)} alt='Complaint evidence' className='complaint-evidence-img' />
              </div>
            ) : null}

            <div className='complaint-detail-box'>
              <h4>Notification message (optional)</h4>
              <textarea
                className='complaint-note-input'
                value={decisionNote}
                onChange={(e) => setDecisionNote(e.target.value)}
                placeholder='Add a custom note that will be sent in complaint notification to user/restaurant'
              />
            </div>

            <div className='row-actions'>
              {!isFinalStatus(selected?.status) ? (
                <>
                  <button className='table-action' onClick={() => resolveComplaint(selected, 'APPROVED', decisionNote)}>Approve + Refund</button>
                  <button className='table-action neutral' onClick={() => resolveComplaint(selected, 'REPORT_TO_RESTAURANT', decisionNote)}>Forward to Restaurant</button>
                  <button className='table-action neutral' onClick={() => resolveComplaint(selected, 'REPORT_TO_USER', decisionNote)}>Forward to User</button>
                  <button className='table-action danger' onClick={() => resolveComplaint(selected, 'REJECTED', decisionNote)}>Reject</button>
                </>
              ) : (
                <span className='complaint-final-note'>Complaint already {normalizeStatus(selected?.status).toLowerCase()}</span>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </section>
  )
}

export default Complaints
