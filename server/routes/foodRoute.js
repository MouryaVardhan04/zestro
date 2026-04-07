import express from 'express';
import {
    addFood,
    addFoodReview,
    listFood,
    listRestaurantFood,
    removeFood,
    removeRestaurantFood,
    updateFoodAvailability,
    updateRestaurantFoodAvailability,
    updateRestaurantFood,
    searchFood,
    getRecommendations
} from '../controllers/foodController.js';
import multer from 'multer';
import { requireRestaurant } from '../middleware/access.js';
import authMiddleware from '../middleware/auth.js';
const foodRouter = express.Router();

//Image Storage Engine (Saving Image to uploads folder & rename it)

const storage = multer.diskStorage({
    destination: 'uploads',
    filename: (req, file, cb) => {
        return cb(null,`${Date.now()}${file.originalname}`);
    }
})

const upload = multer({ storage: storage})

foodRouter.get("/list",listFood);
foodRouter.get("/search", searchFood);
foodRouter.get("/recommendations", authMiddleware, getRecommendations);
foodRouter.post("/review", authMiddleware, addFoodReview);
foodRouter.post("/add",upload.single('image'),addFood);
foodRouter.post("/remove",removeFood);
foodRouter.post("/update-availability", updateFoodAvailability);

foodRouter.get("/restaurant/list", requireRestaurant, listRestaurantFood);
foodRouter.post("/restaurant/add", requireRestaurant, upload.single('image'), addFood);
foodRouter.post("/restaurant/remove", requireRestaurant, removeRestaurantFood);
foodRouter.post("/restaurant/update-availability", requireRestaurant, updateRestaurantFoodAvailability);
foodRouter.post("/restaurant/update", requireRestaurant, updateRestaurantFood);

export default foodRouter;