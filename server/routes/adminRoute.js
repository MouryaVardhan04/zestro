import express from "express";
import {
	listOrderComplaints,
	reviewOrderComplaint,
	listAllReviews,
	removeReview,
	listSupportDeskTickets,
	listSupportTicketMessages,
	replySupportTicketToUser,
	forwardSupportTicketToRestaurant,
	listReviewRestaurants,
	listRestaurantReviewDetailsForAdmin,
	listRestaurantMenuWithRatingsForAdmin,
	listFoodReviewDetailsForAdmin,
	forwardReviewToRestaurant,
	listRestaurants,
	updateRestaurantApproval,
	updateRestaurantStatus,
	notifyRestaurant,
	listInventoryCatalog,
	createInventoryCatalogItem,
	updateInventoryCatalogItem,
	removeInventoryCatalogItem,
	syncInventoryCatalog,
	getAdminAnalytics
} from "../controllers/adminController.js";
import {
	listDeliveryPartnersForAdmin,
	setDeliveryPartnerActiveState,
	getDeliveryEarningsReportForAdmin
} from "../controllers/partnerController.js";
import { getAdminSettings, updateAdminSettings } from "../controllers/settingsController.js";
import { listAuditLogs } from "../controllers/auditController.js";
import { requireAdmin } from "../middleware/access.js";

const adminRouter = express.Router();

adminRouter.get("/analytics", requireAdmin, getAdminAnalytics);
adminRouter.get("/restaurants", requireAdmin, listRestaurants);
adminRouter.get("/complaints", requireAdmin, listOrderComplaints);
adminRouter.get("/reviews", requireAdmin, listAllReviews);
adminRouter.get("/reviews/restaurants", requireAdmin, listReviewRestaurants);
adminRouter.get("/reviews/restaurants/:id", requireAdmin, listRestaurantReviewDetailsForAdmin);
adminRouter.get("/reviews/restaurants/:id/menu", requireAdmin, listRestaurantMenuWithRatingsForAdmin);
adminRouter.get("/reviews/foods/:id", requireAdmin, listFoodReviewDetailsForAdmin);
adminRouter.post("/reviews/forward", requireAdmin, forwardReviewToRestaurant);
adminRouter.delete("/reviews/:id", requireAdmin, removeReview);
adminRouter.get("/support", requireAdmin, listSupportDeskTickets);
adminRouter.get("/support/:id/messages", requireAdmin, listSupportTicketMessages);
adminRouter.post("/support/:id/reply", requireAdmin, replySupportTicketToUser);
adminRouter.post("/support/:id/forward", requireAdmin, forwardSupportTicketToRestaurant);
adminRouter.patch("/complaints/:id/review", requireAdmin, reviewOrderComplaint);
adminRouter.patch("/restaurants/:id/approval", requireAdmin, updateRestaurantApproval);
adminRouter.patch("/restaurants/:id/status", requireAdmin, updateRestaurantStatus);
adminRouter.post("/restaurants/:id/notify", requireAdmin, notifyRestaurant);
adminRouter.get("/inventory-catalog", requireAdmin, listInventoryCatalog);
adminRouter.post("/inventory-catalog", requireAdmin, createInventoryCatalogItem);
adminRouter.put("/inventory-catalog/:id", requireAdmin, updateInventoryCatalogItem);
adminRouter.delete("/inventory-catalog/:id", requireAdmin, removeInventoryCatalogItem);
adminRouter.post("/inventory-catalog/sync", requireAdmin, syncInventoryCatalog);
adminRouter.get("/delivery-partners", requireAdmin, listDeliveryPartnersForAdmin);
adminRouter.patch("/delivery-partners/:id/active", requireAdmin, setDeliveryPartnerActiveState);
adminRouter.get("/delivery-earnings/report", requireAdmin, getDeliveryEarningsReportForAdmin);
adminRouter.get("/settings", requireAdmin, getAdminSettings);
adminRouter.put("/settings", requireAdmin, updateAdminSettings);
adminRouter.get("/audit-logs", requireAdmin, listAuditLogs);

export default adminRouter;
