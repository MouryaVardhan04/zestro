import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import validator from "validator";
import mongoose from "mongoose";
import deliveryPartnerModel from "../models/deliveryPartnerModel.js";
import restaurantModel from "../models/restaurantModel.js";
import orderModel from "../models/orderModel.js";
import earningModel from "../models/earningModel.js";
import ratingModel from "../models/ratingModel.js";
import { assignPartnerToOrder } from "../utils/deliveryAssignment.js";
import userModel from "../models/userModel.js";
import { getIO } from "../utils/socket.js";

const createPartnerToken = (id) =>
  jwt.sign(
    { id: String(id), role: "delivery_partner", type: "delivery_partner" },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );

const toPartnerPayload = (partner) => ({
  id: String(partner?._id || ""),
  name: String(partner?.name || ""),
  email: String(partner?.email || ""),
  phone: String(partner?.phone || ""),
  role: "delivery_partner",
  vehicleType: String(partner?.vehicleType || "bike"),
  vehicleNumber: String(partner?.vehicleNumber || ""),
  aadhaarNumber: String(partner?.aadhaarNumber || ""),
  licenseNumber: String(partner?.licenseNumber || ""),
  profileImage: String(partner?.profileImage || ""),
  licenseImage: String(partner?.licenseImage || ""),
  city: String(partner?.city || ""),
  address: partner?.address || {},
  bankDetails: partner?.bankDetails || {},
  isVerified: Boolean(partner?.isVerified),
  isOnline: Boolean(partner?.isOnline),
  isAvailable: Boolean(partner?.isAvailable),
  totalDeliveries: Number(partner?.totalDeliveries || 0),
  totalEarnings: Number(partner?.totalEarnings || 0),
  rating: Number(partner?.rating || 0),
  ratingCount: Number(partner?.ratingCount || 0)
});

const normalizeVehicleType = (value) => {
  const normalized = String(value || "bike").trim().toLowerCase();
  if (["bike", "scooter", "bicycle", "car", "other"].includes(normalized)) return normalized;
  return "bike";
};

const normalizeCity = (value = "") => String(value || "").trim().toLowerCase();

const formatRestaurantAddress = (address) => {
  if (!address) return "";
  if (typeof address === "string") return address;
  const { housePlotNumber, street, district, city, state, pincode } = address;
  return [housePlotNumber, street, district || city, state, pincode].filter(Boolean).join(", ");
};

const calculateDeliveryEarning = (orderAmount) => {
  const amount = Number(orderAmount || 0);
  const base = amount * 0.15;
  return Number(Math.max(20, base).toFixed(2));
};

const refreshPartnerRatingStats = async (partnerId) => {
  const [stats] = await ratingModel.aggregate([
    { $match: { partnerId: new mongoose.Types.ObjectId(partnerId) } },
    {
      $group: {
        _id: "$partnerId",
        avg: { $avg: "$score" },
        count: { $sum: 1 }
      }
    }
  ]);

  const avg = Number(stats?.avg || 0);
  const count = Number(stats?.count || 0);

  await deliveryPartnerModel.findByIdAndUpdate(partnerId, {
    $set: {
      rating: Number(avg.toFixed(2)),
      ratingCount: count
    }
  });
};

