import React, { useContext, useState } from 'react'
import './LoginPopup.css'
import { assets } from '../../assets/assets'
import { StoreContext } from '../../Context/StoreContext'
import axios from 'axios'
import { toast } from 'react-toastify'

const LoginPopup = ({ setShowLogin }) => {

    const { setToken, url,loadCartData, hydrateLocationsFromAddresses } = useContext(StoreContext)
    const [currState, setCurrState] = useState("Sign Up");
    const [signupStep, setSignupStep] = useState(1);

    const [data, setData] = useState({
        fullName: "",
        email: "",
        phone: "",
        password: ""
    })

    const [addressData, setAddressData] = useState({
        addressType: "Home",
        houseNo: "",
        street: "",
        landmark: "",
        city: "",
        state: "",
        country: "India",
        pincode: ""
    })

    const onChangeHandler = (event) => {
        const name = event.target.name
        const value = event.target.value
        setData(data => ({ ...data, [name]: value }))
    }

    const onAddressChangeHandler = (event) => {
        const name = event.target.name
        const value = event.target.value
        setAddressData(prev => ({ ...prev, [name]: value }))
    }

    const onLogin = async (e) => {
        e.preventDefault()

        if (currState === "Sign Up" && signupStep === 1) {
            setSignupStep(2);
            return;
        }

        let new_url = url;
        let payload = {};
        if (currState === "Login") {
            new_url += "/api/user/login";
            payload = { identifier: data.email, password: data.password };
        }
        else {
            new_url += "/api/user/register"
            payload = {
                fullName: data.fullName,
                email: data.email,
                phone: data.phone,
                password: data.password,
                profileImage: "",
                addresses: [{
                    addressId: `addr-${Date.now()}`,
                    fullName: data.fullName,
                    phone: data.phone,
                    houseNo: addressData.houseNo,
                    street: addressData.street,
                    fullAddress: [addressData.houseNo, addressData.street].filter(Boolean).join(', '),
                    landmark: addressData.landmark,
                    city: addressData.city,
                    state: addressData.state,
                    country: addressData.country || 'India',
                    pincode: addressData.pincode,
                    addressType: addressData.addressType,
                    type: addressData.addressType,
                    isDefault: true
                }]
            };
        }
        const response = await axios.post(new_url, payload);
        if (response.data.success) {
            setToken(response.data.token)
            localStorage.setItem("token", response.data.token)
            hydrateLocationsFromAddresses(response?.data?.user?.addresses || [])
            loadCartData({token:response.data.token})
            setShowLogin(false)
            setSignupStep(1)
        }
        else {
            toast.error(response.data.message)
        }
    }

    return (
        <div className='login-popup'>
            <form onSubmit={onLogin} className="login-popup-container">
                <div className="login-popup-title">
                    <h2>{currState === "Sign Up" && signupStep === 2 ? "Add Address" : currState}</h2> <img onClick={() => setShowLogin(false)} src={assets.cross_icon} alt="" />
                </div>
                <div className="login-popup-inputs">
                                        {currState === "Sign Up" && signupStep === 1 ? (
                                            <>
                                                <label>Full name</label>
                                                <input name='fullName' onChange={onChangeHandler} value={data.fullName} type="text" required />
                                                <label>Phone</label>
                                                <input name='phone' onChange={onChangeHandler} value={data.phone} type="tel" required />
                                            </>
                                        ) : <></>}
                                        {currState === "Login" || (currState === "Sign Up" && signupStep === 1) ? (
                                            <>
                                                <label>{currState === "Login" ? "Email or phone" : "Email"}</label>
                                                <input name='email' onChange={onChangeHandler} value={data.email} type={currState === "Login" ? "text" : "email"} required />
                                                <label>Password</label>
                                                <input name='password' onChange={onChangeHandler} value={data.password} type="password" required />
                                            </>
                                        ) : <></>}

                                        {currState === "Sign Up" && signupStep === 2 ? (
                                            <>
                                                <label>Address type</label>
                                                <div className='login-popup-type-row'>
                                                    {['Home', 'Work', 'Other'].map((type) => (
                                                        <button
                                                            key={type}
                                                            type='button'
                                                            className={`login-popup-type-pill ${addressData.addressType === type ? 'active' : ''}`}
                                                            onClick={() => setAddressData((prev) => ({ ...prev, addressType: type }))}
                                                        >
                                                            {type}
                                                        </button>
                                                    ))}
                                                </div>
                                                <div className='login-popup-multi-field'>
                                                    <div>
                                                        <label>House No</label>
                                                        <input name='houseNo' onChange={onAddressChangeHandler} value={addressData.houseNo} type="text" required />
                                                    </div>
                                                    <div>
                                                        <label>Street</label>
                                                        <input name='street' onChange={onAddressChangeHandler} value={addressData.street} type="text" required />
                                                    </div>
                                                </div>
                                                <label>Landmark</label>
                                                <input name='landmark' onChange={onAddressChangeHandler} value={addressData.landmark} type="text" />
                                                <div className='login-popup-multi-field'>
                                                    <div>
                                                        <label>City</label>
                                                        <input name='city' onChange={onAddressChangeHandler} value={addressData.city} type="text" required />
                                                    </div>
                                                    <div>
                                                        <label>State</label>
                                                        <input name='state' onChange={onAddressChangeHandler} value={addressData.state} type="text" required />
                                                    </div>
                                                </div>
                                                <label>Country</label>
                                                <input name='country' onChange={onAddressChangeHandler} value={addressData.country} type="text" />
                                                <label>Pincode</label>
                                                <input name='pincode' onChange={onAddressChangeHandler} value={addressData.pincode} type="text" required />
                                            </>
                                        ) : <></>}
                </div>
                <button>{currState === "Login" ? "Login" : signupStep === 1 ? "Continue" : "Create account"}</button>
                {currState === "Sign Up" && signupStep === 2 ? <button type='button' className='secondary-btn' onClick={() => setSignupStep(1)}>Back</button> : <></>}
                <div className="login-popup-condition">
                    <input type="checkbox" name="" id="" required/>
                    <p>By continuing, i agree to the terms of use & privacy policy.</p>
                </div>
                {currState === "Login"
                    ? <p>Create a new account? <span onClick={() => { setCurrState('Sign Up'); setSignupStep(1); }}>Click here</span></p>
                    : <p>Already have an account? <span onClick={() => { setCurrState('Login'); setSignupStep(1); }}>Login here</span></p>
                }
            </form>
        </div>
    )
}

export default LoginPopup
