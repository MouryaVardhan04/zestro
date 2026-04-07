import express from "express";
import {
	getMyRestaurantProfile,
	updateMyRestaurantProfile,
	listRestaurantChat,
	sendRestaurantChatMessage,
	listPublicRestaurants,
	searchRestaurants,
	addPublicRestaurantReview,
	listRestaurantReviews,
	replyRestaurantReview,
	reportRestaurantReview,
	listRestaurantComplaints,
	replyRestaurantComplaint,
	listNearbyDeliveryPartnersForRestaurant,
	assignPartnerToOrderFromRestaurant,
	getRestaurantAnalytics
} from "../controllers/restaurantController.js";
import { requireRestaurant } from "../middleware/access.js";
import {
	listRestaurantDiningBookings,
	addRestaurantDiningBooking,
	updateRestaurantDiningBooking,
	removeRestaurantDiningBooking
} from "../controllers/diningController.js";
import {
	listRestaurantCoupons,
	listPublicCoupons,
	createRestaurantCoupon,
	updateRestaurantCoupon,
	removeRestaurantCoupon
} from "../controllers/couponController.js";
import {
	listRestaurantInventory,
	createRestaurantInventoryItem,
	updateRestaurantInventoryItem,
	removeRestaurantInventoryItem,
	syncRestaurantInventoryCatalog
} from "../controllers/inventoryController.js";
import authMiddleware from "../middleware/auth.js";

const restaurantRouter = express.Router();

restaurantRouter.get("/analytics", requireRestaurant, getRestaurantAnalytics);

restaurantRouter.get("/public/list", listPublicRestaurants);
restaurantRouter.get("/public/search", searchRestaurants);
restaurantRouter.get("/public/offers", listPublicCoupons);
restaurantRouter.post("/public/:id/reviews", authMiddleware, addPublicRestaurantReview);

restaurantRouter.get("/me", requireRestaurant, getMyRestaurantProfile);
restaurantRouter.put("/me", requireRestaurant, updateMyRestaurantProfile);
restaurantRouter.get("/chat", requireRestaurant, listRestaurantChat);
restaurantRouter.post("/chat", requireRestaurant, sendRestaurantChatMessage);
restaurantRouter.get("/complaints", requireRestaurant, listRestaurantComplaints);
restaurantRouter.post("/complaints/:id/reply", requireRestaurant, replyRestaurantComplaint);
restaurantRouter.get("/complaint", requireRestaurant, listRestaurantComplaints);
restaurantRouter.post("/complaint/:id/reply", requireRestaurant, replyRestaurantComplaint);
restaurantRouter.get("/omplaints", requireRestaurant, listRestaurantComplaints);
restaurantRouter.get("/omplaint", requireRestaurant, listRestaurantComplaints);
restaurantRouter.post("/omplaints/:id/reply", requireRestaurant, replyRestaurantComplaint);
restaurantRouter.post("/omplaint/:id/reply", requireRestaurant, replyRestaurantComplaint);
restaurantRouter.get("/reviews", requireRestaurant, listRestaurantReviews);
restaurantRouter.post("/reviews/:id/reply", requireRestaurant, replyRestaurantReview);
restaurantRouter.post("/reviews/:id/report", requireRestaurant, reportRestaurantReview);
restaurantRouter.get("/dining/list", requireRestaurant, listRestaurantDiningBookings);
restaurantRouter.post("/dining/add", requireRestaurant, addRestaurantDiningBooking);
restaurantRouter.put("/dining/:id", requireRestaurant, updateRestaurantDiningBooking);
restaurantRouter.delete("/dining/:id", requireRestaurant, removeRestaurantDiningBooking);
restaurantRouter.get("/offers", requireRestaurant, listRestaurantCoupons);
restaurantRouter.post("/offers", requireRestaurant, createRestaurantCoupon);
restaurantRouter.put("/offers/:id", requireRestaurant, updateRestaurantCoupon);
restaurantRouter.delete("/offers/:id", requireRestaurant, removeRestaurantCoupon);
restaurantRouter.get("/inventory", requireRestaurant, listRestaurantInventory);
restaurantRouter.post("/inventory/catalog/sync", requireRestaurant, syncRestaurantInventoryCatalog);
restaurantRouter.post("/inventory", requireRestaurant, createRestaurantInventoryItem);
restaurantRouter.put("/inventory/:id", requireRestaurant, updateRestaurantInventoryItem);
restaurantRouter.delete("/inventory/:id", requireRestaurant, removeRestaurantInventoryItem);

restaurantRouter.get("/delivery-partners", requireRestaurant, listNearbyDeliveryPartnersForRestaurant);
restaurantRouter.post("/orders/:id/assign-partner", requireRestaurant, assignPartnerToOrderFromRestaurant);

export default restaurantRouter;
