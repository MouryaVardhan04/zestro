import { useState } from 'react'
import { toast } from 'react-toastify'
import DataTable from '../../components/DataTable'
import { SERVICE_ROUTES } from '../../config/services'
import useRestaurantResource from '../../hooks/useRestaurantResource'
import { http } from '../../services/http'

const Support = () => {
  const [issue, setIssue] = useState({ type: 'ORDER_PROBLEM', subject: '', description: '' })
  const { rows, loading, error, fetchRows } = useRestaurantResource({ endpoint: SERVICE_ROUTES.support })

  const raiseIssue = async (e) => {
    e.preventDefault()
    try {
      await http.post(SERVICE_ROUTES.support, issue)
      toast.success('Issue submitted')
      setIssue({ type: 'ORDER_PROBLEM', subject: '', description: '' })
      fetchRows()
    } catch {
      toast.error('Could not submit issue')
    }
  }

  const columns = [
    { key: 'ticketId', title: 'Ticket' },
    { key: 'type', title: 'Type' },
    { key: 'subject', title: 'Subject' },
    { key: 'status', title: 'Status' },
    { key: 'updatedAt', title: 'Updated' }
  ]

  return (
    <section className='module-page'>
      <div className='module-header'>
        <h2>Support & Issues</h2>
        <p>Raise disputes for order, payment, and delivery issues and track resolution.</p>
      </div>

      <form className='form-card' onSubmit={raiseIssue}>
        <select value={issue.type} onChange={(e) => setIssue((p) => ({ ...p, type: e.target.value }))}>
          <option value='ORDER_PROBLEM'>Order Problem</option>
          <option value='PAYMENT_DISCREPANCY'>Payment Discrepancy</option>
          <option value='DELIVERY_DELAY'>Delivery Delay</option>
        </select>
        <input value={issue.subject} onChange={(e) => setIssue((p) => ({ ...p, subject: e.target.value }))} required />
        <textarea rows={5} value={issue.description} onChange={(e) => setIssue((p) => ({ ...p, description: e.target.value }))} required />
        <button type='submit'>Raise Issue</button>
      </form>

      <div style={{ marginTop: 14 }}>
        {loading ? <p>Loading support tickets...</p> : <DataTable columns={columns} rows={rows} empty={error || 'No support tickets found'} />}
      </div>
    </section>
  )
}

export default Support
