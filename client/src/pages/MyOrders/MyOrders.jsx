import React, { useContext, useEffect, useState } from 'react'
import './MyOrders.css'
import axios from 'axios'
import { StoreContext } from '../../Context/StoreContext';
import { assets } from '../../assets/assets';
import { toast } from 'react-toastify';
import { useNavigate } from 'react-router-dom';

const COMPLAINT_OPTIONS = [
  { value: 'DELIVERY_LATE', label: 'Delivery late' },
  { value: 'HOSPITALITY', label: 'No proper hospitality' },
  { value: 'FOOD_QUALITY', label: 'Food quality issue' },
  { value: 'ISSUE_REFUND', label: 'Issue refund' },
  { value: 'OTHER', label: 'Other' }
];

const MyOrders = () => {
  
  const [data,setData] =  useState([]);
  const [loading, setLoading] = useState(false);
  const [clockNow, setClockNow] = useState(Date.now());
  const [restaurantsById, setRestaurantsById] = useState({});
  const [reviewModal, setReviewModal] = useState({
    isOpen: false,
    order: null,
    restaurantRating: 5,
    restaurantComment: '',
    itemRatings: {},
    itemComments: {},
    submitting: false
  });
  const [complaintModal, setComplaintModal] = useState({
    isOpen: false,
    order: null,
    category: 'DELIVERY_LATE',
    message: '',
    imageFile: null,
    submitting: false
  });
  const [trackModal, setTrackModal] = useState({
    isOpen: false,
    order: null,
    submitting: false
  });
  const {url,token,currency,addToCart} = useContext(StoreContext);
  const navigate = useNavigate();

  const getImageUrl = (value) => {
    const raw = String(value || '').trim();
    if (!raw) return '';
    if (/^https?:\/\//i.test(raw)) return raw;
    return `${url}/images/${raw.replace(/^uploads\//, '')}`;
  }

  const fetchRestaurants = async () => {
    try {
      const response = await axios.get(url + '/api/restaurant/public/list');
      const rows = Array.isArray(response?.data?.data) ? response.data.data : [];
      const mapped = rows.reduce((acc, row) => {
        acc[String(row?.id || '')] = row;
        return acc;
      }, {});
      setRestaurantsById(mapped);
    } catch {
      setRestaurantsById({});
    }
  }

  const fetchOrders = async () => {
    if (!token) {
      setData([]);
      return;
    }
    try {
      setLoading(true);
      const response = await axios.post(url+"/api/order/userorders",{},{headers:{token}});
      setData(Array.isArray(response?.data?.data) ? response.data.data : []);
    } catch (error) {
      console.error('Orders fetch failed:', error?.message);
      setData([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(()=>{
    if (token) {
      fetchOrders();
      fetchRestaurants();
    }
  },[token])

  useEffect(() => {
    const timer = setInterval(() => setClockNow(Date.now()), 60000);
    return () => clearInterval(timer);
  }, []);

  const formatDate = (value) => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '-';
    return date.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  const formatOrderAddress = (address) => {
    if (!address || typeof address !== 'object') return 'Address not available';
    const modern = [
      address.fullAddress || [address.houseNo, address.street].filter(Boolean).join(', '),
      address.landmark,
      address.city || address.district,
      address.state,
      address.country,
      address.pincode
    ].filter(Boolean).join(', ');

    if (modern) return modern;

    const legacy = [
      address.street,
      address.city,
      address.state,
      address.zipcode,
      address.country
    ].filter(Boolean).join(', ');
    return legacy || 'Address not available';
  }

  const getStatusClass = (status = '') => {
    const normalized = String(status).toLowerCase();
    if (normalized.includes('food delivered') || normalized.includes('delivered')) return 'delivered';
    if (normalized.includes('out for') || normalized.includes('shipped')) return 'onway';
    if (normalized.includes('cancel')) return 'cancelled';
    return 'processing';
  }

  const isPastOrder = (order) => {
    const normalized = String(order?.status || '').toLowerCase();
    return normalized.includes('food delivered') || normalized.includes('delivered') || normalized.includes('cancel') || normalized.includes('reject');
  }

  const isDeliveredOrder = (order) => {
    const normalized = String(order?.status || '').toLowerCase();
    return normalized.includes('food delivered') || normalized.includes('delivered');
  }

  const getDeliveryStage = (order) => {
    const delivery = String(order?.deliveryStatus || '').toLowerCase();
    if (delivery.includes('delivered')) return 5;
    if (delivery.includes('out_for_delivery') || delivery.includes('out for')) return 4;
    if (delivery.includes('picked_up') || delivery.includes('picked up')) return 3;
    if (delivery.includes('arrived_at_restaurant') || delivery.includes('arrived')) return 2;
    if (delivery.includes('accepted') || delivery.includes('assigned')) return 1;
    return 0;
  }

  const canReviewOrder = (order) => isDeliveredOrder(order);
  const canFileComplaint = (order) => isDeliveredOrder(order);

  const getRemainingPrepMinutes = (order) => {
    const total = Number(order?.prepTimeMins || 0);
    if (!Number.isFinite(total) || total <= 0) return 0;

    const startRef = order?.prepTimeSetAt || order?.date;
    const startMs = startRef ? new Date(startRef).getTime() : NaN;
    if (!Number.isFinite(startMs)) return Math.max(Math.round(total), 0);

    const elapsed = Math.floor((clockNow - startMs) / 60000);
    return Math.max(Math.round(total) - Math.max(elapsed, 0), 0);
  }

  const getOrderRestaurantId = (order) => {
    const items = Array.isArray(order?.items) ? order.items : [];
    const first = items.find((item) => item?.restaurantId);
    return String(first?.restaurantId || '').trim();
  }

  const getOrderUserName = (order) => {
    return String(order?.address?.fullName || order?.address?.firstName || 'Guest').trim() || 'Guest';
  }

  const uniqueFoodItemsFromOrder = (order) => {
    const items = Array.isArray(order?.items) ? order.items : [];
    const byId = new Map();
    items.forEach((item) => {
      const id = String(item?._id || item?.foodId || '').trim();
      if (!id || byId.has(id)) return;
      byId.set(id, item);
    });
    return Array.from(byId.values());
  }

  const openReviewModal = (order) => {
    const uniqueItems = uniqueFoodItemsFromOrder(order);
    const itemRatings = {};
    const itemComments = {};
    uniqueItems.forEach((item) => {
      const id = String(item?._id || item?.foodId || '').trim();
      if (!id) return;
      itemRatings[id] = 5;
      itemComments[id] = '';
    });

    setReviewModal({
      isOpen: true,
      order,
      restaurantRating: 5,
      restaurantComment: '',
      itemRatings,
      itemComments,
      submitting: false
    });
  }

  const renderStars = (value, onChange) => (
    <div className='stars-row'>
      {[1, 2, 3, 4, 5].map((score) => (
        <button
          key={score}
          type='button'
          className={`star-btn ${Number(value) >= score ? 'active' : ''}`}
          onClick={() => onChange(score)}
          aria-label={`Rate ${score} stars`}
        >
          ★
        </button>
      ))}
    </div>
  )

  const closeReviewModal = () => {
    setReviewModal({
      isOpen: false,
      order: null,
      restaurantRating: 5,
      restaurantComment: '',
      itemRatings: {},
      itemComments: {},
      submitting: false
    });
  }

  const openComplaintModal = (order) => {
    setComplaintModal({
      isOpen: true,
      order,
      category: 'DELIVERY_LATE',
      message: '',
      imageFile: null,
      submitting: false
    });
  }

  const closeComplaintModal = () => {
    setComplaintModal({
      isOpen: false,
      order: null,
      category: 'DELIVERY_LATE',
      message: '',
      imageFile: null,
      submitting: false
    });
  }

  const openTrackModal = (order) => {
    setTrackModal({
      isOpen: true,
      order,
      submitting: false
    });
  }

  const closeTrackModal = () => {
    setTrackModal({
      isOpen: false,
      order: null,
      submitting: false
    });
  }

  const handlePayOnlineNow = () => {
    if (!trackModal.order) return;
    toast.info('Pay Online Now is available through the checkout flow.');
  }

  const handleOrderAgain = async (order) => {
    const items = Array.isArray(order?.items) ? order.items : [];
    if (!items.length) {
      toast.error('No items found in this order');
      return;
    }

    try {
      for (const item of items) {
        const foodId = String(item?._id || item?.foodId || '').trim();
        const qty = Math.max(0, Number(item?.quantity || 0));
        if (!foodId || qty <= 0) continue;
        for (let i = 0; i < qty; i += 1) {
          // eslint-disable-next-line no-await-in-loop
          await addToCart(foodId);
        }
      }
      toast.success('Items added to cart');
      navigate('/cart');
    } catch (error) {
      toast.error(error?.message || 'Failed to add items again');
    }
  }

  const submitComplaint = async () => {
    const order = complaintModal.order;
    if (!order) return;

    const trimmedMessage = String(complaintModal.message || '').trim();
    if (!trimmedMessage) {
      toast.error('Please enter your message');
      return;
    }

    try {
      setComplaintModal((prev) => ({ ...prev, submitting: true }));
      const formData = new FormData();
      formData.append('orderId', String(order?._id || ''));
      formData.append('category', complaintModal.category);
      formData.append('message', trimmedMessage);
      if (complaintModal.imageFile) {
        formData.append('image', complaintModal.imageFile);
      }

      await axios.post(`${url}/api/order/complaint`, formData, {
        headers: {
          token,
          'Content-Type': 'multipart/form-data'
        }
      });

      toast.success('Complaint submitted');
      closeComplaintModal();
    } catch (error) {
      const statusCode = Number(error?.response?.status || 0);
      if (statusCode === 409) {
        try {
          await axios.post(`${url}/api/order/complaint/message`, {
            orderId: String(order?._id || ''),
            message: trimmedMessage,
            userName: getOrderUserName(order)
          }, {
            headers: { token }
          });
          toast.success('Support message sent');
          closeComplaintModal();
          return;
        } catch (followupError) {
          toast.error(followupError?.response?.data?.message || followupError?.message || 'Failed to send support message');
        }
      } else {
        toast.error(error?.response?.data?.message || error?.message || 'Failed to submit complaint');
      }
      setComplaintModal((prev) => ({ ...prev, submitting: false }));
    }
  }

  const submitReview = async () => {
    const order = reviewModal.order;
    if (!order) return;

    const restaurantId = getOrderRestaurantId(order);
    if (!restaurantId) {
      toast.error('Restaurant id missing for this order');
      return;
    }

    const userName = getOrderUserName(order);
    setReviewModal((prev) => ({ ...prev, submitting: true }));

    try {
      await axios.post(`${url}/api/restaurant/public/${restaurantId}/reviews`, {
        userName,
        rating: Number(reviewModal.restaurantRating || 5),
        comment: String(reviewModal.restaurantComment || '').trim()
      }, { headers: { token } });

      const uniqueItems = uniqueFoodItemsFromOrder(order);
      for (const item of uniqueItems) {
        const foodId = String(item?._id || item?.foodId || '').trim();
        if (!foodId) continue;
        const foodRating = Number(reviewModal.itemRatings?.[foodId] || 0);
        if (!Number.isFinite(foodRating) || foodRating < 1 || foodRating > 5) continue;

        // eslint-disable-next-line no-await-in-loop
        await axios.post(`${url}/api/food/review`, {
          foodId,
          orderId: String(order?._id || ''),
          userName,
          rating: foodRating,
          comment: String(reviewModal.itemComments?.[foodId] || '').trim()
        }, { headers: { token } });
      }

      toast.success('Thanks for your review!');
      closeReviewModal();
      await fetchOrders();
    } catch (error) {
      toast.error(error?.response?.data?.message || error?.message || 'Failed to submit review');
      setReviewModal((prev) => ({ ...prev, submitting: false }));
    }
  }

  const activeOrders = data.filter((order) => !isPastOrder(order));
  const pastOrders = data.filter((order) => isPastOrder(order));
  const totalSpent = data.reduce((sum, order) => sum + Number(order?.amount || 0), 0);
  const deliveredCount = data.filter((order) => String(order?.status || '').toLowerCase().includes('delivered')).length;

  const renderOrderCard = (order, index) => {
    const orderedItems = Array.isArray(order?.items) ? order.items : [];
    const etaRemaining = getRemainingPrepMinutes(order);
    const discountAmount = Number(order?.discountAmount || 0);
    const itemSummary = orderedItems
      .slice(0, 3)
      .map((item) => `${item.name} x ${item.quantity}`)
      .join(', ');

    return (
      <div key={order?._id || index} className='my-orders-order'>
          <div className='order-main'>
            <div className='order-icon-wrap'>
              <img src={assets.parcel_icon} alt="Order" />
            </div>
            <div className='order-content'>
              <div className='order-top'>
                <p className='order-id'>Order #{String(order?._id || '').slice(-6).toUpperCase()}</p>
                <span className={`order-status ${getStatusClass(order?.status)}`}>
                  {order?.status || 'Food Processing'}
                </span>
              </div>
              <p className='order-items'>
                {itemSummary || 'Items unavailable'}
                {orderedItems.length > 3 ? ` +${orderedItems.length - 3} more` : ''}
              </p>
              <div className='order-meta-chips'>
                <span className='meta-chip'>🧾 {orderedItems.length} item{orderedItems.length === 1 ? '' : 's'}</span>
                {discountAmount > 0 ? <span className='meta-chip discount'>💸 Saved {currency}{discountAmount.toFixed(0)}</span> : null}
                {order?.specialInstructions ? <span className='meta-chip note'>📝 Has instructions</span> : null}
              </div>
              <p className='order-address'>{formatOrderAddress(order?.address)}</p>
              <p className='order-date'>Placed on {formatDate(order?.date)}</p>
            </div>
          </div>

          <div className='order-side'>
            <p className='order-total'>{currency}{Number(order?.amount || 0).toFixed(2)}</p>
            <p className='order-items-count'>{orderedItems.length} item{orderedItems.length === 1 ? '' : 's'}</p>
            {!isDeliveredOrder(order) ? (
              <button className='track-order-btn' onClick={() => openTrackModal(order)}>
                Track Order
                {Number(order?.prepTimeMins || 0) > 0 ? <span className='track-eta-dot'>• {etaRemaining} min</span> : null}
              </button>
            ) : null}
            <div className='order-actions-grid'>
              {isDeliveredOrder(order) ? (
                <button type='button' className='order-again-btn' onClick={() => handleOrderAgain(order)}>
                  Order Again
                </button>
              ) : null}
              {canReviewOrder(order) ? (
                <button type='button' className='review-order-btn' onClick={() => openReviewModal(order)}>
                  Rate Order
                </button>
              ) : null}
              {canFileComplaint(order) ? (
                <button type='button' className='complaint-order-btn' onClick={() => openComplaintModal(order)}>
                  Issue / Complaint
                </button>
              ) : null}
            </div>
          </div>
      </div>
    )
  }

  const reviewRestaurantId = getOrderRestaurantId(reviewModal.order);
  const reviewRestaurant = restaurantsById[reviewRestaurantId] || null;
  const reviewRestaurantLogo = getImageUrl(reviewRestaurant?.logo);

  return (
    <div className='my-orders'>
      <div className='my-orders-header'>
        <div>
          <h2>My Orders</h2>
          <p>Track your active and previous orders in one place.</p>
          <div className='orders-kpi-row'>
            <span className='orders-kpi-chip'>Active: {activeOrders.length}</span>
            <span className='orders-kpi-chip'>Delivered: {deliveredCount}</span>
            <span className='orders-kpi-chip accent'>Total Spent: {currency}{totalSpent.toFixed(0)}</span>
          </div>
        </div>
        <button className='orders-refresh-btn' onClick={fetchOrders} disabled={loading}>
          {loading ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      <div className="container">
        {loading ? <p className='my-orders-empty'>Loading your orders...</p> : null}

        {!loading && !data.length ? (
          <div className='my-orders-empty-card'>
            <img src={assets.parcel_icon} alt="No orders" />
            <h3>No orders yet</h3>
            <p>Place your first order to see it here.</p>
          </div>
        ) : null}

        {!loading && activeOrders.length ? (
          <div className='orders-section'>
            <div className='orders-section-head'>
              <h3>Current Orders</h3>
              <span>{activeOrders.length} ongoing</span>
            </div>
            <div className='orders-section-list'>
              {activeOrders.map((order, index) => renderOrderCard(order, `active-${index}`))}
            </div>
          </div>
        ) : null}

        {!loading && pastOrders.length ? (
          <div className='orders-section'>
            <div className='orders-section-head'>
              <h3>Past Orders</h3>
              <span>{pastOrders.length} completed</span>
            </div>
            <div className='orders-section-list'>
              {pastOrders.map((order, index) => renderOrderCard(order, `past-${index}`))}
            </div>
          </div>
        ) : null}
      </div>
      {trackModal.isOpen ? (
        <div className='track-modal-overlay' onClick={closeTrackModal}>
          <div className='track-modal-card' onClick={(e) => e.stopPropagation()}>
            <div className='track-modal-header'>
              <div>
                <h3>Track Order</h3>
                <p>Order #{String(trackModal.order?._id || trackModal.order?.id || '').slice(-6).toUpperCase()}</p>
              </div>
              <button type='button' className='track-modal-close' onClick={closeTrackModal}>✕</button>
            </div>

            <div className='track-stages-container'>
              <div className='track-stage-item'>
                <div className={`track-stage-dot ${getDeliveryStage(trackModal.order) >= 1 ? 'completed' : ''}`}>
                  {getDeliveryStage(trackModal.order) >= 1 ? '✓' : '1'}
                </div>
                <div className='track-stage-label'>Accepted</div>
              </div>
              <div className={`track-stage-line ${getDeliveryStage(trackModal.order) >= 2 ? 'completed' : ''}`} />
              <div className='track-stage-item'>
                <div className={`track-stage-dot ${getDeliveryStage(trackModal.order) >= 2 ? 'completed' : ''}`}>
                  {getDeliveryStage(trackModal.order) >= 2 ? '✓' : '2'}
                </div>
                <div className='track-stage-label'>Food Ready</div>
              </div>
              <div className={`track-stage-line ${getDeliveryStage(trackModal.order) >= 3 ? 'completed' : ''}`} />
              <div className='track-stage-item'>
                <div className={`track-stage-dot ${getDeliveryStage(trackModal.order) >= 3 ? 'completed' : ''}`}>
                  {getDeliveryStage(trackModal.order) >= 3 ? '✓' : '3'}
                </div>
                <div className='track-stage-label'>Picked Up</div>
              </div>
              <div className={`track-stage-line ${getDeliveryStage(trackModal.order) >= 4 ? 'completed' : ''}`} />
              <div className='track-stage-item'>
                <div className={`track-stage-dot ${getDeliveryStage(trackModal.order) >= 4 ? 'completed' : ''}`}>
                  {getDeliveryStage(trackModal.order) >= 4 ? '✓' : '4'}
                </div>
                <div className='track-stage-label'>Out for Delivery</div>
              </div>
              <div className={`track-stage-line ${getDeliveryStage(trackModal.order) >= 5 ? 'completed' : ''}`} />
              <div className='track-stage-item'>
                <div className={`track-stage-dot ${getDeliveryStage(trackModal.order) >= 5 ? 'completed' : ''}`}>
                  {getDeliveryStage(trackModal.order) >= 5 ? '✓' : '5'}
                </div>
                <div className='track-stage-label'>Delivered</div>
              </div>
            </div>

            {getDeliveryStage(trackModal.order) >= 3 && trackModal.order?.partner ? (
              <section className='track-modal-section'>
                <h4>Your delivery partner</h4>
                <div className='partner-summary'>
                  {trackModal.order.partner.profileImage ? (
                    <img src={getImageUrl(trackModal.order.partner.profileImage)} alt='Partner' className='partner-avatar-lg' />
                  ) : (
                    <div className='partner-avatar-lg partner-avatar-placeholder'>{String(trackModal.order.partner.name || 'DP').slice(0, 2).toUpperCase()}</div>
                  )}
                  <div className='partner-info'>
                    <p className='partner-name'>{trackModal.order.partner.name || 'Delivery Partner'}</p>
                    <p className='partner-meta'>{trackModal.order.partner.vehicleType ? trackModal.order.partner.vehicleType.charAt(0).toUpperCase() + trackModal.order.partner.vehicleType.slice(1) : 'Vehicle'} • {trackModal.order.partner.vehicleNumber || 'N/A'}</p>
                    <p className='partner-meta partner-rating'>⭐ {trackModal.order.partner.rating || 'N/A'} / 5</p>
                  </div>
                </div>
                <div className='track-detail-row'>
                  <span>📞 Contact</span>
                  <a href={`tel:${trackModal.order.partner.phone}`} className='partner-contact-btn'>{trackModal.order.partner.phone || '-'}</a>
                </div>
              </section>
            ) : null}

            {!trackModal.order?.payment ? (
              <div className='track-detail-box track-pay-box'>
                <p>Pay online now to convert COD into prepaid and speed up delivery</p>
                <button type='button' className='track-modal-pay' onClick={handlePayOnlineNow}>
                  Pay Online Now
                </button>
              </div>
            ) : null}

            <div className='track-modal-actions'>
              <button type='button' className='track-modal-close-secondary' onClick={closeTrackModal}>Close</button>
            </div>
          </div>
        </div>
      ) : null}      {reviewModal.isOpen ? (
        <div className='review-modal-overlay' onClick={closeReviewModal}>
          <div className='review-modal-card' onClick={(e) => e.stopPropagation()}>
            <h3>Rate your order</h3>
            <p>Share feedback for restaurant and food items.</p>

            <div className='review-brand-row'>
              {reviewRestaurantLogo ? (
                <img src={reviewRestaurantLogo} alt='Restaurant' className='review-brand-logo' />
              ) : (
                <img src={assets.parcel_icon} alt='Restaurant' className='review-brand-logo' />
              )}
              <div>
                <strong>{reviewRestaurant?.name || 'Restaurant'}</strong>
                {renderStars(reviewModal.restaurantRating, (score) => setReviewModal((prev) => ({ ...prev, restaurantRating: score })))}
              </div>
            </div>
            <textarea
              placeholder='Restaurant review comment (optional)'
              value={reviewModal.restaurantComment}
              onChange={(e) => setReviewModal((prev) => ({ ...prev, restaurantComment: e.target.value }))}
            />

            <div className='review-food-list'>
              {uniqueFoodItemsFromOrder(reviewModal.order).map((item) => {
                const foodId = String(item?._id || item?.foodId || '').trim();
                return (
                  <div className='review-food-item' key={foodId || item?.name}>
                    <div className='review-food-head'>
                      <img src={getImageUrl(item?.image) || assets.parcel_icon} alt={item?.name || 'Food'} className='review-food-logo' />
                      <strong>{item?.name || 'Food item'}</strong>
                    </div>
                    {renderStars(reviewModal.itemRatings?.[foodId] || 5, (score) => setReviewModal((prev) => ({
                      ...prev,
                      itemRatings: { ...prev.itemRatings, [foodId]: score }
                    })))}
                    <input
                      type='text'
                      placeholder='Food comment (optional)'
                      value={reviewModal.itemComments?.[foodId] || ''}
                      onChange={(e) => setReviewModal((prev) => ({
                        ...prev,
                        itemComments: { ...prev.itemComments, [foodId]: e.target.value }
                      }))}
                    />
                  </div>
                );
              })}
            </div>

            <div className='review-modal-actions'>
              <button type='button' onClick={closeReviewModal}>Cancel</button>
              <button type='button' onClick={submitReview} disabled={reviewModal.submitting}>
                {reviewModal.submitting ? 'Submitting...' : 'Submit Review'}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {complaintModal.isOpen ? (
        <div className='review-modal-overlay' onClick={closeComplaintModal}>
          <div className='review-modal-card' onClick={(e) => e.stopPropagation()}>
            <h3>Issue / Complaint</h3>
            <p>Refund issues go to admin. Other issues go to restaurant.</p>

            <label>Complaint category</label>
            <select
              value={complaintModal.category}
              onChange={(e) => setComplaintModal((prev) => ({ ...prev, category: e.target.value }))}
            >
              {COMPLAINT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>

            <textarea
              placeholder='Describe your issue'
              value={complaintModal.message}
              onChange={(e) => setComplaintModal((prev) => ({ ...prev, message: e.target.value }))}
            />

            {complaintModal.category === 'ISSUE_REFUND' ? (
              <div>
                <label>Upload food item image</label>
                <input
                  type='file'
                  accept='image/*'
                  onChange={(e) => setComplaintModal((prev) => ({ ...prev, imageFile: e.target.files?.[0] || null }))}
                />
              </div>
            ) : null}

            <div className='review-modal-actions'>
              <button type='button' onClick={closeComplaintModal}>Cancel</button>
              <button type='button' onClick={submitComplaint} disabled={complaintModal.submitting}>
                {complaintModal.submitting ? 'Submitting...' : 'Submit Complaint'}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}

export default MyOrders
