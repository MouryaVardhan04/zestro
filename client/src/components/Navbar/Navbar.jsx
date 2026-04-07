import React, { useContext, useEffect, useRef, useState, useMemo } from 'react'
import './Navbar.css'
import { assets } from '../../assets/assets'
import { Link, useNavigate } from 'react-router-dom'
import { StoreContext } from '../../Context/StoreContext'
import axios from 'axios'
import { FiSearch, FiShoppingCart, FiPackage, FiBell, FiMapPin, FiHelpCircle, FiUser } from 'react-icons/fi'

const Navbar = ({ setShowLogin }) => {

  const [showLocationBox, setShowLocationBox] = useState(false);
  const [showAddressPopup, setShowAddressPopup] = useState(false);
  const [showNotificationBox, setShowNotificationBox] = useState(false);
  const [showSearchBar, setShowSearchBar] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [addressMode, setAddressMode] = useState("add");
  const [addressForm, setAddressForm] = useState({
    type: "Home",
    addressType: "Home",
    fullAddress: "",
    houseNo: "",
    street: "",
    landmark: "",
    city: "",
    state: "",
    country: "India",
    pincode: ""
  });
  const {
    token,
    setToken,
    locations,
    selectedLocationType,
    setSelectedLocationType,
    saveLocation,
    addExtraLocation,
    updateExtraLocation,
    allSavedLocations,
    selectedLocationKey,
    selectLocationByKey,
    currentLocation,
    selectedLocationCity,
    selectedExtraId,
    deleteLocationByKey,
    loadUserProfile,
    food_list,
    searchQuery,
    setSearchQuery,
    searchResults,
    setSearchResults,
    cartItems,
    addToCart,
    removeFromCart
  } = useContext(StoreContext);
  const cartItemCount = useMemo(
    () => Object.values(cartItems || {}).reduce((sum, qty) => sum + Math.max(0, Number(qty || 0)), 0),
    [cartItems]
  )
  const navigate = useNavigate();
  const locationBoxRef = useRef(null);
  const popupRef = useRef(null);
  const notificationBoxRef = useRef(null);
  const searchBoxRef = useRef(null);
  const url = import.meta.env.VITE_API_GATEWAY_URL || 'http://localhost:4005';

  const formatAddressDetails = (item) => {
    if (!item) return "Select location";
    const lineOne = String(item.fullAddress || [item.houseNo, item.street].filter(Boolean).join(", ") || "").trim();
    return [
      lineOne,
      item.landmark,
      item.city || item.district,
      item.state,
      item.country,
      item.pincode
    ].filter(Boolean).join(", ");
  }

  const toAddressForm = (item, fallbackType = "Home") => {
    const type = item?.type || item?.addressType || fallbackType;
    const fullAddress = String(item?.fullAddress || [item?.houseNo, item?.street].filter(Boolean).join(", ") || "").trim();
    const [firstPart = "", ...restParts] = fullAddress.split(",").map((part) => part.trim());
    return {
      type,
      addressType: type,
      fullAddress,
      houseNo: String(item?.houseNo || firstPart || ""),
      street: String(item?.street || restParts.join(", ") || ""),
      landmark: String(item?.landmark || ""),
      city: String(item?.city || ""),
      state: String(item?.state || ""),
      country: String(item?.country || "India"),
      pincode: String(item?.pincode || "")
    };
  }

  const composeFullAddress = (form) => {
    const line = [String(form?.houseNo || "").trim(), String(form?.street || "").trim()].filter(Boolean).join(", ");
    return String(form?.fullAddress || line || "").trim();
  }

  const selectedLocationDetails = formatAddressDetails(
    allSavedLocations.find((item) => item.key === selectedLocationKey)
  );

  useEffect(() => {
    const selected = allSavedLocations.find((item) => item.key === selectedLocationKey);
    if (selected) {
      setAddressForm(toAddressForm(selected, selectedLocationType));
      return;
    }
    setAddressForm((prev) => ({ ...prev, type: selectedLocationType }));
  }, [selectedLocationType, allSavedLocations, selectedLocationKey]);

  const openAddPopup = () => {
    setAddressMode("add");
    setAddressForm({ type: selectedLocationType, addressType: selectedLocationType, fullAddress: "", houseNo: "", street: "", landmark: "", city: "", state: "", country: "India", pincode: "" });
    setShowAddressPopup(true);
  }

  const openEditPopup = () => {
    const selected = allSavedLocations.find((item) => item.key === selectedLocationKey);
    setAddressMode("edit");
    setAddressForm(toAddressForm(selected, selectedLocationType));
    setShowAddressPopup(true);
  }

  const onAddressFieldChange = (e) => {
    const { name, value } = e.target;
    if (name === "addressType") {
      setAddressForm((prev) => ({ ...prev, addressType: value, type: value }));
      return;
    }
    setAddressForm((prev) => ({ ...prev, [name]: value }));
  }

  const onSavePopupAddress = () => {
    const payload = {
      ...addressForm,
      type: addressForm.addressType || addressForm.type || "Home",
      addressType: addressForm.addressType || addressForm.type || "Home",
      fullAddress: composeFullAddress(addressForm)
    };

    if (!payload.fullAddress.trim()) return;

    if (addressMode === "edit" && selectedExtraId) {
      updateExtraLocation(selectedExtraId, payload);
    } else if (addressMode === "edit") {
      saveLocation(payload.type, payload);
    } else {
      addExtraLocation(payload.type, payload);
    }
    setShowAddressPopup(false);
  }

  const onDeleteSelectedAddress = () => {
    deleteLocationByKey(selectedLocationKey);
  }

  const onEditAddressFromRow = (key) => {
    selectLocationByKey(key);
    setTimeout(() => openEditPopup(), 0);
  }

  const onDeleteAddressFromRow = (key) => {
    deleteLocationByKey(key);
  }

  const loadNotifications = async () => {
    if (!token) return;
    try {
      const response = await axios.get(`${url}/api/user/notifications`, { headers: { token } });
      if (response?.data?.success) {
        setNotifications(Array.isArray(response.data.data) ? response.data.data : []);
        setUnreadCount(Number(response.data.unreadCount || 0));
      }
    } catch {
      setNotifications([]);
      setUnreadCount(0);
    }
  }

  const markAllNotificationsRead = async () => {
    if (!token) return;
    try {
      await axios.patch(`${url}/api/user/notifications/read`, {}, { headers: { token } });
      setNotifications((prev) => prev.map((item) => ({ ...item, isRead: true })));
      setUnreadCount(0);
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    const onMouseDown = (event) => {
      if (showAddressPopup) {
        if (popupRef.current && !popupRef.current.contains(event.target)) {
          setShowAddressPopup(false);
        }
        return;
      }

      if (showNotificationBox && notificationBoxRef.current && !notificationBoxRef.current.contains(event.target)) {
        setShowNotificationBox(false);
      }

      if (showLocationBox && locationBoxRef.current && !locationBoxRef.current.contains(event.target)) {
        setShowLocationBox(false);
      }

      if (showSearchBar && searchBoxRef.current && !searchBoxRef.current.contains(event.target)) {
        setShowSearchBar(false);
        setSearchQuery("");
        setSearchResults({ restaurants: [], foodItems: [] });
      }
    };

    document.addEventListener('mousedown', onMouseDown);
    return () => document.removeEventListener('mousedown', onMouseDown);
  }, [showLocationBox, showAddressPopup, showNotificationBox, showSearchBar]);

  useEffect(() => {
    if (!showLocationBox || !token) return;
    loadUserProfile({ token });
  }, [showLocationBox, token]);

  useEffect(() => {
    if (!showNotificationBox || !token) return;
    loadNotifications();
  }, [showNotificationBox, token]);

  const logout = () => {
    localStorage.removeItem("token");
    setToken("");
    navigate('/')
  }

  const getSearchCity = () => {
    const selectedLocation = allSavedLocations.find((item) => item.key === selectedLocationKey);
    return String(selectedLocation?.city || selectedLocation?.district || selectedLocationCity || "").trim();
  }

  const performSearch = async (query) => {
    const city = getSearchCity();
    if (!query.trim()) {
      // Load nearby restaurants when search is empty
      await loadNearbyRestaurants();
      return;
    }

    setIsSearching(true);
    try {
      const restaurantSearchParams = new URLSearchParams();
      restaurantSearchParams.append('q', query);
      if (city) restaurantSearchParams.append('city', city);

      const foodSearchParams = new URLSearchParams();
      foodSearchParams.append('q', query);
      if (city) foodSearchParams.append('city', city);

      const [restaurantsRes, foodItemsRes] = await Promise.all([
        axios.get(`${url}/api/restaurant/search?${restaurantSearchParams.toString()}`),
        axios.get(`${url}/api/food/search?${foodSearchParams.toString()}`)
      ]);

      const restaurants = restaurantsRes?.data?.success ? (Array.isArray(restaurantsRes.data.data) ? restaurantsRes.data.data : []) : [];
      let foodItems = foodItemsRes?.data?.success ? (Array.isArray(foodItemsRes.data.data) ? foodItemsRes.data.data : []) : [];

      let validRestaurantIds = new Set();
      if (city) {
        try {
           const cityRes = await axios.get(`${url}/api/restaurant/public/list?city=${encodeURIComponent(city)}`);
           if (cityRes?.data?.success && Array.isArray(cityRes.data.data)) {
              cityRes.data.data.forEach(r => {
                validRestaurantIds.add(r._id);
                validRestaurantIds.add(r.id);
                validRestaurantIds.add(r.name);
              });
           }
        } catch (e) {}
      }

      if (foodItems.length === 0 && food_list && food_list.length > 0) {
        const lowerQuery = query.toLowerCase();
        foodItems = food_list.filter(item => {
          const matchesQuery = (item.name && item.name.toLowerCase().includes(lowerQuery)) || 
                               (item.description && item.description.toLowerCase().includes(lowerQuery)) ||
                               (item.category && item.category.toLowerCase().includes(lowerQuery));
          if (!matchesQuery) return false;
          
          if (!city || validRestaurantIds.size === 0) return true;
          return validRestaurantIds.has(item.restaurant) || validRestaurantIds.has(item.restaurantName) || validRestaurantIds.has(item.restaurantId) || validRestaurantIds.has(item._id);
        });
      }

      setSearchResults({ restaurants, foodItems });
    } catch (error) {
      console.error('Search error:', error);
      setSearchResults({ restaurants: [], foodItems: [] });
    } finally {
      setIsSearching(false);
    }
  }

  const loadNearbyRestaurants = async () => {
    setIsSearching(true);
    try {
      const currentCity = getSearchCity();
      const restaurantParams = new URLSearchParams();
      const foodParams = new URLSearchParams();
      if (currentCity) {
        restaurantParams.append('city', currentCity);
        foodParams.append('city', currentCity);
      }

      const [restaurantResponse, foodResponse] = await Promise.all([
        axios.get(`${url}/api/restaurant/public/list${restaurantParams.toString() ? `?${restaurantParams.toString()}` : ''}`),
        axios.get(`${url}/api/food/search${foodParams.toString() ? `?${foodParams.toString()}` : ''}`)
      ]);

      const restaurants = restaurantResponse?.data?.success ? (Array.isArray(restaurantResponse.data.data) ? restaurantResponse.data.data : []) : [];
      let foodItems = foodResponse?.data?.success ? (Array.isArray(foodResponse.data.data) ? foodResponse.data.data : []) : [];
      
      if (!foodItems.length && food_list && food_list.length > 0) {
        let validRestaurantIds = new Set();
        if (currentCity) {
          restaurants.forEach(r => {
            validRestaurantIds.add(r.id);
            validRestaurantIds.add(r.name);
          });
        }

        let filteredFood = food_list;
        if (currentCity && validRestaurantIds.size > 0) {
          filteredFood = food_list.filter(item => 
            validRestaurantIds.has(item.restaurant) || 
            validRestaurantIds.has(item.restaurantName) || 
            validRestaurantIds.has(item.restaurantId)
          );
        } else if (currentCity && validRestaurantIds.size === 0) {
          filteredFood = [];
        }

        foodItems = filteredFood.slice(0, 20).map((item) => ({
          _id: item._id,
          name: item.name,
          description: item.description,
          category: item.category,
          price: item.price,
          image: item.image,
          restaurantName: item.restaurantName || item.restaurant || 'Dish'
        }));
      }
      
      const transformedRestaurants = restaurants.map((restaurant) => ({
        _id: restaurant.id,
        name: restaurant.name,
        cuisine: restaurant.cuisine,
        description: restaurant.description,
        image: restaurant.logo,
        rating: restaurant.rating || 0,
        reviewCount: restaurant.reviewCount || 0
      }));
      
      setSearchResults({ restaurants: transformedRestaurants, foodItems });
    } catch (error) {
      console.error('Error loading nearby restaurants:', error);
      setSearchResults({ restaurants: [], foodItems: [] });
    } finally {
      setIsSearching(false);
    }
  }

  const handleSearchInput = (e) => {
    const query = e.target.value;
    setSearchQuery(query);
    // Debounce search
    const timeoutId = setTimeout(() => performSearch(query), 300);
    return () => clearTimeout(timeoutId);
  }

  // Removed local addToCart in favor of StoreContext methods

  return (
    <div className='navbar'>
      <Link to='/' className='navbar-brand'>
        <img className='navbar-logo' src={assets.logo} alt="Food Delivery" />
      </Link>
      <div className="navbar-right">
        {token ? <div className='location-picker' ref={locationBoxRef}>
          <button type='button' className='icon-action-btn location-btn' onClick={() => setShowLocationBox((prev) => !prev)}>
            <FiMapPin />
            <span className='action-label'>{selectedLocationType}</span>
          </button>
          {showLocationBox ? (
            <div className='location-dropdown location-sheet'>
              <div className='sheet-header'>
                <p className='location-title'>Select Your Location</p>
              </div>

              <p className='saved-heading'>SAVED ADDRESSES</p>
              {allSavedLocations.length > 0 ? (
                <div className='saved-location-list'>
                  {allSavedLocations.map((item) => (
                    <div
                      key={item.key}
                      className={`saved-location-item ${selectedLocationKey === item.key ? 'active' : ''}`}
                      role='button'
                      tabIndex={0}
                      onClick={() => selectLocationByKey(item.key)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          selectLocationByKey(item.key);
                        }
                      }}
                    >
                      <div className='saved-location-left'>
                        <div className='saved-location-icon'>🏠</div>
                        <div className='saved-location-content'>
                          <div className='saved-location-top'>
                            <strong>{item.type}</strong>
                            {selectedLocationKey === item.key ? <span className='selected-badge'>SELECTED</span> : <></>}
                          </div>
                          <small>{formatAddressDetails(item)}</small>
                        </div>
                      </div>
                      <div className='saved-hover-actions'>
                        <button type='button' className='hover-edit' onClick={(e) => { e.stopPropagation(); onEditAddressFromRow(item.key); }} title='Edit'>✏️</button>
                        <button type='button' className='hover-delete' onClick={(e) => { e.stopPropagation(); onDeleteAddressFromRow(item.key); }} title='Delete'>🗑</button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : <></>}

              <p className='current-location-preview'>{selectedLocationDetails || currentLocation}</p>
              <div className='location-actions'>
                <button type='button' className='secondary' onClick={openAddPopup}>+ Add Address</button>
              </div>
            </div>
          ) : <></>}
        </div> : null}
        <div className='search-container' ref={searchBoxRef}>
          <button 
            type='button' 
            className='icon-action-btn search-btn' 
            onClick={() => {
              const newState = !showSearchBar;
              setShowSearchBar(newState);
              if (newState) {
                loadNearbyRestaurants();
              }
            }}
            title='Search'
            aria-label='Search'
          >
            <FiSearch />
          </button>
        </div>
        <Link to='/cart' className='icon-action-btn cart-btn' title='Shopping Cart' aria-label='Open cart'>
          <FiShoppingCart />
          {cartItemCount > 0 ? <span className='action-badge'>{cartItemCount}</span> : null}
        </Link>
        <Link to='/myorders' className='icon-action-btn orders-btn' title='Track Orders' aria-label='Open orders'>
          <FiPackage />
        </Link>
        <Link to='/support' className='icon-action-btn support-btn' title='Customer Support' aria-label='Open support'>
          <FiHelpCircle />
        </Link>
        {token ? (
          <div className='notification-bell-wrap' ref={notificationBoxRef}>
            <button
              type='button'
              className='notification-bell-btn'
              onClick={() => setShowNotificationBox((prev) => !prev)}
              title='Notifications'
              aria-label='Notifications'
            >
              <FiBell />
              {unreadCount > 0 ? <span className='notification-badge'>{unreadCount > 9 ? '9+' : unreadCount}</span> : <></>}
            </button>
            {showNotificationBox ? (
              <div className='notification-dropdown'>
                <div className='notification-dropdown-head'>
                  <strong>Notifications</strong>
                  <button type='button' onClick={markAllNotificationsRead}>Mark all read</button>
                </div>
                {notifications.length ? (
                  <div className='notification-list'>
                    {notifications.map((note) => (
                      <div key={note.id} className={`notification-item ${note.isRead ? 'read' : 'unread'}`}>
                        <p className='notification-title'>{note.title || 'Update'}</p>
                        <p className='notification-message'>{note.message || ''}</p>
                      </div>
                    ))}
                  </div>
                ) : <p className='notification-empty'>No notifications yet</p>}
              </div>
            ) : <></>}
          </div>
        ) : <></>}
        {!token ? <button className='sign-in-btn' onClick={() => setShowLogin(true)}>Sign In</button>
          : <div className='navbar-profile' onClick={() => navigate('/profile')}>
            <img src={assets.profile_icon} alt="Profile" />
            <ul className='navbar-profile-dropdown'>
              <li onClick={(e)=>{e.stopPropagation(); navigate('/profile')}}> <img src={assets.profile_icon} alt="" /> <p>My Profile</p></li>
              <li className="logout-li" onClick={(e)=>{e.stopPropagation(); logout()}}> <img src={assets.logout_icon} alt="" /> <p>Logout</p></li> 
            </ul>
          </div>
        }

      </div>

      {showAddressPopup ? (
        <div className='address-popup-overlay'>
          <div className='address-popup' ref={popupRef}>
            <div className='address-popup-header'>
              <h3>{addressMode === "edit" ? "Edit Address" : "Add Address"}</h3>
              <button type='button' onClick={() => setShowAddressPopup(false)}>✕</button>
            </div>
            <label>Address type</label>
            <div className='location-type-row'>
              {['Home', 'Work', 'Other'].map((type) => (
                <button
                  key={type}
                  type='button'
                  className={`type-pill ${addressForm.addressType === type ? 'active' : ''}`}
                  onClick={() => setAddressForm((prev) => ({ ...prev, addressType: type, type }))}
                >
                  {type}
                </button>
              ))}
            </div>
            <div className='address-row'>
              <div>
                <label>House No</label>
                <input name='houseNo' value={addressForm.houseNo} onChange={onAddressFieldChange} type='text' />
              </div>
              <div>
                <label>Street</label>
                <input name='street' value={addressForm.street} onChange={onAddressFieldChange} type='text' />
              </div>
            </div>
            <label>Full address (optional)</label>
            <input name='fullAddress' value={addressForm.fullAddress} onChange={onAddressFieldChange} type='text' />
            <label>Landmark</label>
            <input name='landmark' value={addressForm.landmark} onChange={onAddressFieldChange} type='text' />
            <div className='address-row'>
              <div>
                <label>City</label>
                <input name='city' value={addressForm.city} onChange={onAddressFieldChange} type='text' />
              </div>
              <div>
                <label>State</label>
                <input name='state' value={addressForm.state} onChange={onAddressFieldChange} type='text' />
              </div>
            </div>
            <label>Country</label>
            <input name='country' value={addressForm.country} onChange={onAddressFieldChange} type='text' />
            <label>Pincode</label>
            <input name='pincode' value={addressForm.pincode} onChange={onAddressFieldChange} type='text' />
            <button type='button' className='popup-save-btn' onClick={onSavePopupAddress}>Save Address</button>
          </div>
        </div>
      ) : <></>}

      {/* Right Sidebar Global Search */}
      {showSearchBar ? (
        <div className='search-drawer-overlay' onClick={() => {
          setShowSearchBar(false);
          setSearchQuery("");
          setSearchResults({ restaurants: [], foodItems: [] });
        }}>
          <div className='search-drawer' onClick={(e) => e.stopPropagation()} ref={searchBoxRef}>
            <div className='search-drawer-header'>
              <h3>Search</h3>
              <button 
                type='button' 
                className='search-drawer-close' 
                onClick={() => {
                  setShowSearchBar(false);
                  setSearchQuery("");
                  setSearchResults({ restaurants: [], foodItems: [] });
                }}
              >
                ✕
              </button>
            </div>
            <div className='search-input-container'>
              <input
                type='text'
                placeholder='Search restaurants & dishes...'
                value={searchQuery}
                onChange={handleSearchInput}
                className='search-input'
                autoFocus
              />
              {isSearching && <div className='search-loading'>🔍</div>}
            </div>
            {(searchResults.restaurants.length > 0 || searchResults.foodItems.length > 0) ? (
              <div className='search-results scroll-area'>
                {searchResults.restaurants.length > 0 && (
                  <div className='search-section'>
                    <h4 className='search-section-title'>Restaurants</h4>
                    {searchResults.restaurants.map((restaurant) => (
                      <div 
                        key={restaurant._id} 
                        className='search-restaurant-item search-card'
                        onClick={() => {
                          navigate(`/restaurant/${restaurant._id}`);
                          setShowSearchBar(false);
                          setSearchQuery("");
                          setSearchResults({ restaurants: [], foodItems: [] });
                        }}
                      >
                        <img 
                          src={restaurant.image ? `${url}/images/${restaurant.image}` : assets.default_restaurant} 
                          alt={restaurant.name} 
                          className='restaurant-logo' 
                        />
                        <div className='restaurant-info'>
                          <h5 className='restaurant-name'>{restaurant.name}</h5>
                          <div className='restaurant-rating'>
                            <span className="rating-star">⭐</span> {restaurant.rating || 'N/A'} ({restaurant.reviewCount || 0})
                          </div>
                        </div>
                        <div className="search-card-arrow">→</div>
                      </div>
                    ))}
                  </div>
                )}
                {searchResults.foodItems.length > 0 && (
                  <div className='search-section'>
                    <h4 className='search-section-title'>Dishes</h4>
                    {searchResults.foodItems.map((item) => (
                      <div key={item._id} className='search-food-item search-card'>
                        <img 
                          src={item.image ? `${url}/images/${item.image}` : assets.default_food} 
                          alt={item.name} 
                          className='food-image' 
                        />
                        <div className='food-info'>
                          <h5 className='food-name'>{item.name}</h5>
                          <div className='food-price'>₹{item.price}</div>
                        </div>
                        {!cartItems[item._id] ? (
                          <button 
                            className='add-to-cart-btn secondary-btn'
                            onClick={(e) => {
                              e.stopPropagation();
                              addToCart(item._id);
                            }}
                          >
                            +
                          </button>
                        ) : (
                          <div className='food-item-counter search-food-counter' onClick={(e) => e.stopPropagation()}>
                            <img src={assets.remove_icon_red} onClick={()=>removeFromCart(item._id)} alt="remove" />
                            <p>{cartItems[item._id]}</p>
                            <img src={assets.add_icon_green} onClick={()=>addToCart(item._id)} alt="add" />
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : searchQuery && !isSearching ? (
              <div className='search-no-results'>
                <p>No results found for "{searchQuery}"</p>
                <span>Try exploring other dishes or restaurants</span>
              </div>
            ) : (
              !searchQuery && (
                <div className='search-no-results empty-state'>
                  <span className='empty-icon'>🍽️</span>
                  <p>Discover your next craving!</p>
                </div>
              )
            )}
          </div>
        </div>
      ) : null}
    </div>
  )
}

export default Navbar
