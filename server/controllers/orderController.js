import orderModel from "../models/orderModel.js";
import userModel from "../models/userModel.js"
import couponModel from "../models/couponModel.js";
import complaintModel from "../models/complaintModel.js";
import restaurantModel from "../models/restaurantModel.js";
import deliveryPartnerModel from "../models/deliveryPartnerModel.js";
import { assignPartnerToOrder, getRestaurantIdFromItems } from "../utils/deliveryAssignment.js";
import Stripe from "stripe";
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

//config variables
const currency = "inr";
const deliveryCharge = 50;
const frontend_URL = process.env.FRONTEND_URL || 'http://localhost:5173';

const isCouponTimeValid = (coupon) => {
    const now = new Date();
    const startDate = coupon?.validity?.startDate ? new Date(coupon.validity.startDate) : null;
    const endDate = coupon?.validity?.endDate ? new Date(coupon.validity.endDate) : null;

    if (startDate && startDate > now) return false;
    if (endDate && endDate < now) return false;
    return true;
}

const getUserCouponUsageCount = async (userId, couponCode) => {
    if (!userId || !couponCode) return 0;
    return orderModel.countDocuments({
        userId: String(userId),
        appliedCouponCode: String(couponCode).toUpperCase(),
        payment: true,
        status: { $nin: ["REJECTED", "CANCELLED"] }
    });
}

const validateCouponForUser = async ({ userId, couponCode }) => {
    const code = String(couponCode || '').trim().toUpperCase();
    if (!code) return { valid: true, coupon: null };

    const coupon = await couponModel.findOne({
        code,
        "status.isDeleted": false,
        "status.isActive": true
    });

    if (!coupon) {
        return { valid: false, message: "Coupon not found or inactive" };
    }

    if (!isCouponTimeValid(coupon)) {
        return { valid: false, message: "Coupon expired or not active yet" };
    }

    const totalLimit = Number(coupon?.usage?.totalLimit || 0);
    const usedCount = Number(coupon?.usage?.usedCount || 0);
    if (totalLimit > 0 && usedCount >= totalLimit) {
        return { valid: false, message: "Coupon usage limit reached" };
    }

    const perUserLimit = Number(coupon?.usage?.perUserLimit || 0);
    if (perUserLimit > 0) {
        const userUsedCount = await getUserCouponUsageCount(userId, code);
        if (userUsedCount >= perUserLimit) {
            return { valid: false, message: "Coupon per-user limit reached" };
        }
    }

    return { valid: true, coupon, code };
}

const incrementCouponUsage = async (couponId) => {
    if (!couponId) return;
    await couponModel.findByIdAndUpdate(couponId, {
        $inc: { "usage.usedCount": 1 },
        $set: { "metadata.updatedAt": new Date() }
    });
}

// Placing User Order for Frontend using stripe
const placeOrder = async (req, res) => {

    try {
        const couponCode = String(req.body?.appliedCouponCode || '').trim().toUpperCase();
        const couponValidation = await validateCouponForUser({ userId: req.body.userId, couponCode });
        if (!couponValidation.valid) {
            return res.status(400).json({ success: false, message: couponValidation.message });
        }

        const newOrder = new orderModel({
            userId: req.body.userId,
            restaurantId: getRestaurantIdFromItems(req.body.items),
            items: req.body.items,
            amount: req.body.amount,
            address: req.body.address,
            discountAmount: Number(req.body?.discountAmount || 0),
            appliedCouponCode: couponCode,
            specialInstructions: String(req.body?.specialInstructions || '').trim()
        })
        await newOrder.save();
        await userModel.findByIdAndUpdate(req.body.userId, { cartData: {} });

        const line_items = req.body.items.map((item) => ({
            price_data: {
                currency: currency,
                product_data: {
                    name: item.name
                },
                unit_amount: item.price * 100 
            },
            quantity: item.quantity
        }))

        line_items.push({
            price_data: {
                currency: currency,
                product_data: {
                    name: "Delivery Charge"
                },
                unit_amount: deliveryCharge * 100
            },
            quantity: 1
        })

        const session = await stripe.checkout.sessions.create({
            success_url: `${frontend_URL}/verify?success=true&orderId=${newOrder._id}`,
            cancel_url: `${frontend_URL}/verify?success=false&orderId=${newOrder._id}`,
            line_items: line_items,
            mode: 'payment',
        });

        res.json({ success: true, session_url: session.url });

    } catch (error) {
        console.log(error);
        res.json({ success: false, message: "Error" })
    }
}

