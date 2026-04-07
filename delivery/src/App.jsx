import { Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import ProtectedRoute from './components/ProtectedRoute'
import { useAuth } from './context/AuthContext'
import Login from './pages/Login'
import Home from './pages/Home'
import Dashboard from './pages/Dashboard'
import Nearby from './pages/Nearby'
import Orders from './pages/Orders'
import Earnings from './pages/Earnings'
import Profile from './pages/Profile'
import CurrentOrder from './pages/CurrentOrder'

function App() {
  const { isAuthenticated } = useAuth()

  return (
    isAuthenticated ? (
      <Routes>
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <Layout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Nearby />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="current-order" element={<CurrentOrder />} />
          <Route path="orders" element={<Orders />} />
          <Route path="earnings" element={<Earnings />} />
          <Route path="profile" element={<Profile />} />
        </Route>
        <Route path="/partner" element={<Navigate to="/" replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    ) : (
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Home defaultAuth="Login" />} />
        <Route path="/signup" element={<Home defaultAuth="Sign Up" />} />
        <Route path="/partner" element={<Navigate to="/" replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    )
  )
}

export default App
