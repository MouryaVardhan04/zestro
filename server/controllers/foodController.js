import foodModel from "../models/foodModel.js";
import orderModel from "../models/orderModel.js";
import fs from "fs";

const mapFoodWithRating = (item) => {
    const row = item?.toObject ? item.toObject() : item;
    const reviews = Array.isArray(row?.reviews) ? row.reviews : [];
    const validRatings = reviews
        .map((review) => Number(review?.rating || 0))
        .filter((rating) => Number.isFinite(rating) && rating >= 1 && rating <= 5);

    const reviewCount = Number(row?.ratingCount || validRatings.length || 0);
    const avgFromReviews = validRatings.length
        ? Number((validRatings.reduce((sum, rating) => sum + rating, 0) / validRatings.length).toFixed(1))
        : 0;
    const ratingAvg = Number(row?.ratingAvg || avgFromReviews || 0);

    return {
        ...row,
        rating: ratingAvg,
        reviewCount
    };
};

const normalizeCity = (value = "") => String(value || "").trim().toLowerCase();
const escapeRegex = (value = "") => String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// all food list
const listFood = async (req, res) => {
    try {
        const foods = await foodModel.find({});
        res.json({ success: true, data: foods.map(mapFoodWithRating) });
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: "Error" });
    }
};

const listRestaurantFood = async (req, res) => {
    try {
        const foods = await foodModel.find({ restaurantId: req.auth.id });
        res.json({ success: true, data: foods.map(mapFoodWithRating) });
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: "Error" });
    }
};

// add food
const addFood = async (req, res) => {
    try {
        let image_filename = `${req.file.filename}`;
        const available = String(req.body.available).toLowerCase() === "true";

        const food = new foodModel({
            name: (req.body.name || "").trim() || req.body.subCategory || req.body.category || "Menu Item",
            description: req.body.description,
            price: req.body.price,
            category: req.body.category,
            restaurantId: req.auth?.id || null,
            catalog: req.body.catalog || "Meals",
            subCategory: req.body.subCategory || req.body.category,
            discountPct: Number(req.body.discountPct || 0),
            tags: req.body.tags || "",
            available,
            image: image_filename
        });

        await food.save();
        res.json({ success: true, message: "Food Added" });
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: "Error" });
    }
};

// update availability
const updateFoodAvailability = async (req, res) => {
    try {
        const { id, available } = req.body;
        const item = await foodModel.findByIdAndUpdate(id, { available }, { new: true });
        if (!item) {
            return res.json({ success: false, message: "Food item not found" });
        }
        return res.json({ success: true, message: "Availability updated", data: mapFoodWithRating(item) });
    } catch (error) {
        console.log(error);
        return res.json({ success: false, message: "Error" });
    }
};

// delete food
const removeFood = async (req, res) => {
    try {
        const food = await foodModel.findById(req.body.id);
        if (!food) {
            return res.json({ success: false, message: "Food not found" });
        }

        fs.unlink(`uploads/${food.image}`, () => {});
        await foodModel.findByIdAndDelete(req.body.id);
        res.json({ success: true, message: "Food Removed" });
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: "Error" });
    }
};

const removeRestaurantFood = async (req, res) => {
    try {
        const food = await foodModel.findOne({ _id: req.body.id, restaurantId: req.auth.id });
        if (!food) {
            return res.json({ success: false, message: "Food not found for this restaurant" });
        }
        fs.unlink(`uploads/${food.image}`, () => {});
        await foodModel.findByIdAndDelete(req.body.id);
        res.json({ success: true, message: "Food Removed" });
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: "Error" });
    }
};

const updateRestaurantFoodAvailability = async (req, res) => {
    try {
        const { id, available } = req.body;
        const item = await foodModel.findOneAndUpdate(
            { _id: id, restaurantId: req.auth.id },
            { available },
            { new: true }
        );
        if (!item) {
            return res.json({ success: false, message: "Food item not found for this restaurant" });
        }
        return res.json({ success: true, message: "Availability updated", data: mapFoodWithRating(item) });
    } catch (error) {
        console.log(error);
        return res.json({ success: false, message: "Error" });
    }
};