// Placing User Order for Frontend using stripe
const placeOrderCod = async (req, res) => {

    try {
        const couponCode = String(req.body?.appliedCouponCode || '').trim().toUpperCase();
        const couponValidation = await validateCouponForUser({ userId: req.body.userId, couponCode });
        if (!couponValidation.valid) {
            return res.status(400).json({ success: false, message: couponValidation.message });
        }

        const newOrder = new orderModel({
            userId: req.body.userId,
            restaurantId: getRestaurantIdFromItems(req.body.items),
            items: req.body.items,
            amount: req.body.amount,
            address: req.body.address,
            discountAmount: Number(req.body?.discountAmount || 0),
            appliedCouponCode: couponCode,
            specialInstructions: String(req.body?.specialInstructions || '').trim()
        })
        await newOrder.save();
        await userModel.findByIdAndUpdate(req.body.userId, { cartData: {} });

        if (couponValidation?.coupon?._id) {
            await incrementCouponUsage(couponValidation.coupon._id);
        }

        res.json({ success: true, message: "Order Placed" });

    } catch (error) {
        console.log(error);
        res.json({ success: false, message: "Error" })
    }
}

// Listing Order for Admin panel
const listOrders = async (req, res) => {
    try {
        const orders = await orderModel.find({}).lean();
        const partnerIds = orders.map((o) => o.partnerId).filter(Boolean);
        const partners = partnerIds.length
            ? await deliveryPartnerModel.find({ _id: { $in: partnerIds } }).lean()
            : [];
        const partnerMap = new Map(partners.map((p) => [String(p._id), p]));
        const data = orders.map((order) => {
            const partner = order.partnerId ? partnerMap.get(String(order.partnerId)) : null;
            return {
                ...order,
                partner: partner
                    ? {
                        id: partner._id,
                        name: partner.name,
                        phone: partner.phone,
                        vehicleType: partner.vehicleType
                    }
                    : null
            };
        });
        res.json({ success: true, data })
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: "Error" })
    }
}

// User Orders for Frontend
const userOrders = async (req, res) => {
    try {
        const orders = await orderModel.find({ userId: req.body.userId }).lean();
        const partnerIds = orders.map((o) => o.partnerId).filter(Boolean);
        const partners = partnerIds.length
            ? await deliveryPartnerModel.find({ _id: { $in: partnerIds } }).lean()
            : [];
        const partnerMap = new Map(partners.map((p) => [String(p._id), p]));
        const data = orders.map((order) => {
            const partner = order.partnerId ? partnerMap.get(String(order.partnerId)) : null;
            return {
                ...order,
                partner: partner
                    ? {
                        id: partner._id,
                        name: partner.name,
                        phone: partner.phone,
                        vehicleType: partner.vehicleType,
                        vehicleNumber: partner.vehicleNumber,
                        profileImage: partner.profileImage,
                        rating: Number(partner.rating || 0).toFixed(1)
                    }
                    : null
            };
        });
        res.json({ success: true, data })
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: "Error" })
    }
}

const getPartnerOrderRequest = async (req, res) => {
    try {
        const partnerId = String(req.auth?.id || "");
        const orderId = String(req.params?.orderId || "").trim();

        if (!partnerId || !orderId) {
            return res.status(400).json({ success: false, message: "Order id is required" });
        }

        const order = await orderModel.findOne({ _id: orderId, partnerId }).lean();
        if (!order) {
            return res.status(404).json({ success: false, message: "Order not found" });
        }

        if (String(order.assignmentStatus || "").toUpperCase() !== "ASSIGNED") {
            return res.status(409).json({ success: false, message: "Order is not awaiting acceptance" });
        }

        const restaurant = order.restaurantId
            ? await restaurantModel.findById(order.restaurantId).select("name phone address").lean()
            : null;

        const amount = Number(order.amount || 0);
        const deliveryEarnings = Number(Math.max(20, amount * 0.15).toFixed(2));

        return res.json({
            success: true,
            data: {
                orderId: String(order._id || ""),
            amount,
            deliveryEarnings,
                items: Array.isArray(order.items) ? order.items : [],
                address: order.address || {},
                restaurant: restaurant
                    ? {
                        id: restaurant._id,
                        name: restaurant.name,
                        phone: restaurant.phone,
                        address: restaurant.address
                    }
                    : null
            }
        });
    } catch (error) {
        console.log(error);
        return res.status(500).json({ success: false, message: "Error" });
    }
};