const registerPartner = async (req, res) => {
  try {
    const {
      name,
      email,
      phone,
      password,
      vehicleType,
      vehicleNumber,
      aadhaarNumber,
      licenseNumber,
      profileImage,
      licenseImage,
      bankDetails,
      address
    } = req.body;

    const normalizedName = String(name || "").trim();
    const normalizedEmail = String(email || "").trim().toLowerCase();
    const normalizedPhone = String(phone || "").trim();

    if (!normalizedName || !normalizedPhone || !password) {
      return res.status(400).json({ success: false, message: "name, phone and password are required" });
    }

    if (normalizedEmail && !validator.isEmail(normalizedEmail)) {
      return res.status(400).json({ success: false, message: "Please enter a valid email" });
    }

    if (!validator.isMobilePhone(normalizedPhone, "any")) {
      return res.status(400).json({ success: false, message: "Please enter a valid phone number" });
    }

    if (String(password).length < 8) {
      return res.status(400).json({ success: false, message: "Password must be at least 8 characters" });
    }

    const exists = await deliveryPartnerModel.findOne({
      $or: [{ phone: normalizedPhone }, ...(normalizedEmail ? [{ email: normalizedEmail }] : [])]
    });

    if (exists) {
      return res.status(409).json({ success: false, message: "Partner with phone/email already exists" });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(String(password), salt);

    const partnerCity = String(address?.city || address?.district || "").trim().toLowerCase();

    const partner = await deliveryPartnerModel.create({
      name: normalizedName,
      email: normalizedEmail,
      phone: normalizedPhone,
      password: hashedPassword,
      vehicleType: normalizeVehicleType(vehicleType),
      vehicleNumber: String(vehicleNumber || "").trim().toUpperCase(),
      aadhaarNumber: String(aadhaarNumber || "").trim(),
      licenseNumber: String(licenseNumber || "").trim(),
      profileImage: String(profileImage || "").trim(),
      licenseImage: String(licenseImage || "").trim(),
      city: partnerCity,
      address: {
        type: String(address?.type || address?.addressType || "Home").trim() || "Home",
        addressType: String(address?.addressType || address?.type || "Home").trim() || "Home",
        fullName: String(address?.fullName || name || "").trim(),
        phone: String(address?.phone || phone || "").trim(),
        houseNo: String(address?.houseNo || "").trim(),
        street: String(address?.street || "").trim(),
        fullAddress: String(address?.fullAddress || "").trim(),
        landmark: String(address?.landmark || "").trim(),
        city: String(address?.city || "").trim(),
        district: String(address?.district || "").trim(),
        state: String(address?.state || "").trim(),
        country: String(address?.country || "India").trim(),
        pincode: String(address?.pincode || "").trim()
      },
      bankDetails: {
        accountHolderName: String(bankDetails?.accountHolderName || "").trim(),
        accountNumber: String(bankDetails?.accountNumber || "").trim(),
        ifsc: String(bankDetails?.ifsc || bankDetails?.ifscCode || "").trim().toUpperCase(),
        upiId: String(bankDetails?.upiId || "").trim()
      },
      isVerified: false
    });

    return res.status(201).json({
      success: true,
      message: "Registration submitted. Wait for admin verification and approval.",
      partner: toPartnerPayload(partner)
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ success: false, message: "Error" });
  }
};

const loginPartner = async (req, res) => {
  try {
    const { identifier, email, phone, password } = req.body;
    const loginIdentifier = String(identifier || email || phone || "").trim().toLowerCase();

    if (!loginIdentifier || !password) {
      return res.status(400).json({ success: false, message: "email/phone and password are required" });
    }

    const partner = await deliveryPartnerModel.findOne({
      $or: [{ email: loginIdentifier }, { phone: loginIdentifier }]
    });

    if (!partner) {
      return res.status(404).json({ success: false, message: "Partner does not exist" });
    }

    if (!partner.isVerified) {
      return res.status(403).json({ success: false, message: "Partner is not verified by admin" });
    }

    const isMatch = await bcrypt.compare(String(password), partner.password || "");
    if (!isMatch) {
      return res.status(401).json({ success: false, message: "Invalid credentials" });
    }

    const token = createPartnerToken(partner._id);

    return res.json({
      success: true,
      token,
      partner: toPartnerPayload(partner)
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ success: false, message: "Error" });
  }
};

const togglePartnerStatus = async (req, res) => {
  try {
    const partnerId = String(req.auth?.id || "");
    const requestedOnline = req.body?.isOnline;

    const partner = await deliveryPartnerModel.findById(partnerId);
    if (!partner) {
      return res.status(404).json({ success: false, message: "Partner not found" });
    }

    if (!partner.isVerified) {
      return res.status(403).json({ success: false, message: "Partner account is not verified" });
    }

    const isOnline = typeof requestedOnline === "boolean" ? requestedOnline : !partner.isOnline;

    const canBeAvailable = Boolean(isOnline) && !partner.currentOrderId;

    partner.isOnline = isOnline;
    partner.isAvailable = canBeAvailable;
    await partner.save();

    return res.json({
      success: true,
      message: `Partner is now ${isOnline ? "Online" : "Offline"}`,
      data: {
        isOnline: partner.isOnline,
        isAvailable: partner.isAvailable
      }
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ success: false, message: "Error" });
  }
};

const getPartnerOrders = async (req, res) => {
  try {
    const partnerId = String(req.auth?.id || "");
    const status = String(req.query?.status || "").trim().toLowerCase();

    const query = { partnerId };
    if (status) {
      query.deliveryStatus = status;
    }

    const orders = await orderModel
      .find(query)
      .sort({ createdAt: -1, date: -1 })
      .limit(200)
      .lean();

    const restaurantIds = orders.map((order) => order.restaurantId).filter(Boolean);
    const restaurants = restaurantIds.length
      ? await restaurantModel.find({ _id: { $in: restaurantIds } }).select("name address phone").lean()
      : [];
    const restaurantMap = new Map(restaurants.map((item) => [String(item._id), item]));

    const data = orders.map((order) => ({
      ...order,
      restaurant: order.restaurantId ? restaurantMap.get(String(order.restaurantId)) || null : null
    }));

    return res.json({ success: true, data });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ success: false, message: "Error" });
  }
};

