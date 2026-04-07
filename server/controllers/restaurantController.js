import restaurantModel from "../models/restaurantModel.js";
import couponModel from "../models/couponModel.js";
import foodModel from "../models/foodModel.js";
import complaintModel from "../models/complaintModel.js";
import userModel from "../models/userModel.js";
import { emitChatMessage } from "../utils/socket.js";
import deliveryPartnerModel from "../models/deliveryPartnerModel.js";
import orderModel from "../models/orderModel.js";
import { getIO } from "../utils/socket.js";

const ASSIGNMENT_RESPONSE_WINDOW_MS = 20 * 1000;

const normalizeCity = (value = "") => String(value || "").trim().toLowerCase();

const escapeRegex = (value = "") => String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const resolveRestaurantCity = (address) => {
  if (!address) return "";
  if (typeof address === "string") {
    const parts = address.split(",").map((part) => part.trim()).filter(Boolean);
    return parts.length ? parts[parts.length - 1] : "";
  }
  return String(address.city || address.district || "").trim();
};

const formatRestaurantAddress = (address) => {
  if (!address) return "";
  if (typeof address === "string") return address;
  const { housePlotNumber, street, district, city, state, pincode } = address;
  return [housePlotNumber, street, district || city, state, pincode].filter(Boolean).join(", ");
};

const buildFallbackRating = (id) => {
  const source = String(id || "");
  const seed = source.split("").reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
  const value = 4 + (seed % 9) / 10;
  return Math.min(4.9, Math.max(4.0, Number(value.toFixed(1))));
};

const normalizeTags = (value) => {
  if (Array.isArray(value)) {
    return value.map((item) => String(item || "").trim()).filter(Boolean);
  }
  if (typeof value === "string") {
    return value.split(",").map((item) => item.trim()).filter(Boolean);
  }
  return [];
};

const computeReviewStats = (restaurant) => {
  const rows = Array.isArray(restaurant?.reviews) ? restaurant.reviews : [];
  const validRatings = rows
    .map((item) => Number(item?.rating || 0))
    .filter((rating) => rating >= 1 && rating <= 5);

  if (!validRatings.length) {
    return {
      rating: Number(restaurant?.rating || buildFallbackRating(restaurant?._id)),
      reviewCount: 0
    };
  }

  const sum = validRatings.reduce((acc, rating) => acc + rating, 0);
  return {
    rating: Number((sum / validRatings.length).toFixed(1)),
    reviewCount: validRatings.length
  };
};

const formatOfferText = (coupon) => {
  if (!coupon) return "";
  const type = String(coupon?.discount?.type || "").toUpperCase();
  const value = Number(coupon?.discount?.value || 0);

  if (type === "PERCENTAGE" && value > 0) return `${Math.round(value)}% off`;
  if (type === "FLAT" && value > 0) return `₹${Math.round(value)} off`;
  if (type === "FREE_DELIVERY") return "Free delivery";
  return String(coupon?.title || "").trim();
};

const formatAddress = (address) => {
  if (!address) return "";
  if (typeof address === "string") return address;
  const { housePlotNumber, street, district, state, pincode } = address;
  return [housePlotNumber, street, district, state, pincode].filter(Boolean).join(", ");
};

const listNearbyDeliveryPartnersForRestaurant = async (req, res) => {
  try {
    const restaurant = await restaurantModel.findById(req.auth.id).lean();
    if (!restaurant) {
      return res.status(404).json({ success: false, message: "Restaurant not found" });
    }

    const city = normalizeCity(restaurant.city || restaurant?.address?.city || restaurant?.address?.district || "");
    if (!city) {
      return res.json({ success: true, data: [] });
    }

    const cityRegex = new RegExp(`^${city}$`, "i");

    const partners = await deliveryPartnerModel
      .find({
        isVerified: true,
        isOnline: true,
        isAvailable: true,
        $or: [
          { city },
          { "address.city": cityRegex },
          { "address.district": cityRegex }
        ]
      })
      .select("name phone vehicleType rating ratingCount")
      .sort({ rating: -1, updatedAt: -1 })
      .limit(50)
      .lean();

    const data = partners.map((partner) => ({
      id: partner._id,
      name: partner.name,
      phone: partner.phone,
      vehicleType: partner.vehicleType,
      rating: Number(partner.rating || 0),
      ratingCount: Number(partner.ratingCount || 0)
    }));

    return res.json({ success: true, data });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ success: false, message: "Error" });
  }
};

