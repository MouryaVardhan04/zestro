import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const ProtectedRoute = ({ children, roles = [] }) => {
  const { isAuthenticated, hasRole } = useAuth()

  if (!isAuthenticated) {
    return <Navigate to='/login' replace />
  }

  if (!hasRole(roles)) {
    return <Navigate to='/' replace />
  }

  return children
}

export default ProtectedRoute
