import React, { useContext, useEffect, useState } from 'react'
import './FoodDisplay.css'
import FoodItem from '../FoodItem/FoodItem'
import { StoreContext } from '../../Context/StoreContext'
import axios from 'axios'

const FoodDisplay = ({category}) => {

  const {food_list, url, selectedLocationCity, searchQuery, searchResults} = useContext(StoreContext);
  const [restaurantMap, setRestaurantMap] = useState({});

  useEffect(() => {
    const fetchValidRestaurants = async () => {
      if (!selectedLocationCity) {
        setRestaurantMap({});
        return;
      }
      try {
        const response = await axios.get(`${url}/api/restaurant/public/list?city=${encodeURIComponent(selectedLocationCity)}`);
        if (response.data.success && Array.isArray(response.data.data)) {
          const map = {};
          response.data.data.forEach(r => {
            map[r.id] = r.name;
          });
          setRestaurantMap(map);
        } else {
          setRestaurantMap({});
        }
      } catch (error) {
        setRestaurantMap({});
      }
    };
    fetchValidRestaurants();
  }, [selectedLocationCity, url]);

  return (
    <div className='food-display' id='food-display'>
      <h2>Top dishes near you</h2>
      <div className='food-display-list'>
        {(searchQuery.trim() ? searchResults.foodItems : food_list).map((item)=>{
          const resName = restaurantMap[item.restaurantId] || restaurantMap[item.restaurant];
          if (!resName && selectedLocationCity) return null; // hide dishes not in the current city's restaurants

          if (category==="All" || category===item.category) {
            return <FoodItem key={item._id} image={item.image} name={item.name} desc={item.description} price={item.price} id={item._id} rating={item.rating} reviewCount={item.reviewCount} restaurantName={resName || ""} />
          }
          return null;
        })}
      </div>
    </div>
  )
}

export default FoodDisplay
