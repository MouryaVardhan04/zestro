import React, { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import axios from 'axios';
import FoodItem from '../../components/FoodItem/FoodItem';
import { StoreContext } from '../../Context/StoreContext';
import './RestaurantMenu.css';

const RestaurantMenu = () => {
  const { id } = useParams();
  const { url, food_list, cartItems } = useContext(StoreContext);
  const [restaurant, setRestaurant] = useState(null);
  const [activeCategory, setActiveCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [activeTag, setActiveTag] = useState('All');
  const [sortBy, setSortBy] = useState('POPULAR');
  const [priceRange, setPriceRange] = useState({ min: 0, max: 0 });
  const [selectedMaxPrice, setSelectedMaxPrice] = useState(0);
  const [vegFilter, setVegFilter] = useState('All'); // 'All', 'veg', 'nonveg'
  const menuSectionRef = useRef(null);

  const parseOperatingHours = (value = '') => {
    const raw = String(value || '');
    const parts = raw.split('-').map((item) => item.trim());
    return {
      open: parts[0] || '-',
      close: parts[1] || '-'
    };
  };

  const getRestaurantLogo = (row) => {
    const rawLogo = String(row?.logo || '').trim();
    if (!rawLogo) return '';
    if (/^https?:\/\//i.test(rawLogo)) return rawLogo;
    return `${url}/images/${rawLogo.replace(/^uploads\//, '')}`;
  };

  useEffect(() => {
    const fetchRestaurant = async () => {
      try {
        const response = await axios.get(url + '/api/restaurant/public/list');
        const rows = Array.isArray(response?.data?.data) ? response.data.data : [];
        setRestaurant(rows.find((item) => String(item.id) === String(id)) || null);
      } catch (error) {
        console.error('Restaurant details fetch failed:', error?.message);
        setRestaurant(null);
      }
    };

    fetchRestaurant();
  }, [id, url]);

  const menuItems = useMemo(
    () => (food_list || []).filter((item) => String(item.restaurantId || '') === String(id)),
    [food_list, id]
  );

  const categoryCounts = useMemo(() => {
    const counts = { All: menuItems.length };
    menuItems.forEach((item) => {
      const key = item.category || item.catalog || 'Others';
      counts[key] = (counts[key] || 0) + 1;
    });
    return counts;
  }, [menuItems]);

  const categories = useMemo(() => {
    const rows = Object.keys(categoryCounts).filter((key) => key !== 'All');
    return ['All', ...rows];
  }, [categoryCounts]);

  const tagOptions = useMemo(() => {
    const tags = new Set();
    menuItems.forEach((item) => {
      String(item.tags || '')
        .split(',')
        .map((tag) => tag.trim())
        .filter(Boolean)
        .forEach((tag) => tags.add(tag));
    });
    return ['All', ...Array.from(tags)];
  }, [menuItems]);

  useEffect(() => {
    if (!menuItems.length) {
      setPriceRange({ min: 0, max: 0 });
      setSelectedMaxPrice(0);
      return;
    }

    const prices = menuItems
      .map((item) => Number(item.price || 0))
      .filter((price) => Number.isFinite(price) && price >= 0);

    const min = Math.min(...prices);
    const max = Math.max(...prices);
    setPriceRange({ min, max });
    setSelectedMaxPrice(max);
  }, [menuItems]);

  const filteredItems = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    const rows = menuItems.filter((item) => {
      const category = item.category || item.catalog || 'Others';
      const itemTags = String(item.tags || '')
        .split(',')
        .map((tag) => tag.trim())
        .filter(Boolean);

      const byCategory = activeCategory === 'All' || category === activeCategory;
      const bySearch = !keyword || [item.name, item.description, category, item.subCategory]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(keyword);
      const byAvailability = !onlyAvailable || item.available !== false;
      const byTag = activeTag === 'All' || itemTags.includes(activeTag);
      const byPrice = Number(item.price || 0) <= Number(selectedMaxPrice || 0);
      const byVeg = vegFilter === 'All' || 
        (vegFilter === 'veg' && item.veg !== false) || 
        (vegFilter === 'nonveg' && item.veg === false);

      return byCategory && bySearch && byAvailability && byTag && byPrice && byVeg;
    });

    if (sortBy === 'PRICE_ASC') {
      return [...rows].sort((a, b) => Number(a.price || 0) - Number(b.price || 0));
    }
    if (sortBy === 'PRICE_DESC') {
      return [...rows].sort((a, b) => Number(b.price || 0) - Number(a.price || 0));
    }
    if (sortBy === 'NAME_ASC') {
      return [...rows].sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')));
    }
    return [...rows].sort((a, b) => {
      const ratingDiff = Number(b?.rating || 0) - Number(a?.rating || 0);
      if (ratingDiff !== 0) return ratingDiff;
      const reviewDiff = Number(b?.reviewCount || 0) - Number(a?.reviewCount || 0);
      if (reviewDiff !== 0) return reviewDiff;
      return String(a?.name || '').localeCompare(String(b?.name || ''));
    });
  }, [menuItems, activeCategory, search, onlyAvailable, activeTag, selectedMaxPrice, sortBy, vegFilter]);

  const operatingHours = parseOperatingHours(restaurant?.operatingHours);
  const logoSrc = getRestaurantLogo(restaurant);
  const coverImageSrc = restaurant?.image
    ? (/^https?:\/\//i.test(restaurant.image) ? restaurant.image : `${url}/images/${restaurant.image.replace(/^uploads\//, '')}`)
    : null;
  const addressParts = String(restaurant?.address || '')
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);
  const addressLineOne = addressParts.slice(0, 2).join(', ') || restaurant?.address || '-';
  const addressLineTwo = addressParts.slice(2).join(', ') || restaurant?.city || '-';
  const latestOffer = restaurant?.recentOfferTitle || restaurant?.recentOfferText || 'No active offer';
  const cartItemCount = useMemo(
    () => Object.values(cartItems || {}).reduce((sum, qty) => sum + Math.max(0, Number(qty || 0)), 0),
    [cartItems]
  );

  return (
    <section className='restaurant-menu-page'>
      {/* Hero Banner */}
      <div 
        className='restaurant-menu-hero'
        style={coverImageSrc ? { backgroundImage: `url(${coverImageSrc})` } : {}}
      >
        <div className="hero-overlay"></div>
        <div className='restaurant-menu-hero-content'>
          <div className='hero-main-info'>
            <Link to='/' className='restaurant-back-link'>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="back-icon"><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg>
              Back
            </Link>
            <div className='restaurant-hero-details'>
              <div className='restaurant-hero-name-row'>
                {logoSrc ? (
                  <img src={logoSrc} alt={restaurant?.name || 'Restaurant'} className='restaurant-hero-logo' />
                ) : (
                  <div className='restaurant-hero-logo placeholder'>🍽️</div>
                )}
                <h2>{restaurant?.name || 'Restaurant Menu'}</h2>
              </div>
              {restaurant ? (
                <div className='hero-detail-lines'>
                  <div className='hero-detail-pill cuisine-pill'>
                    <span className='hero-line-icon'>🍽️</span>
                    <span>{restaurant.cuisine || 'Multi cuisine'}</span>
                  </div>
                  <div className={`hero-detail-pill ${restaurant.isOpen ? 'status-open-pill' : 'status-closed-pill'}`}>
                    <span className='hero-line-icon'>🟢</span>
                    <span>{restaurant.isOpen ? 'Open now' : 'Closed now'}</span>
                  </div>
                </div>
              ) : (
                <span className='loading-text'>Loading restaurant details...</span>
              )}
              {restaurant?.description ? <p className='restaurant-menu-desc'>{restaurant.description}</p> : null}
              <p className='hero-address-line'>
                <span className='hero-line-icon'>📍</span>
                <span>{addressLineOne}{addressLineTwo ? `, ${addressLineTwo}` : ''}</span>
              </p>
            </div>
          </div>

          {restaurant ? (
            <div className='hero-right-panel'>
              <div className='hero-light-card'>
                <div className='hero-quick-grid'>
                  <div className='hero-quick-item'>
                    <div className='hero-quick-icon'>🕒</div>
                    <div className='hero-quick-content'>
                      <span className='hero-quick-label'>Timings</span>
                      <span className='hero-quick-value'>{operatingHours.open} - {operatingHours.close}</span>
                    </div>
                  </div>

                  <div className='hero-quick-item'>
                    <div className='hero-quick-icon'>🍽️</div>
                    <div className='hero-quick-content'>
                      <span className='hero-quick-label'>Dining</span>
                      <span className='hero-quick-value'>{restaurant.isDiningAvailable ? 'Available' : 'Not available'}</span>
                    </div>
                  </div>

                  <div className='hero-quick-item'>
                    <div className='hero-quick-icon'>🛵</div>
                    <div className='hero-quick-content'>
                      <span className='hero-quick-label'>Delivery</span>
                      <span className='hero-quick-value'>Up to {Number(restaurant?.deliveryRadiusKm || 0)} km</span>
                    </div>
                  </div>

                  <div className='hero-quick-item'>
                    <div className='hero-quick-icon'>🏷️</div>
                    <div className='hero-quick-content'>
                      <span className='hero-quick-label'>Offer</span>
                      <span className='hero-quick-value'>{latestOffer}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </div>

      {menuItems.length ? (
        <div className='restaurant-menu-layout' ref={menuSectionRef}>
          {/* Sidebar */}
          <aside className='restaurant-menu-sidebar'>
            <div className='sidebar-section'>
              <h3>Categories</h3>
              <div className='restaurant-menu-categories'>
                {categories.map((category) => (
                  <button
                    key={category}
                    type='button'
                    className={`restaurant-menu-category-btn ${activeCategory === category ? 'active' : ''}`}
                    onClick={() => setActiveCategory(category)}
                  >
                    <span>{category}</span>
                    <span className='category-count-badge'>{categoryCounts[category] || 0}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className='sidebar-section'>
              <h3>Tags</h3>
              <div className='restaurant-filter-tags'>
                {tagOptions.map((tag) => (
                  <button
                    key={tag}
                    type='button'
                    className={`restaurant-filter-tag ${activeTag === tag ? 'active' : ''}`}
                    onClick={() => setActiveTag(tag)}
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>

            <div className='sidebar-section'>
              <h3>Food Type</h3>
              <div className='restaurant-filter-veg'>
                {[
                  { value: 'All', label: 'All', icon: '🍽️' },
                  { value: 'veg', label: 'Vegetarian', icon: '🟢' },
                  { value: 'nonveg', label: 'Non-Vegetarian', icon: '🔴' }
                ].map((option) => (
                  <button
                    key={option.value}
                    type='button'
                    className={`restaurant-filter-veg-btn ${vegFilter === option.value ? 'active' : ''}`}
                    onClick={() => setVegFilter(option.value)}
                  >
                    <span className='veg-filter-icon'>{option.icon}</span>
                    <span>{option.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className='sidebar-section'>
              <h3>Price Range</h3>
              <div className="price-slider-container">
                <input
                  type='range'
                  min={priceRange.min}
                  max={priceRange.max || 0}
                  step={1}
                  value={selectedMaxPrice}
                  onChange={(e) => setSelectedMaxPrice(Number(e.target.value))}
                  className="price-slider"
                />
                <div className="price-labels">
                  <span>₹{priceRange.min}</span>
                  <span className="current-price">Up to ₹{selectedMaxPrice}</span>
                </div>
              </div>
            </div>
          </aside>

          {/* Main Content */}
          <div className='restaurant-menu-main'>
            <div className='restaurant-menu-toolbar'>
              <div className='toolbar-left'>
                <p className="results-count"><strong>{filteredItems.length}</strong> dishes found</p>
                <div className='toolbar-search-inline'>
                  <input
                    type='text'
                    placeholder='Search dishes'
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
              </div>
              <div className='toolbar-right'>
                <label className='toolbar-available-toggle'>
                  <div className="toggle-switch">
                    <input
                      type='checkbox'
                      checked={onlyAvailable}
                      onChange={(e) => setOnlyAvailable(e.target.checked)}
                    />
                    <span className="slider round"></span>
                  </div>
                  <span className="toggle-label">Show only available</span>
                </label>
                <div className="sort-wrapper">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="sort-icon"><line x1="4" y1="6" x2="16" y2="6"></line><line x1="8" y1="12" x2="20" y2="12"></line><line x1="4" y1="18" x2="16" y2="18"></line></svg>
                  <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
                    <option value='POPULAR'>Sort by Popularity</option>
                    <option value='PRICE_ASC'>Price: Low to High</option>
                    <option value='PRICE_DESC'>Price: High to Low</option>
                    <option value='NAME_ASC'>Name: A to Z</option>
                  </select>
                </div>
              </div>
            </div>

            <div className='restaurant-menu-grid'>
            {filteredItems.map((item) => (
              <FoodItem
                key={item._id}
                id={item._id}
                image={item.image}
                name={item.name}
                desc={item.description}
                price={item.price}
                available={item.available !== false}
                tags={item.tags}
                rating={item.rating}
                reviewCount={item.reviewCount}
                restaurantOpen={restaurant?.isOpen}
              />
            ))}
            </div>
            
            {!filteredItems.length ? (
              <div className='restaurant-menu-empty'>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="8" y1="9" x2="8.01" y2="9"></line><line x1="16" y1="9" x2="16.01" y2="9"></line><path d="M16 16s-1.5-2-4-2-4 2-4 2"></path></svg>
                <h3>No dishes found</h3>
                <p>Try adjusting your category, tags, or price filters.</p>
                <button className="reset-filters-btn" onClick={() => {
                  setSearch('');
                  setActiveCategory('All');
                  setActiveTag('All');
                  setSelectedMaxPrice(priceRange.max);
                  setOnlyAvailable(false);
                  setVegFilter('All');
                }}>Reset Filters</button>
              </div>
            ) : null}
          </div>
        </div>
      ) : (
        <div className='restaurant-menu-empty global'>
          <div className="spinner"></div>
          <p>Loading menu items...</p>
        </div>
      )}

      <Link to='/cart' className='floating-cart-fab' title='Go to cart' aria-label='Go to cart'>
        <span className='floating-cart-icon'>
          <svg viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'>
            <circle cx='9' cy='20' r='1'></circle>
            <circle cx='19' cy='20' r='1'></circle>
            <path d='M1 1h4l2.7 12.4a2 2 0 0 0 2 1.6h7.8a2 2 0 0 0 2-1.6L23 6H6'></path>
          </svg>
        </span>
        {cartItemCount > 0 ? <span className='floating-cart-count'>{cartItemCount}</span> : null}
      </Link>
      <Link to='/myorders' className='floating-track-fab' title='Track orders' aria-label='Track orders'>
        <span className='floating-track-icon'>
          <svg viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'>
            <path d='M9 11l3 3L22 4'></path>
            <path d='M21 12a9 9 0 11-18 0 9 9 0 0118 0z'></path>
          </svg>
        </span>
      </Link>
    </section>
  );
};

export default RestaurantMenu;
