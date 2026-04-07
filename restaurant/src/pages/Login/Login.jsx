import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import { useAuth } from '../../context/AuthContext'
import './Login.css'

const Login = () => {
  const [tab, setTab] = useState('login')
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    housePlotNumber: '',
    street: '',
    district: '',
    city: '',
    state: '',
    pincode: '',
    image: null
  })
  const [loading, setLoading] = useState(false)
  const [previewUrl, setPreviewUrl] = useState('')
  const { login, signup } = useAuth()
  const navigate = useNavigate()

  const onSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      if (tab === 'signup') {
        if (!form.image) {
          throw new Error('Restaurant logo is required')
        }
        await signup(form)
        toast.success('Restaurant signup successful')
        navigate('/')
      } else {
        await login({ identifier: form.email, password: form.password })
        toast.success('Restaurant login successful')
        navigate('/')
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || err.message || 'Authentication failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className='login-page'>
      <form className='login-card' onSubmit={onSubmit}>
        <h2>Restaurant Vendor Dashboard</h2>
        <p>Manage menu, orders and operations in real time</p>

        <div className='tab-row'>
          <button type='button' className={tab === 'login' ? 'active' : ''} onClick={() => setTab('login')}>Login</button>
          <button type='button' className={tab === 'signup' ? 'active' : ''} onClick={() => setTab('signup')}>Signup</button>
        </div>

        {tab === 'signup' && (
          <>
            <div className='logo-upload-top'>
              <label className='field-label logo-field-label'>Restaurant Logo</label>
              <label htmlFor='restaurant-logo' className='logo-upload-box'>
                {previewUrl ? (
                  <img src={previewUrl} alt='Restaurant logo preview' className='logo-preview' />
                ) : (
                  <div className='logo-upload-placeholder'>
                    <span>+</span>
                    <small>Upload Logo</small>
                  </div>
                )}
              </label>
              <input
                id='restaurant-logo'
                className='hidden-file-input'
                type='file'
                accept='image/*'
                onChange={(e) => {
                  const file = e.target.files?.[0] || null
                  setForm((p) => ({ ...p, image: file }))
                  setPreviewUrl(file ? URL.createObjectURL(file) : '')
                }}
              />
            </div>

            <div className='signup-grid'>
              <div className='login-field'>
                <label className='field-label'>Restaurant Name</label>
                <input
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  required
                />
              </div>
              <div className='login-field'>
                <label className='field-label'>Phone</label>
                <input
                  value={form.phone}
                  onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                  required
                />
              </div>
              <div className='login-field'>
                <label className='field-label'>House / Plot Number</label>
                <input
                  value={form.housePlotNumber}
                  onChange={(e) => setForm((p) => ({ ...p, housePlotNumber: e.target.value }))}
                  required
                />
              </div>
              <div className='login-field'>
                <label className='field-label'>Street</label>
                <input
                  value={form.street}
                  onChange={(e) => setForm((p) => ({ ...p, street: e.target.value }))}
                  required
                />
              </div>
              <div className='login-field'>
                <label className='field-label'>District</label>
                <input
                  value={form.district}
                  onChange={(e) => setForm((p) => ({ ...p, district: e.target.value }))}
                  required
                />
              </div>
              <div className='login-field'>
                <label className='field-label'>City</label>
                <input
                  value={form.city}
                  onChange={(e) => setForm((p) => ({ ...p, city: e.target.value }))}
                  required
                />
              </div>
              <div className='login-field'>
                <label className='field-label'>State</label>
                <input
                  value={form.state}
                  onChange={(e) => setForm((p) => ({ ...p, state: e.target.value }))}
                  required
                />
              </div>
              <div className='login-field'>
                <label className='field-label'>Pincode</label>
                <input
                  value={form.pincode}
                  onChange={(e) => setForm((p) => ({ ...p, pincode: e.target.value }))}
                  required
                />
              </div>
              <div className='login-field'>
                <label className='field-label'>Email</label>
                <input
                  type='email'
                  value={form.email}
                  onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                  required
                />
              </div>
              <div className='login-field'>
                <label className='field-label'>Password</label>
                <input
                  type='password'
                  value={form.password}
                  onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
                  required
                />
              </div>
            </div>
          </>
        )}

        {tab === 'login' && (
          <>
            <div className='login-field'>
              <label className='field-label'>Email</label>
              <input
                type='text'
                value={form.email}
                onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                required
              />
            </div>
            <div className='login-field'>
              <label className='field-label'>Password</label>
              <input
                type='password'
                value={form.password}
                onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
                required
              />
            </div>
          </>
        )}

        <button disabled={loading} type='submit'>
          {loading ? 'Please wait...' : tab === 'signup' ? 'Create Account' : 'Sign in'}
        </button>
      </form>
    </main>
  )
}

export default Login