const assignPartnerToOrderFromRestaurant = async (req, res) => {
  try {
    const orderId = String(req.params?.id || "").trim();
    const partnerId = String(req.body?.partnerId || "").trim();

    if (!orderId || !partnerId) {
      return res.status(400).json({ success: false, message: "orderId and partnerId are required" });
    }

    const order = await orderModel.findById(orderId);
    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }

    if (String(order.restaurantId || "") !== String(req.auth.id || "")) {
      return res.status(403).json({ success: false, message: "Not allowed to assign this order" });
    }

    const status = String(order.status || "").toUpperCase();
    if (status !== "READY") {
      return res.status(400).json({ success: false, message: "Order must be READY to assign" });
    }

    const partner = await deliveryPartnerModel.findById(partnerId);
    if (!partner || !partner.isVerified || !partner.isOnline || !partner.isAvailable) {
      return res.status(400).json({ success: false, message: "Partner not available" });
    }

    const now = new Date();
    const expiresAt = new Date(now.getTime() + ASSIGNMENT_RESPONSE_WINDOW_MS);

    order.partnerId = partner._id;
    order.assignmentStatus = "ASSIGNED";
    order.assignmentRequestedAt = now;
    order.assignmentExpiresAt = expiresAt;
    order.deliveryStatus = "assigned";
    order.deliveryTimeline.assignedAt = now;
    await order.save();

    partner.isAvailable = false;
    partner.currentOrderId = order._id;
    await partner.save();

    const io = getIO();
    if (io) {
      io.to(`partner:${String(partner._id)}`).emit("partner:order_request", {
        orderId: String(order._id),
        assignmentExpiresAt: expiresAt,
        amount: Number(order.amount || 0),
        restaurantId: order.restaurantId,
        deliveryStatus: "assigned"
      });
    }

    return res.json({ success: true, message: "Partner assigned" });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ success: false, message: "Error" });
  }
};

const getMyRestaurantProfile = async (req, res) => {
  try {
    const restaurant = await restaurantModel.findById(req.auth.id).lean();
    if (!restaurant) {
      return res.status(404).json({ success: false, message: "Restaurant not found" });
    }

    return res.json({
      success: true,
      data: {
        id: restaurant._id,
        name: restaurant.name,
        email: restaurant.email,
        phone: restaurant.phone,
        cuisine: restaurant.cuisine || "",
        description: restaurant.description || "",
        tags: normalizeTags(restaurant.tags),
        operatingHours: restaurant.operatingHours || "",
        deliveryRadiusKm: restaurant.deliveryRadiusKm ?? 5,
        isOpen: Boolean(restaurant.isOpen),
        isDiningAvailable: restaurant.isDiningAvailable !== false,
        status: restaurant.status,
        logo: restaurant.logo,
        rating: computeReviewStats(restaurant).rating,
        reviewCount: computeReviewStats(restaurant).reviewCount,
        address: formatAddress(restaurant.address),
        addressDetails: restaurant.address
      }
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ success: false, message: "Error" });
  }
};

const updateMyRestaurantProfile = async (req, res) => {
  try {
    const allowed = [
      "name",
      "phone",
      "cuisine",
      "description",
      "operatingHours",
      "deliveryRadiusKm",
      "isOpen",
      "isDiningAvailable"
    ];
    const payload = {};

    for (const key of allowed) {
      if (key in req.body) payload[key] = req.body[key];
    }

    if ("tags" in req.body) {
      payload.tags = normalizeTags(req.body.tags);
    }

    const updated = await restaurantModel.findByIdAndUpdate(req.auth.id, payload, { new: true });
    if (!updated) {
      return res.status(404).json({ success: false, message: "Restaurant not found" });
    }

    return res.json({ success: true, message: "Profile updated" });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ success: false, message: "Error" });
  }
};

const listRestaurantChat = async (req, res) => {
  try {
    const restaurant = await restaurantModel
      .findById(req.auth.id)
      .select("adminMessages name email")
      .lean();

    if (!restaurant) {
      return res.status(404).json({ success: false, message: "Restaurant not found" });
    }

    const rows = Array.isArray(restaurant.adminMessages)
      ? restaurant.adminMessages.map((msg) => ({
          message: msg.message,
          sentAt: msg.sentAt,
          sentBy: msg.sentBy,
          senderType: msg.senderType || "admin",
          messageType: msg.messageType || "text",
          mediaUrl: msg.mediaUrl || ""
        }))
      : [];

    return res.json({ success: true, data: rows });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ success: false, message: "Error" });
  }
};

