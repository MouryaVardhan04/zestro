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
import Profile from './pages/Profile/Profile'
import Earnings from './pages/Earnings/Earnings'
import Reviews from './pages/Reviews/Reviews'
import Complaints from './pages/Complaints/Complaints'
import Offers from './pages/Offers/Offers'
import Inventory from './pages/Inventory/Inventory'
import Dining from './pages/Dining/Dining'
import Notifications from './pages/Notifications/Notifications'
import Settings from './pages/Settings/Settings'
import Support from './pages/Support/Support'
import ProtectedRoute from './components/ProtectedRoute'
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

      {isAuthenticated && <div className='app'>
        <Navbar />
        <hr />
        <div className="app-content">
          <Sidebar />
          <div className='route-scroll-area'>
            <Routes>
              <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
              <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
              <Route path="/menu/add" element={<ProtectedRoute><Add /></ProtectedRoute>} />
              <Route path="/menu/list" element={<ProtectedRoute><List /></ProtectedRoute>} />
              <Route path="/orders" element={<ProtectedRoute><Orders /></ProtectedRoute>} />
              <Route path="/earnings" element={<ProtectedRoute><Earnings /></ProtectedRoute>} />
              <Route path="/reviews" element={<ProtectedRoute><Reviews /></ProtectedRoute>} />
              <Route path="/complaints" element={<ProtectedRoute><Complaints /></ProtectedRoute>} />
              <Route path="/complaint" element={<ProtectedRoute><Complaints /></ProtectedRoute>} />
              <Route path="/omplaint" element={<ProtectedRoute><Complaints /></ProtectedRoute>} />
              <Route path="/omplaints" element={<ProtectedRoute><Complaints /></ProtectedRoute>} />
              <Route path="/offers" element={<ProtectedRoute><Offers /></ProtectedRoute>} />
              <Route path="/inventory" element={<ProtectedRoute><Inventory /></ProtectedRoute>} />
              <Route path="/dining" element={<ProtectedRoute><Dining /></ProtectedRoute>} />
              <Route path="/notifications" element={<ProtectedRoute><Notifications /></ProtectedRoute>} />
              <Route path="/chat" element={<ProtectedRoute><Notifications /></ProtectedRoute>} />
              <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
              <Route path="/support" element={<ProtectedRoute><Support /></ProtectedRoute>} />
              <Route path="*" element={<Navigate to='/' replace />} />
            </Routes>
          </div>
        </div>
      </div>
      }
    </>
  )
}

export default App