const ensurePartnerOwnsOrder = async (partnerId, orderId) => {
  return orderModel.findOne({ _id: orderId, partnerId });
};

const transitionMap = {
  assigned: ["accepted", "rejected"],
  accepted: ["arrived_at_restaurant", "picked_up"],
  arrived_at_restaurant: ["picked_up"],
  picked_up: ["out_for_delivery"],
  out_for_delivery: ["delivered"]
};

const updateOrderStatusByPartner = async (req, res) => {
  try {
    const partnerId = String(req.auth?.id || "");
    const orderId = String(req.body?.orderId || "").trim();
    const nextStatus = String(req.body?.status || "").trim().toLowerCase();
    const markPaid = Boolean(req.body?.markPaid);

    if (!orderId || !nextStatus) {
      return res.status(400).json({ success: false, message: "orderId and status are required" });
    }

    const partner = await deliveryPartnerModel.findById(partnerId);
    if (!partner || !partner.isVerified) {
      return res.status(403).json({ success: false, message: "Partner is not verified" });
    }

    const order = await ensurePartnerOwnsOrder(partnerId, orderId);
    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found for this partner" });
    }

    const now = new Date();

    if (
      order.assignmentStatus === "ASSIGNED" &&
      order.assignmentExpiresAt &&
      now > new Date(order.assignmentExpiresAt) &&
      nextStatus === "accepted"
    ) {
      order.assignmentStatus = "EXPIRED";
      order.deliveryStatus = "assigned";
      await order.save();

      await deliveryPartnerModel.findByIdAndUpdate(partnerId, {
        $set: { isAvailable: true, currentOrderId: null }
      });

      await assignPartnerToOrder({
        orderId: order._id,
        excludedPartnerIds: [partnerId]
      });

      return res.status(409).json({ success: false, message: "Assignment expired. Order reassigned." });
    }

    const currentStatus = String(order.deliveryStatus || "unassigned").toLowerCase();
    const allowedTransitions = transitionMap[currentStatus] || [];

    const isSameStatus = currentStatus === nextStatus;
    const allowMarkPaidOnly = isSameStatus && markPaid;

    if (!allowMarkPaidOnly && !allowedTransitions.includes(nextStatus)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status transition from ${currentStatus} to ${nextStatus}`
      });
    }

    if (!isSameStatus) {
      order.deliveryStatus = nextStatus;
    }

    if (markPaid) {
      order.payment = true;
    }

    if (nextStatus === "accepted") {
      order.assignmentStatus = "ACCEPTED";
      order.deliveryTimeline.acceptedAt = now;
      partner.isAvailable = false;
      partner.currentOrderId = order._id;
      await partner.save();
    }

    if (nextStatus === "rejected") {
      order.assignmentStatus = "REJECTED";
      await deliveryPartnerModel.findByIdAndUpdate(partnerId, {
        $set: { isAvailable: true, currentOrderId: null }
      });

      await order.save();

      await assignPartnerToOrder({
        orderId: order._id,
        excludedPartnerIds: [partnerId]
      });

      return res.json({ success: true, message: "Order rejected and reassigned" });
    }

    if (nextStatus === "arrived_at_restaurant") {
      order.deliveryTimeline.arrivedAtRestaurantAt = now;
    }

    if (nextStatus === "picked_up") {
      order.deliveryTimeline.pickedUpAt = now;
      order.status = "PICKED";
    }

    if (nextStatus === "out_for_delivery") {
      order.deliveryTimeline.outForDeliveryAt = now;
      order.status = "OUT_FOR_DELIVERY";
    }

    if (nextStatus === "delivered") {
      order.deliveryTimeline.deliveredAt = now;
      order.status = "DELIVERED";
      if (markPaid) {
        order.payment = true;
      }

      const existingEarning = await earningModel.findOne({ orderId: order._id }).lean();
      if (!existingEarning) {
        const earningAmount = calculateDeliveryEarning(order.amount);

        await earningModel.create({
          partnerId,
          orderId: order._id,
          amount: earningAmount,
          currency: "INR"
        });

        await deliveryPartnerModel.findByIdAndUpdate(partnerId, {
          $inc: {
            totalEarnings: earningAmount,
            totalDeliveries: 1
          },
          $set: { isAvailable: true, currentOrderId: null }
        });
      } else {
        await deliveryPartnerModel.findByIdAndUpdate(partnerId, {
          $set: { isAvailable: true, currentOrderId: null }
        });
      }

      const io = getIO();
      if (io && order.restaurantId) {
        io.to(`restaurant:${String(order.restaurantId)}`).emit("restaurant:order_update", {
          orderId: String(order._id),
          status: "DELIVERED"
        });
      }

      if (order.userId) {
        await userModel.findByIdAndUpdate(order.userId, {
          $push: {
            notifications: {
              title: "Order delivered",
              message: `Your order #${String(order._id).slice(-8).toUpperCase()} has been delivered.`,
              type: "ORDER",
              orderId: String(order._id),
              isRead: false,
              createdAt: new Date()
            }
          }
        });
      }
    }

    await order.save();

    return res.json({ success: true, message: "Order status updated", data: order });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ success: false, message: "Error" });
  }
};