const sendRestaurantChatMessage = async (req, res) => {
  try {
    const message = String(req.body?.message || "").trim();
    const messageTypeRaw = String(req.body?.messageType || "text").trim().toLowerCase();
    const mediaUrl = String(req.body?.mediaUrl || "").trim();
    const allowedTypes = ["text", "image", "video"];
    const messageType = allowedTypes.includes(messageTypeRaw) ? messageTypeRaw : "text";

    if (messageType === "text" && !message) {
      return res.status(400).json({ success: false, message: "Message is required" });
    }
    if ((messageType === "image" || messageType === "video") && !mediaUrl) {
      return res.status(400).json({ success: false, message: "Media URL is required" });
    }

    const restaurant = await restaurantModel.findById(req.auth.id).select("name email");
    if (!restaurant) {
      return res.status(404).json({ success: false, message: "Restaurant not found" });
    }

    const sentBy = restaurant.name || restaurant.email || "restaurant";

    const updated = await restaurantModel.findByIdAndUpdate(
      req.auth.id,
      {
        $push: {
          adminMessages: {
            message,
            sentAt: new Date(),
            sentBy,
            senderType: "restaurant",
            messageType,
            mediaUrl
          }
        }
      },
      { new: true }
    ).lean();

    const latest = updated?.adminMessages?.[updated.adminMessages.length - 1];
    emitChatMessage({
      restaurantId: req.auth.id,
      message: {
        message: latest?.message || message,
        sentAt: latest?.sentAt || new Date(),
        sentBy: latest?.sentBy || sentBy,
        senderType: "restaurant",
        messageType: latest?.messageType || messageType,
        mediaUrl: latest?.mediaUrl || mediaUrl
      }
    });

    return res.json({
      success: true,
      message: "Message sent",
      data: Array.isArray(updated?.adminMessages)
        ? updated.adminMessages.map((msg) => ({
            message: msg.message,
            sentAt: msg.sentAt,
            sentBy: msg.sentBy,
            senderType: msg.senderType || "admin",
            messageType: msg.messageType || "text",
            mediaUrl: msg.mediaUrl || ""
          }))
        : []
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ success: false, message: "Error" });
  }
};

const listPublicRestaurants = async (req, res) => {
  try {
    const requestedCity = normalizeCity(req.query?.city || "");
    const now = new Date();

    const restaurants = await restaurantModel
      .find({ status: "ACTIVE" })
      .select("name cuisine description tags operatingHours deliveryRadiusKm isOpen isDiningAvailable logo status address rating reviews")
      .sort({ createdAt: -1 })
      .lean();

    const restaurantIds = restaurants.map((item) => item._id);
    const coupons = restaurantIds.length
      ? await couponModel
          .find({
            restaurantId: { $in: restaurantIds },
            "status.isActive": true,
            "status.isDeleted": false,
            "validity.startDate": { $lte: now },
            "validity.endDate": { $gte: now }
          })
          .sort({ updatedAt: -1, createdAt: -1 })
          .lean()
      : [];

    const latestOfferByRestaurant = new Map();
    coupons.forEach((coupon) => {
      const key = String(coupon.restaurantId);
      if (!latestOfferByRestaurant.has(key)) {
        latestOfferByRestaurant.set(key, {
          text: formatOfferText(coupon),
          title: String(coupon?.title || "").trim()
        });
      }
    });

    const rows = restaurants
      .map((item) => {
        const city = resolveRestaurantCity(item.address);
        const stats = computeReviewStats(item);
        const latestOffer = latestOfferByRestaurant.get(String(item._id)) || {};
        const recentOfferText = String(latestOffer.text || "");
        const recentOfferTitle = String(latestOffer.title || "");
        return {
          id: item._id,
          name: item.name,
          cuisine: item.cuisine || "",
          description: item.description || "",
          tags: normalizeTags(item.tags),
          operatingHours: String(item.operatingHours || ""),
          deliveryRadiusKm: item.deliveryRadiusKm ?? 0,
          isOpen: Boolean(item.isOpen),
          isDiningAvailable: item.isDiningAvailable !== false,
          logo: item.logo,
          status: item.status,
          rating: stats.rating,
          reviewCount: stats.reviewCount,
          recentOfferText,
          recentOfferTitle,
          city,
          address: formatRestaurantAddress(item.address)
        };
      })
      .filter((item) => !requestedCity || normalizeCity(item.city) === requestedCity);

    return res.json({ success: true, data: rows });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ success: false, message: "Error" });
  }
};

