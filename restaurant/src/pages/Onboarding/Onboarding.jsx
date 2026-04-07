import { useState } from 'react'
import { toast } from 'react-toastify'
import { SERVICE_ROUTES } from '../../config/services'
import { http } from '../../services/http'

const Onboarding = () => {
  const [data, setData] = useState({
    gstNumber: '',
    panNumber: '',
    bankAccount: '',
    ifsc: '',
    businessDocUrl: ''
  })

  const submitKyc = async (e) => {
    e.preventDefault()
    try {
      await http.post(`${SERVICE_ROUTES.restaurant}/kyc`, data)
      toast.success('KYC submitted. Waiting for admin approval.')
    } catch {
      toast.error('KYC submission failed')
    }
  }

  return (
    <section className='module-page'>
      <div className='module-header'>
        <h2>Onboarding & KYC</h2>
        <p>Submit business documents and bank details for settlement activation.</p>
      </div>
      <form className='form-card' onSubmit={submitKyc}>
        <input value={data.gstNumber} onChange={(e) => setData((p) => ({ ...p, gstNumber: e.target.value }))} required />
        <input value={data.panNumber} onChange={(e) => setData((p) => ({ ...p, panNumber: e.target.value }))} required />
        <input value={data.bankAccount} onChange={(e) => setData((p) => ({ ...p, bankAccount: e.target.value }))} required />
        <input value={data.ifsc} onChange={(e) => setData((p) => ({ ...p, ifsc: e.target.value }))} required />
        <input value={data.businessDocUrl} onChange={(e) => setData((p) => ({ ...p, businessDocUrl: e.target.value }))} required />
        <button type='submit'>Submit KYC</button>
      </form>
    </section>
  )
}

export default Onboarding
