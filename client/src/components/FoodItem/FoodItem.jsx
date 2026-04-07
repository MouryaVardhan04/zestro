import React, { useContext, useState } from 'react'
import './FoodItem.css'
import { assets } from '../../assets/assets'
import { StoreContext } from '../../Context/StoreContext';

const FoodItem = ({ image, name, price, desc , id, available = true, tags = "", rating = 0, reviewCount = 0, restaurantName = "", restaurantOpen = true }) => {

    const [itemCount, setItemCount] = useState(0);
    const {cartItems,addToCart,removeFromCart,url,currency} = useContext(StoreContext);
    const tagList = String(tags || "").split(",").map((tag) => tag.trim()).filter(Boolean).slice(0, 3);
    const safeRatingNumber = Number.isFinite(Number(rating)) ? Number(rating) : 0;
    const safeRating = safeRatingNumber.toFixed(1);
    const filledStars = Math.max(0, Math.min(5, Math.round(safeRatingNumber)));
    const safeReviewCount = Math.max(0, Number(reviewCount || 0));

    return (
        <div className='food-item'>
            <div className='food-item-img-container'>
                <img className='food-item-image' src={url+"/images/"+image} alt="" />
                {tagList.length ? (
                    <div className='food-item-image-tags'>
                        {tagList.map((tag) => <span key={`${id}-${tag}`}>{tag}</span>)}
                    </div>
                ) : null}
                <span className={`dish-availability-badge ${available ? 'available' : 'unavailable'}`}>
                    {available ? 'Available' : 'Not Available'}
                </span>
                {!cartItems[id] ? (
                    <img 
                        className={`add ${!restaurantOpen ? 'disabled' : ''}`} 
                        onClick={restaurantOpen ? ()=>addToCart(id) : undefined} 
                        src={assets.add_icon_white} 
                        alt="" 
                        title={!restaurantOpen ? 'Restaurant is currently closed' : 'Add to cart'}
                    />
                ) : (
                    <div className="food-item-counter">
                        <img src={assets.remove_icon_red} onClick={()=>removeFromCart(id)} alt="" />
                        <p>{cartItems[id]}</p>
                        <img src={assets.add_icon_green} onClick={()=>addToCart(id)} alt="" />
                    </div>
                )}
            </div>
            <div className="food-item-info">
                <div className="food-item-name-rating">
                    <div>
                        <p>{name}</p>
                        {restaurantName && <small className="food-item-restaurant">{restaurantName}</small>}
                    </div>
                    <div className='food-item-rating-block'>
                        <span className='food-item-stars' aria-label={`Rating ${safeRating} out of 5`}>
                            {'★'.repeat(filledStars)}{'☆'.repeat(5 - filledStars)}
                        </span>
                        <small>{safeRating} ({safeReviewCount})</small>
                    </div>
                </div>
                <p className="food-item-desc">{desc}</p>
                <p className="food-item-price">{currency}{price}</p>
            </div>
        </div>
    )
}

export default FoodItem