const updateStatus = async (req, res) => {
    console.log(req.body);
    try {
        const nextStatus = String(req.body?.status || '').trim();
        const reason = String(req.body?.reason || '').trim();

        await orderModel.findByIdAndUpdate(req.body.orderId, {
            status: nextStatus,
            statusReason: reason
        });

        let assignmentResult = null;
        if (nextStatus.toUpperCase() === 'READY') {
            assignmentResult = await assignPartnerToOrder({ orderId: req.body.orderId });
        }
        res.json({ success: true, message: "Status Updated", assignment: assignmentResult })
    } catch (error) {
        res.json({ success: false, message: "Error" })
    }

}

const updatePrepTime = async (req, res) => {
    try {
        const orderId = String(req.body?.orderId || '').trim();
        const prepTimeMins = Number(req.body?.prepTimeMins || 0);

        if (!orderId) {
            return res.status(400).json({ success: false, message: "orderId is required" });
        }

        if (!Number.isFinite(prepTimeMins) || prepTimeMins <= 0) {
            return res.status(400).json({ success: false, message: "Valid prep time is required" });
        }

        const updated = await orderModel.findByIdAndUpdate(
            orderId,
            {
                prepTimeMins: Math.round(prepTimeMins),
                prepTimeSetAt: new Date()
            },
            { new: true }
        );

        if (!updated) {
            return res.status(404).json({ success: false, message: "Order not found" });
        }

        return res.json({ success: true, message: "Preparation time updated", data: updated });
    } catch (error) {
        console.log(error);
        if (error?.code === 11000) {
            return res.status(409).json({ success: false, message: "You already raised a complaint for this order" });
        }
        return res.status(500).json({ success: false, message: "Error" });
    }
}

const verifyOrder = async (req, res) => {
    const { orderId, success } = req.body;
    try {
        if (success === "true") {
            const order = await orderModel.findById(orderId);
            if (!order) {
                return res.status(404).json({ success: false, message: "Order not found" })
            }

            if (!order.payment && order.appliedCouponCode) {
                const couponValidation = await validateCouponForUser({
                    userId: order.userId,
                    couponCode: order.appliedCouponCode
                });

                if (!couponValidation.valid) {
                    return res.status(400).json({ success: false, message: couponValidation.message })
                }

                if (couponValidation?.coupon?._id) {
                    await incrementCouponUsage(couponValidation.coupon._id);
                }
            }

            await orderModel.findByIdAndUpdate(orderId, { payment: true });
            await assignPartnerToOrder({ orderId });
            res.json({ success: true, message: "Paid" })
        }
        else {
            const order = await orderModel.findById(orderId).lean();
            if (order?.partnerId) {
                await deliveryPartnerModel.findByIdAndUpdate(order.partnerId, {
                    $set: { isAvailable: true, currentOrderId: null }
                });
            }
            await orderModel.findByIdAndDelete(orderId)
            res.json({ success: false, message: "Not Paid" })
        }
    } catch (error) {
        res.json({ success: false, message: "Not  Verified" })
    }

}

