import express from 'express';
import authMiddleware from '../middleware/auth.js';
import { listOrders, placeOrder, updateStatus, updatePrepTime, userOrders, verifyOrder, placeOrderCod, createOrderComplaint, sendSupportMessage, getPartnerOrderRequest } from '../controllers/orderController.js';
import { updateOrderStatusByPartner } from '../controllers/partnerController.js';
import { requireDeliveryPartner } from '../middleware/access.js';
import multer from 'multer';

const orderRouter = express.Router();

const storage = multer.diskStorage({
	destination: 'uploads',
	filename: (req, file, cb) => cb(null, `${Date.now()}-${file.originalname}`)
});

const upload = multer({ storage });

orderRouter.get("/list",listOrders);
orderRouter.post("/userorders",authMiddleware,userOrders);
orderRouter.post("/place",authMiddleware,placeOrder);
orderRouter.post("/status",updateStatus);
orderRouter.patch("/update-status", requireDeliveryPartner, updateOrderStatusByPartner);
orderRouter.get("/partner-request/:orderId", requireDeliveryPartner, getPartnerOrderRequest);
orderRouter.post("/prep-time",updatePrepTime);
orderRouter.post("/verify",verifyOrder);
orderRouter.post("/placecod",authMiddleware,placeOrderCod);
orderRouter.post("/complaint",authMiddleware,upload.single('image'),createOrderComplaint);
orderRouter.post("/complaint/message",authMiddleware,sendSupportMessage);

export default orderRouter;