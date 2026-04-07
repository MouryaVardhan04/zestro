import { useState } from 'react'
import { toast } from 'react-toastify'
import { SERVICE_ROUTES } from '../../config/services'
import { http } from '../../services/http'

const Notifications = () => {
  const [payload, setPayload] = useState({ audience: 'USERS', title: '', message: '' })
  const [sending, setSending] = useState(false)

  const sendBroadcast = async (e) => {
    e.preventDefault()
    setSending(true)
    try {
      await http.post(`${SERVICE_ROUTES.notifications}/broadcast`, payload)
      toast.success('Broadcast sent')
      setPayload((p) => ({ ...p, title: '', message: '' }))
    } catch {
      toast.error('Failed to send notification')
    } finally {
      setSending(false)
    }
  }

  return (
    <section className='module-page'>
      <div className='module-header'>
        <h2>Notification Center</h2>
        <p>Run promotions and operational alerts across users, restaurants and partners.</p>
      </div>
      <form className='form-card' onSubmit={sendBroadcast}>
        <select value={payload.audience} onChange={(e) => setPayload((p) => ({ ...p, audience: e.target.value }))}>
          <option value='USERS'>Users</option>
          <option value='RESTAURANTS'>Restaurants</option>
          <option value='DELIVERY_PARTNERS'>Delivery Partners</option>
          <option value='ALL'>All</option>
        </select>
        <input value={payload.title} onChange={(e) => setPayload((p) => ({ ...p, title: e.target.value }))} placeholder='Title' required />
        <textarea value={payload.message} onChange={(e) => setPayload((p) => ({ ...p, message: e.target.value }))} rows={5} placeholder='Message' required />
        <button disabled={sending} type='submit'>{sending ? 'Sending...' : 'Send Broadcast'}</button>
      </form>
    </section>
  )
}

export default Notifications