const addPublicRestaurantReview = async (req, res) => {
  try {
    const restaurantId = req.params?.id;
    const userId = String(req.userId || req.auth?.id || req.body?.userId || "").trim();
    const rating = Number(req.body?.rating || 0);
    const comment = String(req.body?.comment || "").trim();
    const userName = String(req.body?.userName || "Guest").trim();

    if (!restaurantId) {
      return res.status(400).json({ success: false, message: "Restaurant id is required" });
    }

    if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({ success: false, message: "Rating must be between 1 and 5" });
    }

    if (!userId) {
      return res.status(401).json({ success: false, message: "User authorization required" });
    }

    const alreadyReviewed = await restaurantModel
      .findOne({ _id: restaurantId, reviews: { $elemMatch: { userId } } })
      .select("_id")
      .lean();

    if (alreadyReviewed) {
      return res.status(409).json({ success: false, message: "You already reviewed this restaurant" });
    }

    const restaurant = await restaurantModel.findByIdAndUpdate(
      restaurantId,
      {
        $push: {
          reviews: {
            userId,
            userName: userName || "Guest",
            rating,
            comment
          }
        }
      },
      { new: true }
    ).lean();

    if (!restaurant) {
      return res.status(404).json({ success: false, message: "Restaurant not found" });
    }

    const stats = computeReviewStats(restaurant);
    return res.json({
      success: true,
      message: "Review added",
      data: {
        rating: stats.rating,
        reviewCount: stats.reviewCount
      }
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ success: false, message: "Error" });
  }
};

const listRestaurantReviews = async (req, res) => {
  try {
    const restaurantId = String(req.auth?.id || "").trim();
    const restaurant = await restaurantModel.findById(restaurantId).select("name logo reviews").lean();
    if (!restaurant) {
      return res.status(404).json({ success: false, message: "Restaurant not found" });
    }

    const restaurantRows = (Array.isArray(restaurant.reviews) ? restaurant.reviews : []).map((review) => ({
      id: `restaurant-${String(review?._id || "")}`,
      sourceType: "RESTAURANT",
      rating: Number(review?.rating || 0),
      customerName: String(review?.userName || "Guest"),
      comment: String(review?.comment || ""),
      replyText: String(review?.replyText || ""),
      reported: Boolean(review?.reported),
      createdAt: review?.createdAt,
      restaurantName: restaurant.name || "Restaurant",
      restaurantLogo: restaurant.logo || ""
    }));

    const foods = await foodModel.find({ restaurantId }).select("name image reviews").lean();
    const foodRows = foods.flatMap((food) => {
      const reviews = Array.isArray(food?.reviews) ? food.reviews : [];
      return reviews.map((review) => ({
        id: `food-${String(food?._id || "")}-${String(review?._id || "")}`,
        sourceType: "FOOD",
        rating: Number(review?.rating || 0),
        customerName: String(review?.userName || "Guest"),
        comment: String(review?.comment || ""),
        replyText: String(review?.replyText || ""),
        reported: Boolean(review?.reported),
        createdAt: review?.createdAt,
        foodId: String(food?._id || ""),
        foodName: String(food?.name || "Food item"),
        foodImage: String(food?.image || "")
      }));
    });

    const rows = [...restaurantRows, ...foodRows].sort((a, b) => {
      const aTime = new Date(a.createdAt || 0).getTime();
      const bTime = new Date(b.createdAt || 0).getTime();
      return bTime - aTime;
    });

    return res.json({ success: true, data: rows });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ success: false, message: "Error" });
  }
};

