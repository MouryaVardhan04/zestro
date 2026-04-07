import React, { useContext, useEffect, useState } from 'react'
import './PlaceOrder.css'
import { StoreContext } from '../../Context/StoreContext'
import { assets } from '../../assets/assets';
import { useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import axios from 'axios';

const ORDER_NOTE_KEY = 'client_order_note_v1';

const PlaceOrder = () => {

    const [payment, setPayment] = useState("cod")
    const [showAddressOptions, setShowAddressOptions] = useState(false)
    const [orderNote, setOrderNote] = useState('')
    const [data, setData] = useState({
        addressType: "Home",
        fullName: "",
        phone: "",
        houseNo: "",
        street: "",
        fullAddress: "",
        landmark: "",
        city: "",
        district: "",
        state: "",
        pincode: "",
        country: "",
        type: "Home"
    })

    const {
        getTotalCartAmount,
        token,
        food_list,
        cartItems,
        url,
        setCartItems,
        currency,
        deliveryCharge,
        allSavedLocations,
        selectedLocationKey,
        selectLocationByKey,
        currentLocation
    } = useContext(StoreContext);

    const navigate = useNavigate();
    const location = useLocation();

    const discountAmount = Number(location.state?.discountAmount || 0);
    const appliedCouponCode = String(location.state?.appliedCouponCode || '');
    const appliedCouponTitle = String(location.state?.appliedCouponTitle || '');
    const finalAmountFromCart = Number(location.state?.finalAmount || 0);

    const baseTotal = getTotalCartAmount() + (getTotalCartAmount() === 0 ? 0 : deliveryCharge);
    const payableAmount = Math.max(0, finalAmountFromCart || (baseTotal - discountAmount));

    const formatAddressDetails = (item) => {
        if (!item) return '';
        const lineOne = String(item.fullAddress || [item.houseNo, item.street].filter(Boolean).join(', ') || '').trim();
        return [
            lineOne,
            item.landmark,
            item.city || item.district,
            item.state,
            item.country,
            item.pincode
        ].filter(Boolean).join(', ');
    }

    const selectedAddress = allSavedLocations.find((item) => item.key === selectedLocationKey);
    const selectedAddressLine = formatAddressDetails(selectedAddress);
    const selectedAddressName = String(selectedAddress?.fullName || data.fullName || '').trim();
    const selectedAddressPhone = String(selectedAddress?.phone || data.phone || '').trim();

    useEffect(() => {
        const initialNote = String(location.state?.orderNote || '').trim();
        if (initialNote) {
            setOrderNote(initialNote);
            return;
        }
        try {
            const cached = localStorage.getItem(ORDER_NOTE_KEY);
            if (cached) setOrderNote(cached);
        } catch {
            setOrderNote('');
        }
    }, [location.state]);

    useEffect(() => {
        try {
            localStorage.setItem(ORDER_NOTE_KEY, orderNote);
        } catch {
            // ignore localStorage issues
        }
    }, [orderNote]);

    useEffect(() => {
        const selectedAddress = allSavedLocations.find((item) => item.key === selectedLocationKey);
        if (!selectedAddress) return;

        const resolvedType = selectedAddress.type || selectedAddress.addressType || 'Home';
        const resolvedFullAddress = String(selectedAddress.fullAddress || [selectedAddress.houseNo, selectedAddress.street].filter(Boolean).join(', ') || '').trim();
        setData((prev) => ({
            ...prev,
            addressType: resolvedType,
            type: resolvedType,
            fullName: selectedAddress.fullName || prev.fullName,
            phone: selectedAddress.phone || prev.phone,
            houseNo: selectedAddress.houseNo || prev.houseNo,
            street: selectedAddress.street || prev.street,
            fullAddress: resolvedFullAddress || prev.fullAddress,
            landmark: selectedAddress.landmark || prev.landmark,
            city: selectedAddress.city || prev.city,
            district: selectedAddress.district || prev.district,
            state: selectedAddress.state || prev.state,
            pincode: selectedAddress.pincode || prev.pincode,
            country: selectedAddress.country || prev.country
        }));
    }, [allSavedLocations, selectedLocationKey]);

    const onChangeHandler = (event) => {
        const name = event.target.name
        const value = event.target.value
        setData(data => ({ ...data, [name]: value }))
    }

    const placeOrder = async (e) => {
        e.preventDefault()
        let orderItems = [];
        food_list.map(((item) => {
            if (cartItems[item._id] > 0) {
                let itemInfo = item;
                itemInfo["quantity"] = cartItems[item._id];
                orderItems.push(itemInfo)
            }
        }))
        const resolvedFullAddress = String(data.fullAddress || [data.houseNo, data.street].filter(Boolean).join(', ') || '').trim();
        let orderData = {
            address: {
                ...data,
                type: data.addressType || data.type || 'Home',
                addressType: data.addressType || data.type || 'Home',
                fullAddress: resolvedFullAddress
            },
            items: orderItems,
            amount: payableAmount,
            discountAmount,
            appliedCouponCode,
            specialInstructions: String(orderNote || '').trim()
        }
        if (payment === "stripe") {
            let response = await axios.post(url + "/api/order/place", orderData, { headers: { token } });
            if (response.data.success) {
                const { session_url } = response.data;
                window.location.replace(session_url);
            }
            else {
                toast.error("Something Went Wrong")
            }
        }
        else{
            let response = await axios.post(url + "/api/order/placecod", orderData, { headers: { token } });
            if (response.data.success) {
                navigate("/myorders")
                toast.success(response.data.message)
                setCartItems({});
                try {
                    localStorage.removeItem(ORDER_NOTE_KEY);
                } catch {
                    // ignore localStorage errors
                }
            }
            else {
                toast.error("Something Went Wrong")
            }
        }

    }

    useEffect(() => {
        if (!token) {
            toast.error("to place an order sign in first")
            navigate('/cart')
        }
        else if (getTotalCartAmount() === 0) {
            navigate('/cart')
        }
    }, [token])

    return (
        <form onSubmit={placeOrder} className='place-order'>
            <div className="place-order-left">
                <div className='delivery-address-card'>
                    <p className='address-title'>Current Delivery Address</p>
                    <p className='address-value'>{selectedAddressLine || currentLocation || 'Select location'}</p>
                    {(selectedAddressName || selectedAddressPhone) ? (
                        <p className='address-contact'>
                            {selectedAddressName ? `${selectedAddressName}` : ''}
                            {selectedAddressName && selectedAddressPhone ? ' • ' : ''}
                            {selectedAddressPhone ? `${selectedAddressPhone}` : ''}
                        </p>
                    ) : null}
                    <button type='button' className='change-address-btn' onClick={() => setShowAddressOptions((prev) => !prev)}>
                        {showAddressOptions ? 'Hide Addresses' : 'Change Address'}
                    </button>
                    {showAddressOptions ? (
                        <div className='saved-address-list'>
                            {allSavedLocations.length ? allSavedLocations.map((address) => (
                                <button
                                    key={address.key}
                                    type='button'
                                    className={`saved-address-item ${selectedLocationKey === address.key ? 'active' : ''}`}
                                    onClick={() => {
                                        selectLocationByKey(address.key);
                                        setShowAddressOptions(false);
                                    }}
                                >
                                    <strong>{address.type}</strong>
                                    <span>{formatAddressDetails(address)}</span>
                                    {(address?.fullName || address?.phone) ? (
                                        <small className='saved-address-meta'>
                                            {address?.fullName ? `${address.fullName}` : ''}
                                            {address?.fullName && address?.phone ? ' • ' : ''}
                                            {address?.phone ? `${address.phone}` : ''}
                                        </small>
                                    ) : null}
                                </button>
                            )) : <p className='no-address-text'>No saved addresses found.</p>}
                        </div>
                    ) : null}
                </div>

                <p className='title'>Delivery Information</p>
                <div className='multi-field'>
                    {['Home', 'Work', 'Other'].map((type) => (
                        <button
                            key={type}
                            type='button'
                            className={`type-pill ${data.addressType === type ? 'active' : ''}`}
                            onClick={() => setData((prev) => ({ ...prev, addressType: type, type }))}
                        >
                            {type}
                        </button>
                    ))}
                </div>
                <input type="text" name='fullName' onChange={onChangeHandler} value={data.fullName} placeholder='Full name' required />
                <input type="text" name='phone' onChange={onChangeHandler} value={data.phone} placeholder='Phone' required />
                <div className="multi-field">
                    <input type="text" name='houseNo' onChange={onChangeHandler} value={data.houseNo} placeholder='House / Flat No' required />
                    <input type="text" name='street' onChange={onChangeHandler} value={data.street} placeholder='Street / Area' required />
                </div>
                <input type="text" name='fullAddress' onChange={onChangeHandler} value={data.fullAddress} placeholder='Full address (optional)' />
                <input type="text" name='landmark' onChange={onChangeHandler} value={data.landmark} placeholder='Landmark' />
                <div className="multi-field">
                    <input type="text" name='city' onChange={onChangeHandler} value={data.city} placeholder='City' required />
                    <input type="text" name='district' onChange={onChangeHandler} value={data.district} placeholder='District' />
                </div>
                <div className="multi-field">
                    <input type="text" name='state' onChange={onChangeHandler} value={data.state} placeholder='State' required />
                    <input type="text" name='pincode' onChange={onChangeHandler} value={data.pincode} placeholder='Pincode' required />
                </div>
                <input type="text" name='country' onChange={onChangeHandler} value={data.country} placeholder='Country' required />
            </div>
            <div className="place-order-right">
                <div className="cart-total">
                    <h2>Cart Totals</h2>
                    <div>
                        <div className="cart-total-details"><p>Subtotal</p><p>{currency}{getTotalCartAmount()}</p></div>
                        <hr />
                        <div className="cart-total-details"><p>Delivery Fee</p><p>{currency}{getTotalCartAmount() === 0 ? 0 : deliveryCharge}</p></div>
                        <hr />
                        <div className="cart-total-details"><p>Discount {appliedCouponCode ? `(${appliedCouponCode})` : ''}</p><p>-{currency}{discountAmount}</p></div>
                        {appliedCouponCode ? <p className='applied-coupon-text'>Applied: {appliedCouponCode} {appliedCouponTitle ? `• ${appliedCouponTitle}` : ''}</p> : null}
                        <hr />
                        <div className="cart-total-details"><b>Total</b><b>{currency}{payableAmount}</b></div>
                    </div>
                </div>
                <div className='order-note-summary'>
                    <h3>Order Specification</h3>
                    <textarea
                        placeholder='Any text for order specification'
                        value={orderNote}
                        onChange={(e) => setOrderNote(e.target.value)}
                    />
                </div>
                <div className="payment">
                    <h2>Payment Method</h2>
                    <div onClick={() => setPayment("cod")} className="payment-option">
                        <img src={payment === "cod" ? assets.checked : assets.un_checked} alt="" />
                        <p>COD ( Cash on delivery )</p>
                    </div>
                    <div onClick={() => setPayment("stripe")} className="payment-option">
                        <img src={payment === "stripe" ? assets.checked : assets.un_checked} alt="" />
                        <p>Stripe ( Credit / Debit )</p>
                    </div>
                </div>
                <button className='place-order-submit' type='submit'>{payment==="cod"?"Place Order":"Proceed To Payment"}</button>
            </div>
        </form>
    )
}

export default PlaceOrder
