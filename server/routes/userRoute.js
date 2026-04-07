import express from 'express';
import multer from 'multer';
import {
	getUserProfile,
	getUserSupportTicketMessages,
	listUserNotifications,
	listUserSupportTickets,
	loginAdmin,
	loginRestaurant,
	loginUser,
	markUserNotificationsRead,
	registerRestaurant,
	registerUser,
	sendUserSupportTicketMessage,
	updateUserAddresses
} from '../controllers/userController.js';
import authMiddleware from '../middleware/auth.js';
const userRouter = express.Router();

const storage = multer.diskStorage({
	destination: 'uploads',
	filename: (req, file, cb) => {
		return cb(null, `${Date.now()}${file.originalname}`);
	}
})

const upload = multer({ storage })

userRouter.post("/register",registerUser);
userRouter.post("/login",loginUser);
userRouter.post("/admin/login",loginAdmin);
userRouter.post("/restaurant/register", upload.single('image'), registerRestaurant);
userRouter.post("/restaurant/login", loginRestaurant);
userRouter.get("/profile", authMiddleware, getUserProfile);
userRouter.put("/addresses", authMiddleware, updateUserAddresses);
userRouter.get("/notifications", authMiddleware, listUserNotifications);
userRouter.patch("/notifications/read", authMiddleware, markUserNotificationsRead);
userRouter.get("/support/tickets", authMiddleware, listUserSupportTickets);
userRouter.get("/support/:id/messages", authMiddleware, getUserSupportTicketMessages);
userRouter.post("/support/:id/message", authMiddleware, sendUserSupportTicketMessage);

export default userRouter;