const replyRestaurantReview = async (req, res) => {
  try {
    const id = String(req.params?.id || "").trim();
    const text = String(req.body?.text || "").trim();
    if (!id || !text) {
      return res.status(400).json({ success: false, message: "Review id and text are required" });
    }

    if (id.startsWith("restaurant-")) {
      const reviewId = id.replace("restaurant-", "");
      const updated = await restaurantModel.findOneAndUpdate(
        { _id: req.auth.id, "reviews._id": reviewId },
        {
          $set: {
            "reviews.$.replyText": text,
            "reviews.$.repliedAt": new Date()
          }
        },
        { new: true }
      );
      if (!updated) return res.status(404).json({ success: false, message: "Review not found" });
      return res.json({ success: true, message: "Response posted" });
    }

    if (id.startsWith("food-")) {
      const [_, foodId, reviewId] = id.split("-");
      const updated = await foodModel.findOneAndUpdate(
        { _id: foodId, restaurantId: req.auth.id, "reviews._id": reviewId },
        {
          $set: {
            "reviews.$.replyText": text,
            "reviews.$.repliedAt": new Date()
          }
        },
        { new: true }
      );
      if (!updated) return res.status(404).json({ success: false, message: "Review not found" });
      return res.json({ success: true, message: "Response posted" });
    }

    return res.status(400).json({ success: false, message: "Invalid review id" });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ success: false, message: "Error" });
  }
};

const reportRestaurantReview = async (req, res) => {
  try {
    const id = String(req.params?.id || "").trim();
    if (!id) {
      return res.status(400).json({ success: false, message: "Review id is required" });
    }

    if (id.startsWith("restaurant-")) {
      const reviewId = id.replace("restaurant-", "");
      const updated = await restaurantModel.findOneAndUpdate(
        { _id: req.auth.id, "reviews._id": reviewId },
        { $set: { "reviews.$.reported": true } },
        { new: true }
      );
      if (!updated) return res.status(404).json({ success: false, message: "Review not found" });
      return res.json({ success: true, message: "Review reported" });
    }

    if (id.startsWith("food-")) {
      const [_, foodId, reviewId] = id.split("-");
      const updated = await foodModel.findOneAndUpdate(
        { _id: foodId, restaurantId: req.auth.id, "reviews._id": reviewId },
        { $set: { "reviews.$.reported": true } },
        { new: true }
      );
      if (!updated) return res.status(404).json({ success: false, message: "Review not found" });
      return res.json({ success: true, message: "Review reported" });
    }

    return res.status(400).json({ success: false, message: "Invalid review id" });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ success: false, message: "Error" });
  }
};

const listRestaurantComplaints = async (req, res) => {
  try {
    const restaurantId = String(req.auth?.id || "").trim();
    const rows = await complaintModel
      .find({
        restaurantId,
        $or: [
          { target: "RESTAURANT" },
          { resolutionDecision: "APPROVED" }
        ]
      })
      .sort({ createdAt: -1 })
      .limit(500)
      .lean();

    const userIds = [...new Set(rows.map((row) => String(row?.userId || "").trim()).filter(Boolean))];
    const users = userIds.length
      ? await userModel.find({ _id: { $in: userIds } }).select("fullName name").lean()
      : [];

    const userMap = new Map(
      users.map((item) => [String(item?._id || ""), String(item?.fullName || item?.name || "").trim() || "Customer"])
    );

    const data = rows.map((row) => ({
      ...row,
      id: String(row?._id || ""),
      complaintId: String(row?._id || ""),
      userFullName: userMap.get(String(row?.userId || "").trim()) || "Customer",
      categoryLabel: String(row?.category || "OTHER").replaceAll("_", " ")
    }));

    return res.json({ success: true, data });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ success: false, message: "Error" });
  }
};

const replyRestaurantComplaint = async (req, res) => {
  try {
    const restaurantId = String(req.auth?.id || "").trim();
    const complaintId = String(req.params?.id || "").trim();
    const apologyMessage = String(req.body?.message || "").trim();

    if (!complaintId || !apologyMessage) {
      return res.status(400).json({ success: false, message: "Complaint id and message are required" });
    }

    const complaint = await complaintModel.findOne({ _id: complaintId, restaurantId });
    if (!complaint) {
      return res.status(404).json({ success: false, message: "Complaint not found" });
    }

    complaint.restaurantReply = apologyMessage;
    complaint.restaurantRepliedAt = new Date();
    if (String(complaint.status || "").toUpperCase() === "OPEN") {
      complaint.status = "IN_PROGRESS";
    }
    await complaint.save();

    await userModel.findByIdAndUpdate(complaint.userId, {
      $push: {
        notifications: {
          title: "Restaurant response",
          message: `Restaurant replied to your complaint #${String(complaint._id).slice(-8).toUpperCase()} for order ${complaint.orderId}: ${apologyMessage}`,
          type: "COMPLAINT",
          orderId: String(complaint.orderId || ""),
          complaintId: String(complaint._id || ""),
          isRead: false,
          createdAt: new Date()
        }
      }
    });

    return res.json({ success: true, message: "Complaint reply sent", data: complaint });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ success: false, message: "Error" });
  }
};

