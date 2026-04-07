import React, { useContext } from 'react';
import './RecommendedFoods.css';
import { StoreContext } from '../../Context/StoreContext';
import FoodItem from '../FoodItem/FoodItem';

const RecommendedFoods = () => {
    const { recommendations } = useContext(StoreContext);

    if (!recommendations || recommendations.length === 0) {
        return null; // Don't render anything if no recommendations are found/loaded
    }

    return (
        <div className="recommended-container" id="recommendations">
            <div className="recommended-header">
                <h2>Recommended For You 🌟</h2>
                <p>Curated meals based on your past orders and top-rated favorites.</p>
            </div>
            
            <div className="recommended-list">
                {recommendations.map((item, index) => {
                    return (
                        <FoodItem
                            key={index}
                            id={item._id}
                            name={item.name}
                            description={item.description}
                            price={item.price}
                            image={item.image}
                            rating={item.rating}
                        />
                    );
                })}
            </div>
        </div>
    );
}

export default RecommendedFoods;
