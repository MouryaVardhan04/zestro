import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

function Navbar({ onAuthOpen }) {
  const navigate = useNavigate()
  const { isAuthenticated, logout } = useAuth()

  return (
    <header className='landing-nav'>
      <Link to='/' className='brand-logo'>
        <span className='brand-logo-icon'>🛵</span>
        <span className='brand-logo-text'>ZESTO Partner</span>
      </Link>

      <div className='landing-actions'>
        {isAuthenticated ? (
          <>
            <button className='landing-cta' onClick={() => navigate('/')}>Dashboard</button>
            <button className='landing-cta ghost' onClick={logout}>Logout</button>
          </>
        ) : (
          <>
            <button
              className='landing-cta ghost'
              onClick={() => (onAuthOpen ? onAuthOpen('Sign Up') : navigate('/signup'))}
            >
              Sign Up
            </button>
            <button
              className='landing-cta'
              onClick={() => (onAuthOpen ? onAuthOpen('Login') : navigate('/login'))}
            >
              Partner Login
            </button>
          </>
        )}
      </div>
    </header>
  )
}

export default Navbar