const getPartnerEarnings = async (req, res) => {
  try {
    const partnerId = String(req.auth?.id || "");

    const [records, summary] = await Promise.all([
      earningModel.find({ partnerId }).sort({ createdAt: -1 }).limit(200).lean(),
      earningModel.aggregate([
        { $match: { partnerId: new mongoose.Types.ObjectId(partnerId) } },
        {
          $group: {
            _id: "$partnerId",
            totalEarnings: { $sum: "$amount" },
            totalDeliveries: { $sum: 1 }
          }
        }
      ])
    ]);

    return res.json({
      success: true,
      data: {
        perOrderEarnings: records,
        totalEarnings: Number(summary?.[0]?.totalEarnings || 0),
        totalDeliveries: Number(summary?.[0]?.totalDeliveries || 0)
      }
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ success: false, message: "Error" });
  }
};

const listNearbyRestaurantsForPartner = async (req, res) => {
  try {
    const partnerId = String(req.auth?.id || "");
    const partner = await deliveryPartnerModel.findById(partnerId).lean();
    if (!partner) {
      return res.status(404).json({ success: false, message: "Partner not found" });
    }

    const city = normalizeCity(partner.city || partner?.address?.city || partner?.address?.district || "");
    if (!city) {
      return res.json({ success: true, data: [] });
    }

    const restaurants = await restaurantModel
      .find({
        status: "ACTIVE",
        $or: [
          { city },
          { "address.city": city },
          { "address.district": city }
        ]
      })
      .select("name cuisine rating reviewCount address logo isOpen")
      .sort({ createdAt: -1 })
      .lean();

    const data = restaurants.map((item) => ({
      id: item._id,
      name: item.name,
      cuisine: item.cuisine || "",
      rating: Number(item.rating || 0),
      reviewCount: Number(item.reviewCount || 0),
      address: formatRestaurantAddress(item.address),
      isOpen: Boolean(item.isOpen),
      logo: item.logo || ""
    }));

    return res.json({ success: true, data });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ success: false, message: "Error" });
  }
};

