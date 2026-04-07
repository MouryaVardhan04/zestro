import React, { useEffect, useState } from 'react';
import axios from 'axios';
import './RestaurantDisplay.css';
import { useNavigate } from 'react-router-dom';

const FAVORITES_KEY = 'client_favorite_restaurants_v1';

const getSeed = (value) => String(value || '').split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);

const getCardMeta = (restaurant) => {
  const seed = getSeed(restaurant?.id);
  const discount = 30 + (seed % 41);
  const etaMin = 20 + (seed % 25);
  const etaMax = etaMin + 10;
  const distance = ((seed % 70) / 10 + 1.2).toFixed(1);
  return {
    discountText: String(restaurant?.recentOfferText || `${discount}% off`),
    etaText: `${etaMin}-${etaMax} MINS`,
    distanceText: `${distance} km`
  };
};

const RestaurantDisplay = ({ url, city }) => {
  const [restaurants, setRestaurants] = useState([]);
  const [loading, setLoading] = useState(false);
  const [favoriteIds, setFavoriteIds] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    try {
      const cached = localStorage.getItem(FAVORITES_KEY);
      const parsed = cached ? JSON.parse(cached) : [];
      setFavoriteIds(Array.isArray(parsed) ? parsed : []);
    } catch {
      setFavoriteIds([]);
    }
  }, []);

  const toggleFavorite = (id) => {
    setFavoriteIds((prev) => {
      const has = prev.includes(id);
      const next = has ? prev.filter((item) => item !== id) : [...prev, id];
      localStorage.setItem(FAVORITES_KEY, JSON.stringify(next));
      return next;
    });
  };

  useEffect(() => {
    const fetchRestaurants = async () => {
      if (!city) {
        setRestaurants([]);
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        const params = { city };
        const response = await axios.get(url + '/api/restaurant/public/list', { params });
        if (response?.data?.success) {
          setRestaurants(Array.isArray(response.data.data) ? response.data.data : []);
          return;
        }
        setRestaurants([]);
      } catch (error) {
        console.error('Restaurant list fetch failed:', error?.message);
        setRestaurants([]);
      } finally {
        setLoading(false);
      }
    };

    fetchRestaurants();
  }, [url, city]);

  return (
    <section className='restaurant-display'>
      <h2>Restaurants near you{city ? ` • ${city}` : ''}</h2>

      {loading ? (
        <p className='restaurant-display-empty'>Loading restaurants...</p>
      ) : restaurants.length ? (
        <div className='restaurant-display-grid'>
          {restaurants.map((restaurant) => {
            const meta = getCardMeta(restaurant);
            return (
              <article
                className='restaurant-card'
                key={restaurant.id}
                onClick={() => navigate(`/restaurant/${restaurant.id}`)}
                role='button'
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    navigate(`/restaurant/${restaurant.id}`);
                  }
                }}
              >
                <div className='restaurant-card-image-wrap'>
                  <img
                    src={/^https?:\/\//i.test(restaurant.logo)
                      ? restaurant.logo
                      : `${url}/images/${String(restaurant.logo || '').replace(/^uploads\//, '')}`}
                    alt={restaurant.name}
                  />
                  <div className='restaurant-image-top'>
                    <span className='restaurant-ad-text'>Ad</span>
                    <div className='restaurant-top-actions'>
                      <span className='restaurant-top-rating'>⭐ {Number(restaurant.rating || 0).toFixed(1)}</span>
                      <button
                        type='button'
                        className={`restaurant-fav-btn ${favoriteIds.includes(restaurant.id) ? 'active' : ''}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleFavorite(restaurant.id);
                        }}
                        title='Favorite'
                      >
                        {favoriteIds.includes(restaurant.id) ? '♥' : '♡'}
                      </button>
                    </div>
                  </div>
                  <div className='restaurant-image-bottom'>
                    <span className='restaurant-offer-badge'>⚡ {restaurant.recentOfferTitle || meta.discountText}</span>
                    <span className='restaurant-eta-badge'>{meta.etaText}</span>
                  </div>
                </div>
                <div className='restaurant-card-content'>
                  <h3>{restaurant.name}</h3>
                  {restaurant.description ? <p className='restaurant-desc-line'>{restaurant.description}</p> : null}
                  {Array.isArray(restaurant.tags) && restaurant.tags.length ? (
                    <div className='restaurant-tag-row'>
                      {restaurant.tags.slice(0, 3).map((tag) => (
                        <span key={`${restaurant.id}-${tag}`} className='restaurant-tag-pill'>{tag}</span>
                      ))}
                    </div>
                  ) : null}
                  <small>{restaurant.cuisine || 'Multi cuisine'} • ₹325 for two</small>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <p className='restaurant-display-empty'>
          {city
            ? `No restaurants are available in ${city} right now.`
            : 'Select your location city to see nearby restaurants.'}
        </p>
      )}
    </section>
  );
};

export default RestaurantDisplay;
