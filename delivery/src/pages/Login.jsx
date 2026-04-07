import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import './Login.css'

function Login({ onClose, initialMode = 'Login' }) {
  const navigate = useNavigate()
  const { login, register } = useAuth()
  const [currState, setCurrState] = useState(initialMode)
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    addressType: 'Home',
    houseNo: '',
    street: '',
    landmark: '',
    city: '',
    state: '',
    country: 'India',
    pincode: '',
    vehicleType: 'bike',
    vehicleNumber: '',
    aadhaarNumber: '',
    licenseNumber: '',
    profileImage: '',
    licenseImage: '',
    accountHolderName: '',
    accountNumber: '',
    ifsc: '',
    upiId: ''
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')

  useEffect(() => {
    setCurrState(initialMode)
  }, [initialMode])

  const onChangeHandler = (event) => {
    const { name, value } = event.target
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  const onFileChange = (event, field) => {
    const file = event.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onloadend = () => {
      setForm((prev) => ({ ...prev, [field]: reader.result || '' }))
    }
    reader.readAsDataURL(file)
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setLoading(true)
    setError('')
    setInfo('')

    try {
      if (currState === 'Login') {
        await login({
          identifier: form.email,
          password: form.password
        })
        navigate('/dashboard', { replace: true })
      } else {
        const response = await register({
          name: form.fullName,
          email: form.email,
          phone: form.phone,
          password: form.password,
          address: {
            addressType: form.addressType,
            type: form.addressType,
            fullName: form.fullName,
            phone: form.phone,
            houseNo: form.houseNo,
            street: form.street,
            fullAddress: [form.houseNo, form.street].filter(Boolean).join(', '),
            landmark: form.landmark,
            city: form.city,
            state: form.state,
            country: form.country || 'India',
            pincode: form.pincode
          },
          vehicleType: form.vehicleType,
          vehicleNumber: form.vehicleNumber,
          aadhaarNumber: form.aadhaarNumber,
          licenseNumber: form.licenseNumber,
          profileImage: form.profileImage,
          licenseImage: form.licenseImage,
          bankDetails: {
            accountHolderName: form.accountHolderName,
            accountNumber: form.accountNumber,
            ifsc: form.ifsc,
            upiId: form.upiId
          }
        })

        setInfo(response?.message || 'Registration submitted. Wait for admin approval.')
        setCurrState('Login')
        setForm((prev) => ({ ...prev, password: '' }))
        if (onClose) {
          onClose()
        } else {
          navigate('/')
        }
      }
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className='login-popup'>
      <form className={`login-popup-container ${currState === 'Login' ? 'auth-mode-login' : ''}`} onSubmit={handleSubmit}>
        <div className="login-popup-title">
          <button
            type='button'
            className='back-button'
            onClick={() => (onClose ? onClose() : navigate('/'))}
          >
            ←
          </button>
          <h2>{currState}</h2>
        </div>

        <div className="login-popup-inputs">
          {currState === 'Sign Up' ? (
            <div className='signup-grid'>
              <section className='signup-section'>
                <h4>Personal Details</h4>
                <label>Full name</label>
                <input name='fullName' value={form.fullName} onChange={onChangeHandler} type='text' required />

                <label>Phone</label>
                <input name='phone' value={form.phone} onChange={onChangeHandler} type='tel' required />

                <label>Email</label>
                <input name='email' value={form.email} onChange={onChangeHandler} type='email' required />

                <label>Password</label>
                <input name='password' value={form.password} onChange={onChangeHandler} type='password' required />
              </section>

              <section className='signup-section'>
                <h4>Address Details</h4>
                <label>Address type</label>
                <select name='addressType' value={form.addressType} onChange={onChangeHandler}>
                  <option value='Home'>Home</option>
                  <option value='Work'>Work</option>
                  <option value='Other'>Other</option>
                </select>

                <label>House No</label>
                <input name='houseNo' value={form.houseNo} onChange={onChangeHandler} type='text' required />

                <label>Street</label>
                <input name='street' value={form.street} onChange={onChangeHandler} type='text' required />

                <label>Landmark</label>
                <input name='landmark' value={form.landmark} onChange={onChangeHandler} type='text' />

                <label>City</label>
                <input name='city' value={form.city} onChange={onChangeHandler} type='text' required />

                <label>State</label>
                <input name='state' value={form.state} onChange={onChangeHandler} type='text' required />

                <label>Country</label>
                <input name='country' value={form.country} onChange={onChangeHandler} type='text' />

                <label>Pincode</label>
                <input name='pincode' value={form.pincode} onChange={onChangeHandler} type='text' required />
              </section>

              <section className='signup-section'>
                <h4>Vehicle Details</h4>
                <label>Vehicle type</label>
                <select name='vehicleType' value={form.vehicleType} onChange={onChangeHandler}>
                  <option value='bike'>Bike</option>
                  <option value='scooter'>Scooter</option>
                  <option value='bicycle'>Bicycle</option>
                  <option value='car'>Car</option>
                  <option value='other'>Other</option>
                </select>

                <label>Vehicle number</label>
                <input name='vehicleNumber' value={form.vehicleNumber} onChange={onChangeHandler} type='text' required />

                <label>Aadhaar number</label>
                <input name='aadhaarNumber' value={form.aadhaarNumber} onChange={onChangeHandler} type='text' required />

                <label>License number</label>
                <input name='licenseNumber' value={form.licenseNumber} onChange={onChangeHandler} type='text' required />
              </section>

              <section className='signup-section'>
                <h4>Identity Images</h4>
                <div className='upload-field'>
                  <label>Profile image</label>
                  <input type='file' accept='image/*' onChange={(e) => onFileChange(e, 'profileImage')} />
                  {form.profileImage ? (
                    <img className='upload-preview' src={form.profileImage} alt='Profile preview' />
                  ) : null}
                </div>
                <div className='upload-field'>
                  <label>License image</label>
                  <input type='file' accept='image/*' onChange={(e) => onFileChange(e, 'licenseImage')} />
                  {form.licenseImage ? (
                    <img className='upload-preview' src={form.licenseImage} alt='License preview' />
                  ) : null}
                </div>
              </section>

              <section className='signup-section full-width'>
                <h4>Bank Details</h4>
                <div className='bank-grid'>
                  <div>
                    <label>Account holder name</label>
                    <input name='accountHolderName' value={form.accountHolderName} onChange={onChangeHandler} type='text' required />
                  </div>
                  <div>
                    <label>Account number</label>
                    <input name='accountNumber' value={form.accountNumber} onChange={onChangeHandler} type='text' required />
                  </div>
                  <div>
                    <label>IFSC</label>
                    <input name='ifsc' value={form.ifsc} onChange={onChangeHandler} type='text' required />
                  </div>
                  <div>
                    <label>UPI ID</label>
                    <input name='upiId' value={form.upiId} onChange={onChangeHandler} type='text' />
                  </div>
                </div>
              </section>
            </div>
          ) : (
            <>
              <label>Email or phone</label>
              <input
                name='email'
                value={form.email}
                onChange={onChangeHandler}
                type='text'
                required
              />

              <label>Password</label>
              <input
                name='password'
                value={form.password}
                onChange={onChangeHandler}
                type='password'
                required
              />
            </>
          )}
        </div>

        {error && <p className="error-text">{error}</p>}
        {info && <p className="info-text">{info}</p>}

        <button type="submit" disabled={loading}>
          {loading ? 'Please wait...' : currState === 'Login' ? 'Login' : 'Create account'}
        </button>

        {currState === 'Login'
          ? <p>Create a new account? <span onClick={() => setCurrState('Sign Up')}>Click here</span></p>
          : <p>Already have an account? <span onClick={() => setCurrState('Login')}>Login here</span></p>
        }
      </form>
    </div>
  )
}

export default Login
