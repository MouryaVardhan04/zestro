import React, { useEffect, useMemo, useState } from 'react'
import './Orders.css'
import { toast } from 'react-toastify';
import axios from 'axios';
import { assets, url, currency } from '../../assets/assets';

const Order = () => {

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeStatus, setActiveStatus] = useState('ALL');
  const [query, setQuery] = useState('');
  const [etaModal, setEtaModal] = useState({ isOpen: false, orderId: '', value: '20' });
  const [etaSaving, setEtaSaving] = useState(false);
  const [clockNow, setClockNow] = useState(Date.now());

  const fetchAllOrders = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${url}/api/order/list`)
      if (response.data.success) {
        setOrders((response.data.data || []).reverse());
      }
      else {
        toast.error("Error")
      }
    } catch (error) {
      toast.error(error?.message || 'Failed to load orders')
    } finally {
      setLoading(false);
    }
  }

  const statusHandler = async (event, orderId) => {
    const response = await axios.post(`${url}/api/order/status`, {
      orderId,
      status: event.target.value
    })
    if (response.data.success) {
      if (response.data.assignment && !response.data.assignment.assigned) {
        toast.error(`Partner assignment failed: ${response.data.assignment.reason}`)
      }
      await fetchAllOrders();
    }
  }

  const setPrepTime = async (orderId, prepTimeMins) => {
    try {
      const response = await axios.post(`${url}/api/order/prep-time`, { orderId, prepTimeMins: Number(prepTimeMins || 0) })
      if (response.data.success) {
        toast.success('Preparation time updated')
        await fetchAllOrders()
        return true;
      }
      toast.error(response?.data?.message || 'Failed to update prep time')
      return false;
    } catch (error) {
      toast.error(error?.response?.data?.message || error?.message || 'Failed to update prep time')
      return false;
    }
  }

  const rejectOrCancel = async (orderId, status) => {
    const reason = window.prompt('Enter reason')
    if (!reason) return
    const response = await axios.post(`${url}/api/order/status`, { orderId, status, reason })
    if (response.data.success) {
      toast.success(`Order ${status.toLowerCase()}`)
      fetchAllOrders()
    }
  }

  const openEtaModal = (orderId, currentEta) => {
    setEtaModal({
      isOpen: true,
      orderId,
      value: String(Number(currentEta || 20))
    });
  }

  const closeEtaModal = () => {
    setEtaModal({ isOpen: false, orderId: '', value: '20' });
  }

  const saveEta = async () => {
    const parsed = Number(etaModal.value);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      toast.error('Enter a valid ETA in minutes');
      return;
    }
    setEtaSaving(true);
    const saved = await setPrepTime(etaModal.orderId, parsed);
    setEtaSaving(false);
    if (saved) {
      closeEtaModal();
    }
  }



  useEffect(() => {
    fetchAllOrders();
  }, [])

  useEffect(() => {
    const timer = setInterval(() => setClockNow(Date.now()), 60000);
    return () => clearInterval(timer);
  }, [])

  const getRemainingPrepMinutes = (order) => {
    const total = Number(order?.prepTimeMins || 0);
    if (!Number.isFinite(total) || total <= 0) return 0;

    const startRef = order?.prepTimeSetAt || order?.date;
    const startMs = startRef ? new Date(startRef).getTime() : NaN;
    if (!Number.isFinite(startMs)) return Math.max(Math.round(total), 0);

    const elapsed = Math.floor((clockNow - startMs) / 60000);
    return Math.max(Math.round(total) - Math.max(elapsed, 0), 0);
  }

  const formatAddress = (address = {}) => {
    const modern = [
      address?.fullAddress || [address?.houseNo, address?.street].filter(Boolean).join(', '),
      address?.landmark,
      address?.city || address?.district,
      address?.state,
      address?.country,
      address?.pincode
    ].filter(Boolean).join(', ');

    if (modern) return modern;

    return [
      address?.street,
      address?.city,
      address?.state,
      address?.country,
      address?.zipcode
    ].filter(Boolean).join(', ');
  }

  const getCustomerName = (address = {}) => {
    return String(
      address?.fullName ||
      [address?.firstName, address?.lastName].filter(Boolean).join(' ') ||
      'Customer'
    ).trim();
  }

  const statusFilters = ['ALL', 'CREATED', 'ACCEPTED', 'PREPARING', 'READY', 'PICKED', 'FOOD DELIVERED', 'REJECTED', 'CANCELLED'];

  const filteredOrders = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return orders.filter((order) => {
      const byStatus = activeStatus === 'ALL' || order?.status === activeStatus;
      if (!needle) return byStatus;

      const itemText = Array.isArray(order?.items)
        ? order.items.map((item) => `${item?.name || ''} ${item?.quantity || ''}`).join(' ')
        : '';
      const haystack = [
        String(order?._id || ''),
        getCustomerName(order?.address),
        order?.address?.phone,
        formatAddress(order?.address),
        itemText
      ].join(' ').toLowerCase();
      return byStatus && haystack.includes(needle);
    });
  }, [orders, activeStatus, query]);

  const stats = useMemo(() => {
    const total = orders.length;
    const preparing = orders.filter((o) => ['CREATED', 'ACCEPTED', 'PREPARING'].includes(String(o?.status || ''))).length;
    const ready = orders.filter((o) => String(o?.status || '') === 'READY').length;
    const picked = orders.filter((o) => ['PICKED', 'FOOD DELIVERED'].includes(String(o?.status || ''))).length;
    return { total, preparing, ready, picked };
  }, [orders]);

  return (
    <div className='order add'>
      <div className='orders-header'>
        <div>
          <h3>Real-Time Order Management</h3>
          <p>Track, process, and update all incoming restaurant orders.</p>
        </div>
        <button className='orders-refresh-btn' onClick={fetchAllOrders} disabled={loading}>
          {loading ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      <div className='orders-stats'>
        <div className='orders-stat-card'>
          <span>Total</span>
          <strong>{stats.total}</strong>
        </div>
        <div className='orders-stat-card'>
          <span>Preparing</span>
          <strong>{stats.preparing}</strong>
        </div>
        <div className='orders-stat-card'>
          <span>Ready</span>
          <strong>{stats.ready}</strong>
        </div>
        <div className='orders-stat-card'>
          <span>Picked</span>
          <strong>{stats.picked}</strong>
        </div>
      </div>

      <div className='orders-controls'>
        <input
          type='text'
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder='Search by customer, phone, order id, or item'
        />
        <div className='orders-filter-row'>
          {statusFilters.map((status) => (
            <button
              key={status}
              type='button'
              className={`orders-filter-pill ${activeStatus === status ? 'active' : ''}`}
              onClick={() => setActiveStatus(status)}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      <div className="order-list">
        {loading ? <p className='orders-empty'>Loading orders...</p> : null}

        {!loading && !filteredOrders.length ? (
          <div className='orders-empty-card'>
            <img src={assets.parcel_icon} alt='No Orders' />
            <h4>No orders found</h4>
            <p>Try changing the status filter or search query.</p>
          </div>
        ) : null}

        {!loading && filteredOrders.map((order, index) => {
          const items = Array.isArray(order?.items) ? order.items : [];
          const itemSummary = items.map((item) => `${item?.name} x ${item?.quantity}`).join(', ');
          const orderInstruction = String(order?.specialInstructions || order?.address?.specialInstructions || '').trim();
          const etaRemaining = getRemainingPrepMinutes(order);
          return (
            <div key={order?._id || index} className={`order-item ${order.isDelayed ? 'delayed' : ''}`}>
              <div className='order-item-main'>
                <div className='order-item-icon-wrap'>
                  <img src={assets.parcel_icon} alt="Order" />
                </div>
                <div className='order-item-content'>
                  <div className='order-item-top'>
                    <p className='order-item-id'>Order #{String(order?._id || '').slice(-6).toUpperCase()}</p>
                    <span className={`status-chip ${String(order?.status || '').toLowerCase()}`}>{order?.status || 'CREATED'}</span>
                  </div>
                  <p className='order-item-food'>{itemSummary}</p>
                  <p className='order-item-name'>{getCustomerName(order?.address)}</p>
                  <p className='order-item-address'>{formatAddress(order?.address)}</p>
                  <p className='order-item-phone'>{order?.address?.phone || '-'}</p>
                  {order?.partner ? (
                    <p className='order-item-partner'>
                      <span className='order-item-note-label'>Delivery Partner:</span>
                      {' '}{order.partner.name} · {order.partner.phone} · {order.partner.vehicleType}
                    </p>
                  ) : null}
                  <p className='order-item-note'>
                    <span className='order-item-note-label'>Order specification:</span> {orderInstruction || 'No specification'}
                  </p>
                </div>
              </div>

              <div className='order-item-side'>
                <p className='order-item-amount'>{currency}{Number(order?.amount || 0).toFixed(2)}</p>
                <p className='order-item-meta'>Items: {items.length}</p>
                <p className='order-item-meta'>Priority: {order.priority || 'NORMAL'}</p>
                <p className='order-item-meta'>ETA: {Number(order?.prepTimeMins || 0) > 0 ? `${etaRemaining} mins` : 'Not set'}</p>
                <p className='order-item-meta'>Payment: {order?.payment ? 'Paid Online' : 'Cash/UPI (COD)'}</p>

                <div className='order-actions'>
                  <select onChange={(e) => statusHandler(e, order._id)} value={order.status} name="status-select">
                    <option value="CREATED">CREATED</option>
                    <option value="ACCEPTED">ACCEPTED</option>
                    <option value="PREPARING">PREPARING</option>
                    <option value="READY">READY</option>
                    <option value="PICKED">PICKED</option>
                    <option value="FOOD DELIVERED">FOOD DELIVERED</option>
                    <option value="REJECTED">REJECTED</option>
                    <option value="CANCELLED">CANCELLED</option>
                  </select>
                  <div className='order-action-row'>
                    <button className='table-action' onClick={() => openEtaModal(order._id, order.prepTimeMins || 20)}>Set ETA</button>
                    <button className='table-action danger' onClick={() => rejectOrCancel(order._id, 'REJECTED')}>Reject</button>
                    <button className='table-action danger' onClick={() => rejectOrCancel(order._id, 'CANCELLED')}>Cancel</button>
                  </div>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {etaModal.isOpen ? (
        <div className='eta-modal-overlay' onClick={closeEtaModal}>
          <div className='eta-modal-card' onClick={(e) => e.stopPropagation()}>
            <h4>Set preparation time</h4>
            <p>Enter ETA in minutes for this order.</p>
            <input
              type='number'
              min='1'
              step='1'
              value={etaModal.value}
              onChange={(e) => setEtaModal((prev) => ({ ...prev, value: e.target.value }))}
              placeholder='e.g. 20'
            />
            <div className='eta-modal-actions'>
              <button type='button' className='table-action' onClick={closeEtaModal}>Cancel</button>
              <button type='button' className='table-action' onClick={saveEta} disabled={etaSaving}>
                {etaSaving ? 'Saving...' : 'Save ETA'}
              </button>
            </div>
          </div>
        </div>
      ) : null}

    </div>
  )
}

export default Order
