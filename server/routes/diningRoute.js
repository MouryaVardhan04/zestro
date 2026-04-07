import express from "express";
import {
  listRestaurantDiningBookings,
  addRestaurantDiningBooking,
  updateRestaurantDiningBooking,
  removeRestaurantDiningBooking
} from "../controllers/diningController.js";
import { requireRestaurant } from "../middleware/access.js";

const diningRouter = express.Router();

diningRouter.get("/restaurant/list", requireRestaurant, listRestaurantDiningBookings);
diningRouter.post("/restaurant/add", requireRestaurant, addRestaurantDiningBooking);
diningRouter.put("/restaurant/:id", requireRestaurant, updateRestaurantDiningBooking);
diningRouter.delete("/restaurant/:id", requireRestaurant, removeRestaurantDiningBooking);

export default diningRouter;