const searchRestaurants = async (req, res) => {
  try {
    const query = String(req.query.q || "").trim();
    const requestedCity = normalizeCity(req.query.city || "");
    const searchTerms = [];

    if (requestedCity) {
      searchTerms.push({
        $or: [
          { city: { $regex: `^${escapeRegex(requestedCity)}$`, $options: "i" } },
          { "address.city": { $regex: `^${escapeRegex(requestedCity)}$`, $options: "i" } },
          { "address.district": { $regex: `^${escapeRegex(requestedCity)}$`, $options: "i" } }
        ]
      });
    }

    if (query) {
      searchTerms.push({
        $or: [
          { name: { $regex: query, $options: "i" } },
          { cuisine: { $regex: query, $options: "i" } },
          { description: { $regex: query, $options: "i" } },
          { tags: { $in: [new RegExp(query, "i")] } }
        ]
      });
    }

    const restaurants = await restaurantModel
      .find({
        status: "ACTIVE",
        ...(searchTerms.length ? { $and: searchTerms } : {})
      })
      .select("name cuisine description logo rating reviews")
      .sort({ rating: -1, name: 1 })
      .limit(20)
      .lean();

    const data = restaurants.map((restaurant) => ({
      _id: restaurant._id,
      name: restaurant.name,
      cuisine: restaurant.cuisine,
      description: restaurant.description,
      image: restaurant.logo,
      rating: restaurant.rating || 0,
      reviewCount: Array.isArray(restaurant.reviews) ? restaurant.reviews.length : 0
    }));

    res.json({ success: true, data });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: "Error searching restaurants" });
  }
};

const getRestaurantAnalytics = async (req, res) => {
  try {
    const restaurantId = req.auth.id;
    const orders = await orderModel.find({ restaurantId }).lean();
    
    // All-time Orders (Labeled as "Today Orders" on UI for mockup testing)
    const totalOrdersCount = orders.length;

    // Pending Orders (Everything not delivered/cancelled/rejected)
    const pendingOrders = orders.filter(o => {
       const status = String(o.status || "").toUpperCase();
       return !["DELIVERED", "CANCELLED", "REJECTED"].includes(status);
    }).length;
    
    // Total Revenue (completed/delivered)
    const totalRevenue = orders.reduce((sum, o) => {
       const isCompleted = o.payment || String(o.status || "").toUpperCase() === "DELIVERED";
       if (isCompleted) {
          return sum + Number(o.amount || 0);
       }
       return sum;
    }, 0);
    
    // Rating Pull
    const restaurant = await restaurantModel.findById(restaurantId).select("reviews").lean();
    const stats = computeReviewStats(restaurant);

    // Dynamic Chart Data Mapping
    const chartMap = { '10:00': 0, '12:00': 0, '14:00': 0, '16:00': 0, '18:00': 0, '20:00': 0, '22:00': 0 };
    orders.forEach(o => {
       const isCompleted = o.payment || String(o.status || "").toUpperCase() === "DELIVERED";
       if (isCompleted) {
           const hour = new Date(o.date || o.createdAt).getHours();
           // Bucket by nearest even hour threshold
           let bucket;
           if (hour < 11) bucket = '10:00';
           else if (hour < 13) bucket = '12:00';
           else if (hour < 15) bucket = '14:00';
           else if (hour < 17) bucket = '16:00';
           else if (hour < 19) bucket = '18:00';
           else if (hour < 21) bucket = '20:00';
           else bucket = '22:00';

           chartMap[bucket] += Number(o.amount || 0);
       }
    });

    const chartData = Object.entries(chartMap).map(([time, sales]) => ({ time, sales }));

    const data = [{
       todayOrders: totalOrdersCount,
       pendingOrders,
       todayRevenue: totalRevenue,
       rating: stats.rating,
       peakWindow: "12:00-14:00, 19:00-22:00",
       deliverySla: "94% on-time handover",
       chartData
    }];

    return res.json({ success: true, data });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ success: false, message: "Error fetching restaurant analytics" });
  }
};

export {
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
};
