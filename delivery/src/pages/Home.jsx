import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Login from './Login'

function Home({ defaultAuth }) {
  const navigate = useNavigate()
  const [showAuth, setShowAuth] = useState(Boolean(defaultAuth))
  const [authMode, setAuthMode] = useState(defaultAuth || 'Login')

  useEffect(() => {
    if (defaultAuth) {
      setAuthMode(defaultAuth)
      setShowAuth(true)
    }
  }, [defaultAuth])

  return (
    <div className='landing-page'>
      <Navbar onAuthOpen={(mode) => {
        setAuthMode(mode)
        setShowAuth(true)
      }} />

      <section className='landing-hero'>
        <div>
          <p className='badge'>Delivery Partner App</p>
          <h1>Deliver fast. Earn more. Grow with ZESTO.</h1>
          <p className='landing-copy'>
            Accept nearby orders, track your earnings, and manage deliveries with a clean mobile-first dashboard.
          </p>

          <div className='landing-actions'>
            <button className='landing-primary' onClick={() => navigate('/login')}>
              Get Started
            </button>
            <button className='landing-secondary' onClick={() => navigate('/signup')}>
              Sign up as Partner
            </button>
          </div>
        </div>

        <div className='phone-preview'>
          <div className='phone-notch' />
          <div className='phone-content'>
            <h3>Today</h3>
            <p>Assigned Orders: 12</p>
            <p>Completed: 9</p>
            <p>Earnings: ₹1,540</p>
            <span className='status-chip'>Online</span>
          </div>
        </div>
      </section>

      <section id='features' className='feature-grid'>
        <article className='feature-card'>
          <h4>Smart Assignments</h4>
          <p>Only available partners receive new requests.</p>
        </article>
        <article className='feature-card'>
          <h4>Lifecycle Updates</h4>
          <p>Move from accepted to delivered in one flow.</p>
        </article>
        <article className='feature-card'>
          <h4>Earnings Overview</h4>
          <p>Track total earnings and per-order payouts.</p>
        </article>
      </section>

      <footer id='join' className='landing-footer'>
        <p>© {new Date().getFullYear()} ZESTO Delivery</p>
      </footer>

      {showAuth && (
        <Login
          initialMode={authMode}
          onClose={() => setShowAuth(false)}
        />
      )}
    </div>
  )
}

export default Home
