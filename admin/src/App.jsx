import React from 'react'
import Navbar from './components/Navbar/Navbar'
import Sidebar from './components/Sidebar/Sidebar'
import { Navigate, Route, Routes } from 'react-router-dom'
import Add from './pages/Add/Add'
import List from './pages/List/List'
import Orders from './pages/Orders/Orders'
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import Login from './pages/Login/Login'
import Dashboard from './pages/Dashboard/Dashboard'
import Users from './pages/Users/Users'
import Restaurants from './pages/Restaurants/Restaurants'
import DeliveryPartners from './pages/DeliveryPartners/DeliveryPartners'
import Payments from './pages/Payments/Payments'
import Complaints from './pages/Complaints/Complaints'
import Reviews from './pages/Reviews/Reviews'
import MenuReviews from './pages/Reviews/MenuReviews'
import Chat from './pages/Chat/Chat'
import Notifications from './pages/Notifications/Notifications'
import Settings from './pages/Settings/Settings'
import Catalogs from './pages/Catalogs/Catalogs'
import AuditLogs from './pages/AuditLogs/AuditLogs'
import Support from './pages/Support/Support'
import ProtectedRoute from './components/ProtectedRoute'
import { ADMIN_ROLES } from './config/services'
import { useAuth } from './context/AuthContext'

const App = () => {
  const { isAuthenticated } = useAuth()

  return (
    <>
      <ToastContainer />
      <Routes>
        <Route path='/login' element={<Login />} />
        {!isAuthenticated && <Route path='*' element={<Navigate to='/login' replace />} />}
      </Routes>

      {isAuthenticated && (
      <div className='app'>
        <Navbar />
        <div className="app-shell">
          <Sidebar />
          <main className='app-main-scroll'>
            <Routes>
              <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
              <Route path="/users" element={<ProtectedRoute><Users /></ProtectedRoute>} />
              <Route path="/restaurants" element={<ProtectedRoute roles={[ADMIN_ROLES.SUPER_ADMIN, ADMIN_ROLES.OPS_ADMIN]}><Restaurants /></ProtectedRoute>} />
              <Route path="/delivery-partners" element={<ProtectedRoute roles={[ADMIN_ROLES.SUPER_ADMIN, ADMIN_ROLES.OPS_ADMIN]}><DeliveryPartners /></ProtectedRoute>} />
              <Route path="/orders" element={<ProtectedRoute><Orders /></ProtectedRoute>} />
              <Route path="/payments" element={<ProtectedRoute roles={[ADMIN_ROLES.SUPER_ADMIN, ADMIN_ROLES.OPS_ADMIN]}><Payments /></ProtectedRoute>} />
              <Route path="/complaints" element={<ProtectedRoute><Complaints /></ProtectedRoute>} />
              <Route path="/reviews" element={<ProtectedRoute><Reviews /></ProtectedRoute>} />
              <Route path="/reviews/menu/:restaurantId" element={<ProtectedRoute><MenuReviews /></ProtectedRoute>} />
              <Route path="/chat" element={<ProtectedRoute roles={[ADMIN_ROLES.SUPER_ADMIN, ADMIN_ROLES.OPS_ADMIN, ADMIN_ROLES.SUPPORT_ADMIN]}><Chat /></ProtectedRoute>} />
              <Route path="/notifications" element={<ProtectedRoute roles={[ADMIN_ROLES.SUPER_ADMIN, ADMIN_ROLES.OPS_ADMIN]}><Notifications /></ProtectedRoute>} />
              <Route path="/settings" element={<ProtectedRoute roles={[ADMIN_ROLES.SUPER_ADMIN]}><Settings /></ProtectedRoute>} />
              <Route path="/catalogs" element={<ProtectedRoute roles={[ADMIN_ROLES.SUPER_ADMIN, ADMIN_ROLES.OPS_ADMIN]}><Catalogs /></ProtectedRoute>} />
              <Route path="/audit-logs" element={<ProtectedRoute roles={[ADMIN_ROLES.SUPER_ADMIN]}><AuditLogs /></ProtectedRoute>} />
              <Route path="/support" element={<ProtectedRoute><Support /></ProtectedRoute>} />
              <Route path="/add" element={<ProtectedRoute roles={[ADMIN_ROLES.SUPER_ADMIN, ADMIN_ROLES.OPS_ADMIN]}><Add /></ProtectedRoute>} />
              <Route path="/list" element={<ProtectedRoute roles={[ADMIN_ROLES.SUPER_ADMIN, ADMIN_ROLES.OPS_ADMIN]}><List /></ProtectedRoute>} />
              <Route path="*" element={<Navigate to='/' replace />} />
            </Routes>
          </main>
        </div>
      </div>
      )}
    </>
  )
}

export default App