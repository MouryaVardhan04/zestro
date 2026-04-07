import React, { useContext, useEffect, useMemo, useState } from 'react'
import './Cart.css'
import { Link } from 'react-router-dom'
import { StoreContext } from '../../Context/StoreContext'
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const ORDER_NOTE_KEY = 'client_order_note_v1';

const Cart = () => {
  const {
    cartItems,
    food_list,
    addToCart,
    removeFromCart,
    getTotalCartAmount,
    url,
    token,
    currency,
    deliveryCharge
  } = useContext(StoreContext);
  const navigate = useNavigate();
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromoCode, setAppliedPromoCode] = useState('');
  const [promoMessage, setPromoMessage] = useState('');
  const [availableCoupons, setAvailableCoupons] = useState([]);
  const [loadingCoupons, setLoadingCoupons] = useState(false);
  const [orderNote, setOrderNote] = useState('');

  const cartRows = useMemo(
    () => food_list.filter((item) => Number(cartItems?.[item._id] || 0) > 0),
    [food_list, cartItems]
  );

  const menuRoute = useMemo(() => {
    const firstRestaurantId = String(cartRows?.[0]?.restaurantId || '').trim();
    return firstRestaurantId ? `/restaurant/${firstRestaurantId}` : '/';
  }, [cartRows]);

  const subtotal = getTotalCartAmount();
  const deliveryFee = subtotal === 0 ? 0 : deliveryCharge;

  const cartRestaurantIds = useMemo(
    () => Array.from(new Set(cartRows.map((item) => String(item.restaurantId || '')).filter(Boolean))),
    [cartRows]
  );

  useEffect(() => {
    try {
      const saved = localStorage.getItem(ORDER_NOTE_KEY);
      if (saved) setOrderNote(saved);
    } catch {
      setOrderNote('');
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(ORDER_NOTE_KEY, orderNote);
    } catch {
      // ignore localStorage write errors
    }
  }, [orderNote]);

  useEffect(() => {
    const fetchAvailableCoupons = async () => {
      try {
        setLoadingCoupons(true);
        const requestConfig = token ? { headers: { token } } : undefined;
        const response = await axios.get(url + '/api/restaurant/public/offers', requestConfig);
        if (response?.data?.success && Array.isArray(response?.data?.data)) {
          setAvailableCoupons(response.data.data);
          return;
        }
        setAvailableCoupons([]);
      } catch (error) {
        console.error('Coupon fetch failed:', error?.message);
        setAvailableCoupons([]);
      } finally {
        setLoadingCoupons(false);
      }
    };

    fetchAvailableCoupons();
  }, [url, token]);

  const selectedCoupon = useMemo(
    () => availableCoupons.find((coupon) => String(coupon.code || '').toUpperCase() === appliedPromoCode) || null,
    [availableCoupons, appliedPromoCode]
  );

  const getCouponIneligibilityReason = (coupon) => {
    if (!coupon) return 'Invalid coupon.';

    if (coupon?.status?.isActive === false) {
      return 'Coupon is currently inactive.';
    }

    const now = new Date();
    const start = coupon?.validity?.startDate ? new Date(coupon.validity.startDate) : null;
    const end = coupon?.validity?.endDate ? new Date(coupon.validity.endDate) : null;
    if (start && start > now) return 'Coupon is not started yet.';
    if (end && end < now) return 'Coupon has expired.';

    const dayMap = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
    const today = dayMap[now.getDay()];
    const validDays = Array.isArray(coupon?.validity?.validDays) ? coupon.validity.validDays : [];
    if (validDays.length && !validDays.includes(today)) {
      return `Valid only on: ${validDays.join(', ')}`;
    }

    const totalLimit = Number(coupon?.usage?.totalLimit || 0);
    const usedCount = Number(coupon?.usage?.usedCount || 0);
    if (totalLimit > 0 && usedCount >= totalLimit) {
      return 'Coupon usage limit reached.';
    }

    const userRemaining = Number(coupon?.usage?.userRemaining);
    if (Number.isFinite(userRemaining) && userRemaining <= 0) {
      return 'You reached your usage limit for this coupon.';
    }

    const minOrder = Number(coupon?.conditions?.minOrderValue || 0);
    if (subtotal < minOrder) {
      return `Minimum order ${currency}${minOrder} required.`;
    }

    const applicableRestaurants = Array.isArray(coupon?.conditions?.applicableRestaurants)
      ? coupon.conditions.applicableRestaurants.map((id) => String(id))
      : [];

    if (applicableRestaurants.length > 0) {
      if (!cartRestaurantIds.length) return 'Coupon not applicable for current cart.';
      const hasMatch = cartRestaurantIds.some((id) => applicableRestaurants.includes(id));
      if (!hasMatch) return 'Coupon not applicable for selected restaurant.';
    }

    return '';
  };

  const isCouponEligible = (coupon) => {
    return !getCouponIneligibilityReason(coupon);
  };

  const getFoodRating = (item) => {
    const raw = Number(item?.rating || 0);
    if (raw > 0) return Number(raw).toFixed(1);
    const seed = String(item?._id || '').split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
    return (4 + (seed % 9) / 10).toFixed(1);
  };

  const getCouponBenefitText = (coupon) => {
    const discountType = String(coupon?.discount?.type || '').toUpperCase();
    const value = Number(coupon?.discount?.value || 0);
    const maxDiscount = Number(coupon?.discount?.maxDiscount || 0);

    if (discountType === 'FLAT') return `Flat ${currency}${Math.round(value)} off`;
    if (discountType === 'PERCENTAGE') {
      const fixedPercent = 50;
      if (maxDiscount > 0) return `${fixedPercent}% off up to ${currency}${Math.round(maxDiscount)}`;
      return `${fixedPercent}% off`;
    }
    if (discountType === 'FREE_DELIVERY') return 'Free delivery';
    return coupon?.title || 'Offer';
  };

  const discountAmount = useMemo(() => {
    if (!selectedCoupon || !isCouponEligible(selectedCoupon)) return 0;

    const discountType = String(selectedCoupon?.discount?.type || '').toUpperCase();
    const value = Number(selectedCoupon?.discount?.value || 0);
    const maxDiscount = Number(selectedCoupon?.discount?.maxDiscount || 0);

    if (discountType === 'FLAT') {
      return Math.min(Math.round(value), subtotal + deliveryFee);
    }

    if (discountType === 'PERCENTAGE') {
      const fixedPercent = 50;
      const raw = (subtotal * fixedPercent) / 100;
      const capped = maxDiscount > 0 ? Math.min(raw, maxDiscount) : raw;
      return Math.min(Math.round(capped), subtotal + deliveryFee);
    }

    if (discountType === 'FREE_DELIVERY') {
      return deliveryFee;
    }

    return 0;
  }, [selectedCoupon, subtotal, deliveryFee]);

  const grandTotal = Math.max(0, subtotal + deliveryFee - discountAmount);

  const applyPromoCode = (code) => {
    const normalized = String(code || '').trim().toUpperCase();
    if (!normalized) {
      setPromoMessage('Enter a promo code.');
      setAppliedPromoCode('');
      return;
    }

    const promo = availableCoupons.find((item) => String(item?.code || '').toUpperCase() === normalized);
    if (!promo) {
      setPromoMessage('Invalid promo code. Please choose from available coupons.');
      setAppliedPromoCode('');
      return;
    }

    if (!isCouponEligible(promo)) {
      setPromoMessage(getCouponIneligibilityReason(promo) || 'Coupon not applicable for this order.');
      setAppliedPromoCode('');
      return;
    }

    setAppliedPromoCode(normalized);
    setPromoMessage(`${promo.title || normalized} applied successfully.`);
  };

  const applyPromo = () => {
    const code = promoInput.trim().toUpperCase();
    if (!code) {
      setPromoMessage('Enter a promo code.');
      setAppliedPromoCode('');
      return;
    }
    applyPromoCode(code);
  };

  const clearPromo = () => {
    setAppliedPromoCode('');
    setPromoInput('');
    setPromoMessage('Promo removed.');
  };

  const handleProceedCheckout = () => {
    navigate('/order', {
      state: {
        appliedCouponCode: selectedCoupon?.code || '',
        appliedCouponTitle: selectedCoupon?.title || '',
        discountAmount,
        finalAmount: grandTotal,
        orderNote: String(orderNote || '').trim()
      }
    });
  };

  return (
    <div className='cart'>
      <div className='cart-header'>
        <h1>Your Cart</h1>
        <p>{cartRows.length} item{cartRows.length === 1 ? '' : 's'} in your bag</p>
        <button type='button' className='cart-menu-option-btn' onClick={() => navigate(menuRoute)}>
          ☰ Menu
        </button>
      </div>

      <div className='cart-layout'>
        <div className="cart-items">
          {cartRows.length ? cartRows.map((item) => (
            <div key={item._id} className='cart-item-card'>
              <img src={url + "/images/" + item.image} alt={item.name} className='cart-item-image' />
              <div className='cart-item-content'>
                <h3>{item.name}</h3>
                <p className='cart-item-desc'>{item.description}</p>
                <p className='cart-item-rating'>⭐ {getFoodRating(item)} rating</p>
                <p className='cart-item-price'>{currency}{item.price}</p>
              </div>

              <div className='cart-item-actions'>
                <div className='cart-qty-stepper'>
                  <button type='button' onClick={() => removeFromCart(item._id)}>-</button>
                  <span>{cartItems[item._id]}</span>
                  <button type='button' onClick={() => addToCart(item._id)}>+</button>
                </div>
                <p className='cart-line-total'>{currency}{item.price * cartItems[item._id]}</p>
                <button type='button' className='cart-remove-btn' onClick={() => removeFromCart(item._id)}>Remove</button>
              </div>
            </div>
          )) : (
            <div className='cart-empty-state'>
              <h3>Your cart is empty</h3>
              <p>Add delicious dishes to continue.</p>
              <button type='button' onClick={() => navigate('/')}>Browse Restaurants</button>
            </div>
          )}
        </div>

        <aside className='cart-summary'>
          <div className="cart-total">
            <h2>Order Summary</h2>
            {selectedCoupon ? (
              <div className='summary-coupon-top'>
                <p>Coupon Applied</p>
                <b>{selectedCoupon.code} • {selectedCoupon.title}</b>
              </div>
            ) : null}
            <div className="cart-total-details"><p>Subtotal</p><p>{currency}{subtotal}</p></div>
            <div className="cart-total-details"><p>Delivery Fee</p><p>{currency}{deliveryFee}</p></div>
            <div className="cart-total-details discount-row">
              <p>Discount {appliedPromoCode ? `(${appliedPromoCode})` : ''}</p>
              <p>-{currency}{discountAmount}</p>
            </div>
            <div className="cart-total-details payable-row">
              <p>Amount after coupon</p>
              <p>{currency}{grandTotal}</p>
            </div>
            <hr />
            <div className="cart-total-details total-row"><b>Total</b><b>{currency}{grandTotal}</b></div>

            <div className='order-note-box'>
              <label htmlFor='order-note'>Order instructions</label>
              <textarea
                id='order-note'
                placeholder='Any text for specification (e.g. less spicy, no onions, call on arrival)'
                value={orderNote}
                onChange={(e) => setOrderNote(e.target.value)}
              />
            </div>

            <button
              type='button'
              className='checkout-btn'
              onClick={handleProceedCheckout}
              disabled={subtotal === 0}
            >
              PROCEED TO CHECKOUT
            </button>
          </div>

          <div className="cart-promocode">
            <h3>Discount Coupon</h3>
            <p>Use available coupons and get instant savings.</p>

            <div className='available-coupons'>
              {loadingCoupons ? (
                <p className='promo-message'>Loading coupons...</p>
              ) : availableCoupons.length ? availableCoupons.map((coupon) => {
                const isEligible = isCouponEligible(coupon);
                const code = String(coupon.code || '').toUpperCase();
                const isApplied = appliedPromoCode === code;
                return (
                  <div key={`${coupon._id || code}`} className={`available-coupon-card ${isApplied ? 'active' : ''}`}>
                    <div>
                      <p className='coupon-code'>{code}</p>
                      <p className='coupon-label'>{coupon.title || getCouponBenefitText(coupon)}</p>
                      <small>{getCouponBenefitText(coupon)} • Min order: {currency}{Number(coupon?.conditions?.minOrderValue || 0)}</small>
                      <small>
                        Available: {coupon?.usage?.currentAvailable === null ? 'Unlimited' : Number(coupon?.usage?.currentAvailable || 0)}
                        {' • '}
                        Your limit left: {coupon?.usage?.userRemaining === null ? 'Unlimited' : Number(coupon?.usage?.userRemaining || 0)}
                      </small>
                      {!isEligible ? <small className='coupon-ineligible-text'>{getCouponIneligibilityReason(coupon)}</small> : null}
                    </div>
                    <button
                      type='button'
                      disabled={!isEligible}
                      onClick={() => {
                        setPromoInput(code);
                        applyPromoCode(code);
                      }}
                    >
                      {isApplied ? 'Applied' : 'Apply'}
                    </button>
                  </div>
                );
              }) : <p className='promo-message'>No coupons available now.</p>}
            </div>

            <div className='cart-promocode-input'>
              <input
                type="text"
                placeholder='Enter promo code'
                value={promoInput}
                onChange={(e) => setPromoInput(e.target.value)}
              />
              <button type='button' onClick={applyPromo}>Apply</button>
            </div>
            {appliedPromoCode ? (
              <button type='button' className='promo-clear-btn' onClick={clearPromo}>Remove Coupon</button>
            ) : null}
            {promoMessage ? <p className='promo-message'>{promoMessage}</p> : null}
          </div>
        </aside>
      </div>

      <button
        type='button'
        className='floating-add-icon-btn'
        onClick={() => navigate(menuRoute)}
        title='Add more items'
        aria-label='Add more items'
      >
        <span className='floating-add-icon-symbol'>＋</span>
      </button>
      <Link to='/myorders' className='floating-track-fab-cart' title='Track orders' aria-label='Track orders'>
        <span className='floating-track-icon-cart'>
          <svg viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'>
            <path d='M9 11l3 3L22 4'></path>
            <path d='M21 12a9 9 0 11-18 0 9 9 0 0118 0z'></path>
          </svg>
        </span>
      </Link>
    </div>
  )
}

export default Cart