const createOrderComplaint = async (req, res) => {
    try {
        const orderId = String(req.body?.orderId || '').trim();
        const requesterUserId = String(req.userId || req.auth?.id || req.body?.userId || '').trim();
        const category = String(req.body?.category || '').trim().toUpperCase();
        const message = String(req.body?.message || '').trim();
        const allowedCategories = ["DELIVERY_LATE", "HOSPITALITY", "FOOD_QUALITY", "ISSUE_REFUND", "OTHER"];

        if (!orderId) {
            return res.status(400).json({ success: false, message: "orderId is required" });
        }

        if (!allowedCategories.includes(category)) {
            return res.status(400).json({ success: false, message: "Invalid complaint category" });
        }

        if (!requesterUserId) {
            return res.status(401).json({ success: false, message: "User authorization required" });
        }

        if (category === "ISSUE_REFUND" && !req.file?.filename) {
            return res.status(400).json({ success: false, message: "Food image is required for refund issue" });
        }

        const order = await orderModel.findOne({ _id: orderId, userId: requesterUserId });
        if (!order) {
            return res.status(404).json({ success: false, message: "Order not found" });
        }

        const existingComplaint = await complaintModel.findOne({ orderId, userId: requesterUserId }).select("_id");
        if (existingComplaint) {
            return res.status(409).json({ success: false, message: "You already raised a complaint for this order" });
        }

        const firstItem = Array.isArray(order.items) ? order.items.find((item) => item?.restaurantId) : null;
        const restaurantId = String(firstItem?.restaurantId || '').trim();
        const target = category === "ISSUE_REFUND" ? "ADMIN" : "RESTAURANT";

        const complaint = await complaintModel.create({
            orderId,
            userId: requesterUserId,
            restaurantId,
            target,
            category,
            message,
            image: String(req.file?.filename || ''),
            status: "OPEN",
            supportMessages: message
                ? [{
                    senderType: "user",
                    senderId: requesterUserId,
                    senderName: String(req.body?.userName || "Customer").trim() || "Customer",
                    message,
                    channel: "SUPPORT",
                    createdAt: new Date()
                }]
                : []
        });

        if (target === "RESTAURANT" && restaurantId) {
            const note = [
                `Complaint from customer`,
                `Category: ${category.replaceAll('_', ' ')}`,
                message ? `Message: ${message}` : ''
            ].filter(Boolean).join(' • ');

            await restaurantModel.findByIdAndUpdate(restaurantId, {
                $push: {
                    adminMessages: {
                        message: note,
                        sentAt: new Date(),
                        sentBy: "Customer",
                        senderType: "user",
                        messageType: req.file?.filename ? "image" : "text",
                        mediaUrl: req.file?.filename ? `/images/${req.file.filename}` : ""
                    }
                }
            });
        }

        return res.status(201).json({ success: true, message: "Complaint submitted", data: complaint });
    } catch (error) {
        console.log(error);
        return res.status(500).json({ success: false, message: "Error" });
    }
}

const sendSupportMessage = async (req, res) => {
    try {
        const orderId = String(req.body?.orderId || '').trim();
        const requesterUserId = String(req.userId || req.auth?.id || req.body?.userId || '').trim();
        const message = String(req.body?.message || '').trim();

        if (!orderId) {
            return res.status(400).json({ success: false, message: "orderId is required" });
        }

        if (!requesterUserId) {
            return res.status(401).json({ success: false, message: "User authorization required" });
        }

        if (!message) {
            return res.status(400).json({ success: false, message: "message is required" });
        }

        const complaint = await complaintModel.findOne({ orderId, userId: requesterUserId });
        if (!complaint) {
            return res.status(404).json({ success: false, message: "Complaint not found for this order" });
        }

        complaint.supportMessages.push({
            senderType: "user",
            senderId: requesterUserId,
            senderName: String(req.body?.userName || "Customer").trim() || "Customer",
            message,
            channel: "SUPPORT",
            createdAt: new Date()
        });

        if (String(complaint.status || '').toUpperCase() === 'CLOSED') {
            complaint.status = 'IN_PROGRESS';
        }

        await complaint.save();
        return res.json({ success: true, message: "Support message sent", data: complaint });
    } catch (error) {
        console.log(error);
        return res.status(500).json({ success: false, message: "Error" });
    }
}

export { placeOrder, listOrders, userOrders, updateStatus, updatePrepTime, verifyOrder, placeOrderCod, createOrderComplaint, sendSupportMessage, getPartnerOrderRequest }