const rateDeliveryPartner = async (req, res) => {
  try {
    const userId = String(req.userId || req.auth?.id || req.body?.userId || "").trim();
    const orderId = String(req.body?.orderId || "").trim();
    const score = Number(req.body?.score || 0);
    const feedback = String(req.body?.feedback || "").trim();

    if (!orderId || !Number.isFinite(score) || score < 1 || score > 5) {
      return res.status(400).json({ success: false, message: "orderId and score (1-5) are required" });
    }

    const order = await orderModel.findOne({ _id: orderId, userId });
    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }

    if (String(order.deliveryStatus || "") !== "delivered" || !order.partnerId) {
      return res.status(400).json({ success: false, message: "Partner can be rated only after delivery" });
    }

    const savedRating = await ratingModel.findOneAndUpdate(
      { orderId: order._id },
      {
        $set: {
          userId,
          partnerId: order.partnerId,
          score,
          feedback
        }
      },
      { upsert: true, new: true }
    );

    await refreshPartnerRatingStats(order.partnerId);

    return res.status(201).json({ success: true, message: "Rating submitted", data: savedRating });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ success: false, message: "Error" });
  }
};

const listDeliveryPartnersForAdmin = async (req, res) => {
  try {
    const status = String(req.query?.status || "ALL").trim().toUpperCase();
    const query = {};

    if (status === "ACTIVE") query.isVerified = true;
    if (status === "INACTIVE") query.isVerified = false;

    const partners = await deliveryPartnerModel.find(query).sort({ createdAt: -1 }).limit(500).lean();

    return res.json({
      success: true,
      data: partners.map((partner) => toPartnerPayload(partner))
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ success: false, message: "Error" });
  }
};

const setDeliveryPartnerActiveState = async (req, res) => {
  try {
    const partnerId = String(req.params?.id || "");
    const isActive = Boolean(req.body?.isActive);

    const update = {
      isVerified: isActive,
      ...(isActive
        ? {}
        : {
            isOnline: false,
            isAvailable: false,
            currentOrderId: null
          })
    };

    const partner = await deliveryPartnerModel.findByIdAndUpdate(partnerId, { $set: update }, { new: true });

    if (!partner) {
      return res.status(404).json({ success: false, message: "Partner not found" });
    }

    return res.json({
      success: true,
      message: `Partner ${isActive ? "activated" : "deactivated"}`,
      data: toPartnerPayload(partner)
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ success: false, message: "Error" });
  }
};

const getDeliveryEarningsReportForAdmin = async (req, res) => {
  try {
    const summary = await earningModel.aggregate([
      {
        $group: {
          _id: "$partnerId",
          totalEarnings: { $sum: "$amount" },
          completedDeliveries: { $sum: 1 }
        }
      },
      {
        $lookup: {
          from: "delivery_partners",
          localField: "_id",
          foreignField: "_id",
          as: "partner"
        }
      },
      { $unwind: { path: "$partner", preserveNullAndEmptyArrays: true } },
      {
        $project: {
          partnerId: "$_id",
          name: { $ifNull: ["$partner.name", "Unknown"] },
          phone: { $ifNull: ["$partner.phone", ""] },
          totalEarnings: 1,
          completedDeliveries: 1,
          rating: { $ifNull: ["$partner.rating", 0] }
        }
      },
      { $sort: { totalEarnings: -1 } }
    ]);

    return res.json({ success: true, data: summary });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ success: false, message: "Error" });
  }
};

export {
  registerPartner,
  loginPartner,
  togglePartnerStatus,
  getPartnerOrders,
  updateOrderStatusByPartner,
  getPartnerEarnings,
  rateDeliveryPartner,
  listDeliveryPartnersForAdmin,
  setDeliveryPartnerActiveState,
  getDeliveryEarningsReportForAdmin,
  listNearbyRestaurantsForPartner
};