const updateRestaurantFood = async (req, res) => {
    try {
        const { id, name, description, price, catalog, subCategory, discountPct, tags, available, veg } = req.body;
        const payload = {
            name,
            description,
            price: Number(price),
            catalog,
            subCategory,
            category: catalog,
            discountPct: Number(discountPct || 0),
            tags: tags || "",
            available: Boolean(available),
            veg: Boolean(veg !== false)
        };

        const item = await foodModel.findOneAndUpdate(
            { _id: id, restaurantId: req.auth.id },
            payload,
            { new: true }
        );

        if (!item) {
            return res.json({ success: false, message: "Food item not found for this restaurant" });
        }

        return res.json({ success: true, message: "Food updated", data: mapFoodWithRating(item) });
    } catch (error) {
        console.log(error);
        return res.json({ success: false, message: "Error" });
    }
};

const addFoodReview = async (req, res) => {
    try {
        const foodId = String(req.body?.foodId || "").trim();
        const orderId = String(req.body?.orderId || "").trim();
        const rating = Number(req.body?.rating || 0);
        const comment = String(req.body?.comment || "").trim();
        const userName = String(req.body?.userName || "Guest").trim() || "Guest";
        const userId = String(req.userId || req.auth?.id || req.body?.userId || "").trim();

        if (!foodId) {
            return res.status(400).json({ success: false, message: "foodId is required" });
        }

        if (!orderId) {
            return res.status(400).json({ success: false, message: "orderId is required" });
        }

        if (!userId) {
            return res.status(401).json({ success: false, message: "User authorization required" });
        }

        if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
            return res.status(400).json({ success: false, message: "Rating must be between 1 and 5" });
        }

        const order = await orderModel.findOne({ _id: orderId, userId }).select("items status payment");
        if (!order) {
            return res.status(404).json({ success: false, message: "Order not found" });
        }

        if (!order.payment || ["REJECTED", "CANCELLED"].includes(String(order.status || "").toUpperCase())) {
            return res.status(400).json({ success: false, message: "Only completed paid orders can be reviewed" });
        }

        const orderedFoodIds = Array.isArray(order.items)
            ? order.items.map((item) => String(item?._id || item?.foodId || "").trim()).filter(Boolean)
            : [];

        if (!orderedFoodIds.includes(foodId)) {
            return res.status(400).json({ success: false, message: "This food item is not part of the selected order" });
        }

        const existing = await foodModel.findOne({ _id: foodId, "reviews.userId": userId, "reviews.orderId": orderId }).select("_id");
        if (existing) {
            return res.status(409).json({ success: false, message: "You already reviewed this food item for this order" });
        }

        const updated = await foodModel.findByIdAndUpdate(
            foodId,
            {
                $push: {
                    reviews: {
                        userId,
                        orderId,
                        userName,
                        rating,
                        comment
                    }
                }
            },
            { new: true }
        );

        if (!updated) {
            return res.status(404).json({ success: false, message: "Food item not found" });
        }

        const validRatings = (updated.reviews || [])
            .map((review) => Number(review?.rating || 0))
            .filter((value) => Number.isFinite(value) && value >= 1 && value <= 5);

        const ratingCount = validRatings.length;
        const ratingAvg = ratingCount
            ? Number((validRatings.reduce((sum, value) => sum + value, 0) / ratingCount).toFixed(1))
            : 0;

        updated.ratingAvg = ratingAvg;
        updated.ratingCount = ratingCount;
        await updated.save();

        return res.json({
            success: true,
            message: "Food review added",
            data: {
                foodId,
                rating: ratingAvg,
                reviewCount: ratingCount
            }
        });
    } catch (error) {
        console.log(error);
        return res.status(500).json({ success: false, message: "Error" });
    }
};

