import express from "express";
import authMiddleware from "../middleware/auth.js";
import { requireDeliveryPartner } from "../middleware/access.js";
import {
  registerPartner,
  loginPartner,
  togglePartnerStatus,
  getPartnerOrders,
  getPartnerEarnings,
  rateDeliveryPartner,
  listNearbyRestaurantsForPartner
} from "../controllers/partnerController.js";

const partnerRouter = express.Router();

partnerRouter.post("/register", registerPartner);
partnerRouter.post("/login", loginPartner);
partnerRouter.patch("/toggle-status", requireDeliveryPartner, togglePartnerStatus);
partnerRouter.get("/orders", requireDeliveryPartner, getPartnerOrders);
partnerRouter.get("/earnings", requireDeliveryPartner, getPartnerEarnings);
partnerRouter.get("/restaurants", requireDeliveryPartner, listNearbyRestaurantsForPartner);
partnerRouter.post("/rating", authMiddleware, rateDeliveryPartner);

export default partnerRouter;