const searchFood = async (req, res) => {
    try {
        const query = String(req.query.q || "").trim();
        const requestedCity = normalizeCity(req.query.city || "");

        const findFilter = query
            ? {
                $or: [
                    { name: { $regex: query, $options: "i" } },
                    { description: { $regex: query, $options: "i" } },
                    { category: { $regex: query, $options: "i" } }
                ]
            }
            : {};

        const foods = await foodModel
            .find(findFilter)
            .populate('restaurantId', 'name city address status')
            .select("name description category price image restaurantId")
            .sort({ name: 1 })
            .limit(100)
            .lean();

        const data = foods
            .filter((food) => {
                const restaurant = food.restaurantId;
                if (!restaurant || restaurant.status !== 'ACTIVE') return false;
                if (!requestedCity) return true;
                const restaurantCity = normalizeCity(restaurant.city || restaurant.address?.city || restaurant.address?.district || "");
                return restaurantCity === requestedCity;
            })
            .map(mapFoodWithRating)
            .map((food) => ({
                _id: food._id,
                name: food.name,
                description: food.description,
                category: food.category,
                price: food.price,
                image: food.image,
                restaurantName: food.restaurantId?.name || 'Unknown Restaurant'
            }));

        res.json({ success: true, data });
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: "Error searching food items" });
    }
};

const getRecommendations = async (req, res) => {
    try {
        const userId = req.userId || req.auth?.id || req.body?.userId;
        if (!userId) {
            return res.status(401).json({ success: false, message: "User authorization required for recommendations" });
        }

        const orders = await orderModel.find({ userId });
        let recommendedFoods = [];
        
        if (orders.length > 0) {
            const itemCounts = {};
            orders.forEach(order => {
                const items = Array.isArray(order.items) ? order.items : [];
                items.forEach(item => {
                    const id = String(item._id || item.id || "");
                    if (id) {
                        itemCounts[id] = (itemCounts[id] || 0) + 1;
                    }
                });
            });

            const sortedIds = Object.keys(itemCounts).sort((a, b) => itemCounts[b] - itemCounts[a]).slice(0, 5);
            if (sortedIds.length > 0) {
                const rawFoods = await foodModel.find({ _id: { $in: sortedIds } }).lean();
                // Ensure recommended foods are accessible and map their ratings
                recommendedFoods = rawFoods.map(mapFoodWithRating);
            }
        }
        
        // Fallback or fill out if there are less than 5 recommendations based on frequency
        if (recommendedFoods.length < 5) {
            const existingIds = recommendedFoods.map(f => String(f._id));
            const fillCount = 5 - recommendedFoods.length;
            
            const rawExtraFoods = await foodModel.find({ _id: { $nin: existingIds }, available: true })
                .sort({ ratingAvg: -1, ratingCount: -1 })
                .limit(fillCount)
                .lean();
            
            const extraFoods = rawExtraFoods.map(mapFoodWithRating);
            recommendedFoods = [...recommendedFoods, ...extraFoods];
        }
        
        const data = recommendedFoods.map((food) => ({
             _id: food._id,
             name: food.name,
             description: food.description,
             category: food.category,
             price: food.price,
             image: food.image,
             rating: food.rating,
             restaurantName: food.restaurantId?.name || 'Unknown Restaurant'
        }));

        res.json({ success: true, data });
    } catch (error) {
        console.error("Error fetching recommendations: ", error);
        res.json({ success: false, message: "Error fetching recommendations" });
    }
};

export {
    listFood,
    listRestaurantFood,
    addFood,
    removeFood,
    removeRestaurantFood,
    updateFoodAvailability,
    updateRestaurantFoodAvailability,
    updateRestaurantFood,
    addFoodReview,
    searchFood,
    getRecommendations
};
