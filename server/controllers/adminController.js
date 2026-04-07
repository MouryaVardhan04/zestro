import restaurantModel from "../models/restaurantModel.js";
import foodModel from "../models/foodModel.js";
import inventoryCatalogModel from "../models/inventoryCatalogModel.js";
import complaintModel from "../models/complaintModel.js";
import userModel from "../models/userModel.js";
import orderModel from "../models/orderModel.js";
import { emitChatMessage } from "../utils/socket.js";
import { createAuditLog } from "../utils/audit.js";

const pushUserNotification = async ({ userId, title, message, type = "SYSTEM", orderId = "", complaintId = "" }) => {
  if (!userId) return;
  await userModel.findByIdAndUpdate(userId, {
    $push: {
      notifications: {
        title: String(title || ""),
        message: String(message || ""),
        type,
        orderId: String(orderId || ""),
        complaintId: String(complaintId || ""),
        isRead: false,
        createdAt: new Date()
      }
    }
  });
};

const toRatingSummary = (reviews = []) => {
  const valid = (Array.isArray(reviews) ? reviews : [])
    .map((review) => Number(review?.rating || 0))
    .filter((rating) => Number.isFinite(rating) && rating >= 1 && rating <= 5);

  const reviewCount = valid.length;
  const avgRating = reviewCount
    ? Number((valid.reduce((sum, rating) => sum + rating, 0) / reviewCount).toFixed(1))
    : 0;

  return { avgRating, reviewCount };
};

const listOrderComplaints = async (req, res) => {
  try {
    const rows = await complaintModel
      .find({})
      .sort({ createdAt: -1 })
      .limit(500)
      .lean();

    const userIds = [...new Set(rows.map((row) => String(row?.userId || "").trim()).filter(Boolean))];
    const restaurantIds = [...new Set(rows.map((row) => String(row?.restaurantId || "").trim()).filter(Boolean))];

    const [users, restaurants] = await Promise.all([
      userIds.length
        ? userModel.find({ _id: { $in: userIds } }).select("fullName name").lean()
        : Promise.resolve([]),
      restaurantIds.length
        ? restaurantModel.find({ _id: { $in: restaurantIds } }).select("name").lean()
        : Promise.resolve([])
    ]);

    const userNameMap = new Map(
      users.map((user) => [String(user?._id || ""), String(user?.fullName || user?.name || "").trim() || "Unknown user"])
    );
    const restaurantNameMap = new Map(
      restaurants.map((restaurant) => [String(restaurant?._id || ""), String(restaurant?.name || "").trim() || "Unknown restaurant"])
    );

    const data = rows.map((row) => ({
      ...row,
      id: String(row?._id || ""),
      complaintId: String(row?._id || ""),
      orderId: String(row?.orderId || ""),
      userId: String(row?.userId || ""),
      restaurantId: String(row?.restaurantId || ""),
      userFullName: userNameMap.get(String(row?.userId || "").trim()) || "Unknown user",
      restaurantName: restaurantNameMap.get(String(row?.restaurantId || "").trim()) || "-"
    }));

    return res.json({ success: true, data });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ success: false, message: "Error" });
  }
};

const listAllReviews = async (req, res) => {
  try {
    const [restaurants, foods] = await Promise.all([
      restaurantModel.find({}).select("name reviews").lean(),
      foodModel.find({}).select("name restaurantId reviews").lean()
    ]);

    const restaurantNameMap = new Map(
      restaurants.map((restaurant) => [String(restaurant?._id || ""), String(restaurant?.name || "Restaurant")])
    );

    const restaurantReviews = restaurants.flatMap((restaurant) => {
      const reviews = Array.isArray(restaurant?.reviews) ? restaurant.reviews : [];
      return reviews.map((review) => ({
        id: `restaurant-${String(restaurant?._id || "")}-${String(review?._id || "")}`,
        sourceType: "RESTAURANT",
        restaurantName: String(restaurant?.name || "Restaurant"),
        foodName: "-",
        customerName: String(review?.userName || "Guest"),
        rating: Number(review?.rating || 0),
        comment: String(review?.comment || ""),
        replyText: String(review?.replyText || ""),
        reported: Boolean(review?.reported),
        createdAt: review?.createdAt || null
      }));
    });

    const foodReviews = foods.flatMap((food) => {
      const reviews = Array.isArray(food?.reviews) ? food.reviews : [];
      const restaurantName = restaurantNameMap.get(String(food?.restaurantId || "")) || "Restaurant";
      return reviews.map((review) => ({
        id: `food-${String(food?._id || "")}-${String(review?._id || "")}`,
        sourceType: "FOOD",
        restaurantName,
        foodName: String(food?.name || "Food item"),
        customerName: String(review?.userName || "Guest"),
        rating: Number(review?.rating || 0),
        comment: String(review?.comment || ""),
        replyText: String(review?.replyText || ""),
        reported: Boolean(review?.reported),
        createdAt: review?.createdAt || null
      }));
    });

    const data = [...restaurantReviews, ...foodReviews]
      .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());

    return res.json({ success: true, data });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ success: false, message: "Error" });
  }
};

const listReviewRestaurants = async (req, res) => {
  try {
    const query = String(req.query?.q || "").trim().toLowerCase();
    const status = String(req.query?.status || "ALL").trim().toUpperCase();
    const minRating = Number(req.query?.minRating || 0);

    const restaurants = await restaurantModel
      .find({})
      .select("name status cuisine reviews")
      .sort({ createdAt: -1 })
      .lean();

    const data = restaurants
      .map((restaurant) => {
        const summary = toRatingSummary(restaurant?.reviews || []);
        return {
          id: String(restaurant?._id || ""),
          name: String(restaurant?.name || "Restaurant"),
          status: String(restaurant?.status || "PENDING_APPROVAL"),
          cuisine: String(restaurant?.cuisine || "-"),
          avgRating: summary.avgRating,
          reviewCount: summary.reviewCount
        };
      })
      .filter((item) => {
        if (status !== "ALL" && String(item.status || "").toUpperCase() !== status) return false;
        if (Number.isFinite(minRating) && minRating > 0 && Number(item.avgRating || 0) < minRating) return false;
        if (!query) return true;
        const haystack = `${item.name} ${item.cuisine} ${item.status}`.toLowerCase();
        return haystack.includes(query);
      });

    return res.json({ success: true, data });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ success: false, message: "Error" });
  }
};

const listRestaurantReviewDetailsForAdmin = async (req, res) => {
  try {
    const { id } = req.params;
    const restaurant = await restaurantModel.findById(id).select("name status cuisine reviews").lean();
    if (!restaurant) {
      return res.status(404).json({ success: false, message: "Restaurant not found" });
    }

    const summary = toRatingSummary(restaurant?.reviews || []);
    const reviews = (Array.isArray(restaurant?.reviews) ? restaurant.reviews : [])
      .map((review) => ({
        id: `restaurant-${String(restaurant?._id || "")}-${String(review?._id || "")}`,
        sourceType: "RESTAURANT",
        customerName: String(review?.userName || "Guest"),
        rating: Number(review?.rating || 0),
        comment: String(review?.comment || ""),
        replyText: String(review?.replyText || ""),
        reported: Boolean(review?.reported),
        createdAt: review?.createdAt || null
      }))
      .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());

    return res.json({
      success: true,
      data: {
        restaurant: {
          id: String(restaurant?._id || ""),
          name: String(restaurant?.name || "Restaurant"),
          status: String(restaurant?.status || ""),
          cuisine: String(restaurant?.cuisine || "-"),
          avgRating: summary.avgRating,
          reviewCount: summary.reviewCount
        },
        reviews
      }
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ success: false, message: "Error" });
  }
};

const listRestaurantMenuWithRatingsForAdmin = async (req, res) => {
  try {
    const { id } = req.params;
    const restaurant = await restaurantModel.findById(id).select("name").lean();
    if (!restaurant) {
      return res.status(404).json({ success: false, message: "Restaurant not found" });
    }

    const foods = await foodModel.find({ restaurantId: id }).select("name image reviews ratingAvg ratingCount").lean();
    const data = foods.map((food) => {
      const summary = toRatingSummary(food?.reviews || []);
      return {
        id: String(food?._id || ""),
        name: String(food?.name || "Food item"),
        image: String(food?.image || ""),
        avgRating: Number(food?.ratingAvg || summary.avgRating || 0),
        reviewCount: Number(food?.ratingCount || summary.reviewCount || 0)
      };
    });

    return res.json({
      success: true,
      data: {
        restaurantId: String(restaurant?._id || ""),
        restaurantName: String(restaurant?.name || "Restaurant"),
        items: data
      }
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ success: false, message: "Error" });
  }
};

const listFoodReviewDetailsForAdmin = async (req, res) => {
  try {
    const { id } = req.params;
    const food = await foodModel.findById(id).select("name restaurantId reviews ratingAvg ratingCount").lean();
    if (!food) {
      return res.status(404).json({ success: false, message: "Food item not found" });
    }

    const restaurant = food?.restaurantId
      ? await restaurantModel.findById(food.restaurantId).select("name").lean()
      : null;

    const summary = toRatingSummary(food?.reviews || []);
    const reviews = (Array.isArray(food?.reviews) ? food.reviews : [])
      .map((review) => ({
        id: `food-${String(food?._id || "")}-${String(review?._id || "")}`,
        sourceType: "FOOD",
        customerName: String(review?.userName || "Guest"),
        rating: Number(review?.rating || 0),
        comment: String(review?.comment || ""),
        replyText: String(review?.replyText || ""),
        reported: Boolean(review?.reported),
        createdAt: review?.createdAt || null
      }))
      .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());

    return res.json({
      success: true,
      data: {
        food: {
          id: String(food?._id || ""),
          name: String(food?.name || "Food item"),
          avgRating: Number(food?.ratingAvg || summary.avgRating || 0),
          reviewCount: Number(food?.ratingCount || summary.reviewCount || 0),
          restaurantId: String(food?.restaurantId || ""),
          restaurantName: String(restaurant?.name || "Restaurant")
        },
        reviews
      }
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ success: false, message: "Error" });
  }
};

const forwardReviewToRestaurant = async (req, res) => {
  try {
    const restaurantId = String(req.body?.restaurantId || "").trim();
    const sourceType = String(req.body?.sourceType || "").trim().toUpperCase();
    const reviewId = String(req.body?.reviewId || "").trim();
    const customerName = String(req.body?.customerName || "Guest").trim();
    const comment = String(req.body?.comment || "").trim();
    const foodName = String(req.body?.foodName || "").trim();
    const rating = Number(req.body?.rating || 0);

    if (!restaurantId || !reviewId || !sourceType) {
      return res.status(400).json({ success: false, message: "restaurantId, sourceType and reviewId are required" });
    }

    const restaurant = await restaurantModel.findById(restaurantId).select("adminMessages");
    if (!restaurant) {
      return res.status(404).json({ success: false, message: "Restaurant not found" });
    }

    const ratingText = Number.isFinite(rating) && rating > 0 ? `${rating.toFixed(1)}/5` : "N/A";
    const message = sourceType === "FOOD"
      ? `Forwarded food review (${foodName || "Food item"}) • ${ratingText} • ${customerName}: ${comment || "No comment"}`
      : `Forwarded restaurant review • ${ratingText} • ${customerName}: ${comment || "No comment"}`;

    restaurant.adminMessages.push({
      message,
      sentAt: new Date(),
      sentBy: "Admin",
      senderType: "admin",
      messageType: "text",
      mediaUrl: ""
    });

    await restaurant.save();

    const latest = restaurant.adminMessages?.[restaurant.adminMessages.length - 1];
    if (latest) {
      emitChatMessage({
        restaurantId,
        message: {
          message: latest.message,
          sentAt: latest.sentAt,
          sentBy: latest.sentBy,
          senderType: latest.senderType,
          messageType: latest.messageType,
          mediaUrl: latest.mediaUrl
        }
      });
    }

    return res.json({ success: true, message: "Review forwarded to restaurant" });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ success: false, message: "Error" });
  }
};

const removeReview = async (req, res) => {
  try {
    const id = String(req.params?.id || "").trim();
    if (!id) {
      return res.status(400).json({ success: false, message: "Review id is required" });
    }

    if (id.startsWith("restaurant-")) {
      const [, restaurantId, reviewId] = id.split("-");
      const updated = await restaurantModel.findByIdAndUpdate(
        restaurantId,
        { $pull: { reviews: { _id: reviewId } } },
        { new: true }
      );
      if (!updated) {
        return res.status(404).json({ success: false, message: "Restaurant review not found" });
      }
      return res.json({ success: true, message: "Restaurant review removed" });
    }

    if (id.startsWith("food-")) {
      const [, foodId, reviewId] = id.split("-");
      const updated = await foodModel.findByIdAndUpdate(
        foodId,
        { $pull: { reviews: { _id: reviewId } } },
        { new: true }
      );
      if (!updated) {
        return res.status(404).json({ success: false, message: "Food review not found" });
      }
      return res.json({ success: true, message: "Food review removed" });
    }

    return res.status(400).json({ success: false, message: "Invalid review id" });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ success: false, message: "Error" });
  }
};

const listSupportDeskTickets = async (req, res) => {
  try {
    const complaints = await complaintModel.find({}).sort({ updatedAt: -1 }).limit(500).lean();
    const userIds = [...new Set(complaints.map((row) => String(row?.userId || "").trim()).filter(Boolean))];
    const restaurantIds = [...new Set(complaints.map((row) => String(row?.restaurantId || "").trim()).filter(Boolean))];

    const [users, restaurants] = await Promise.all([
      userIds.length ? userModel.find({ _id: { $in: userIds } }).select("fullName name").lean() : Promise.resolve([]),
      restaurantIds.length ? restaurantModel.find({ _id: { $in: restaurantIds } }).select("name").lean() : Promise.resolve([])
    ]);

    const userNameMap = new Map(
      users.map((user) => [String(user?._id || ""), String(user?.fullName || user?.name || "").trim() || "User"])
    );
    const restaurantNameMap = new Map(
      restaurants.map((restaurant) => [String(restaurant?._id || ""), String(restaurant?.name || "").trim() || "Restaurant"])
    );

    const toPriority = (category = "", status = "") => {
      const categoryValue = String(category || "").toUpperCase();
      const statusValue = String(status || "").toUpperCase();
      if (categoryValue === "ISSUE_REFUND") return "HIGH";
      if (["OPEN", "IN_PROGRESS"].includes(statusValue)) return "MEDIUM";
      return "LOW";
    };

    const data = complaints.map((row) => ({
      id: String(row?._id || ""),
      ticketId: `TKT-${String(row?._id || "").slice(-6).toUpperCase()}`,
      type: String(row?.category || "OTHER").replaceAll("_", " "),
      priority: toPriority(row?.category, row?.status),
      owner: row?.target === "ADMIN" ? "Admin Team" : "Restaurant Team",
      status: String(row?.status || "OPEN").replaceAll("_", " "),
      updatedAt: row?.updatedAt,
      orderId: String(row?.orderId || ""),
      userName: userNameMap.get(String(row?.userId || "").trim()) || "User",
      restaurantName: restaurantNameMap.get(String(row?.restaurantId || "").trim()) || "-",
      target: String(row?.target || "ADMIN"),
      message: String(row?.message || ""),
      messageCount: Array.isArray(row?.supportMessages) ? row.supportMessages.length : 0,
      lastMessage: Array.isArray(row?.supportMessages) && row.supportMessages.length
        ? String(row.supportMessages[row.supportMessages.length - 1]?.message || "")
        : String(row?.message || "")
    }));

    return res.json({ success: true, data });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ success: false, message: "Error" });
  }
};

const listSupportTicketMessages = async (req, res) => {
  try {
    const id = String(req.params?.id || "").trim();
    if (!id) {
      return res.status(400).json({ success: false, message: "Ticket id is required" });
    }

    const complaint = await complaintModel.findById(id).lean();
    if (!complaint) {
      return res.status(404).json({ success: false, message: "Ticket not found" });
    }

    const [user, restaurant] = await Promise.all([
      complaint?.userId ? userModel.findById(complaint.userId).select("fullName name").lean() : Promise.resolve(null),
      complaint?.restaurantId ? restaurantModel.findById(complaint.restaurantId).select("name").lean() : Promise.resolve(null)
    ]);

    const history = Array.isArray(complaint?.supportMessages) ? complaint.supportMessages : [];
    const messages = [...history]
      .sort((a, b) => new Date(a?.createdAt || 0).getTime() - new Date(b?.createdAt || 0).getTime())
      .map((item) => ({
        id: String(item?._id || ""),
        senderType: String(item?.senderType || "system"),
        senderName: String(item?.senderName || ""),
        message: String(item?.message || ""),
        channel: String(item?.channel || "SUPPORT"),
        createdAt: item?.createdAt || null
      }));

    const fallbackMessage = String(complaint?.message || "").trim();
    if (fallbackMessage && !messages.length) {
      messages.push({
        id: "legacy-initial",
        senderType: "user",
        senderName: String(user?.fullName || user?.name || "Customer"),
        message: fallbackMessage,
        channel: "SUPPORT",
        createdAt: complaint?.createdAt || null
      });
    }

    return res.json({
      success: true,
      data: {
        ticket: {
          id: String(complaint?._id || ""),
          ticketId: `TKT-${String(complaint?._id || "").slice(-6).toUpperCase()}`,
          orderId: String(complaint?.orderId || ""),
          category: String(complaint?.category || "OTHER"),
          status: String(complaint?.status || "OPEN"),
          target: String(complaint?.target || "ADMIN"),
          userId: String(complaint?.userId || ""),
          userName: String(user?.fullName || user?.name || "Customer"),
          restaurantId: String(complaint?.restaurantId || ""),
          restaurantName: String(restaurant?.name || "-"),
          image: String(complaint?.image || "")
        },
        messages
      }
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ success: false, message: "Error" });
  }
};

const replySupportTicketToUser = async (req, res) => {
  try {
    const id = String(req.params?.id || "").trim();
    const message = String(req.body?.message || "").trim();

    if (!id) return res.status(400).json({ success: false, message: "Ticket id is required" });
    if (!message) return res.status(400).json({ success: false, message: "Reply message is required" });

    const complaint = await complaintModel.findById(id);
    if (!complaint) {
      return res.status(404).json({ success: false, message: "Ticket not found" });
    }

    if (!Array.isArray(complaint.supportMessages)) {
      complaint.supportMessages = [];
    }

    complaint.supportMessages.push({
      senderType: "admin",
      senderId: String(req.auth?.id || ""),
      senderName: String(req.auth?.email || "Admin"),
      message,
      channel: "REPLY_TO_USER",
      createdAt: new Date()
    });

    if (["OPEN", "CLOSED"].includes(String(complaint.status || "").toUpperCase())) {
      complaint.status = "IN_PROGRESS";
    }

    await complaint.save();

    await pushUserNotification({
      userId: complaint.userId,
      title: "Support reply",
      message: `Support update for order ${String(complaint.orderId || "")} : ${message}`,
      type: "COMPLAINT",
      orderId: complaint.orderId,
      complaintId: complaint._id
    });

    return res.json({ success: true, message: "Reply sent to user" });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ success: false, message: "Error" });
  }
};

const forwardSupportTicketToRestaurant = async (req, res) => {
  try {
    const id = String(req.params?.id || "").trim();
    const message = String(req.body?.message || "").trim();

    if (!id) return res.status(400).json({ success: false, message: "Ticket id is required" });

    const complaint = await complaintModel.findById(id);
    if (!complaint) {
      return res.status(404).json({ success: false, message: "Ticket not found" });
    }

    if (!Array.isArray(complaint.supportMessages)) {
      complaint.supportMessages = [];
    }

    let restaurantId = String(complaint?.restaurantId || "").trim();
    if (!restaurantId && complaint?.orderId) {
      const order = await orderModel.findById(complaint.orderId).select("items").lean();
      const firstItemWithRestaurant = Array.isArray(order?.items)
        ? order.items.find((item) => item?.restaurantId)
        : null;
      restaurantId = String(firstItemWithRestaurant?.restaurantId || "").trim();
      if (restaurantId) {
        complaint.restaurantId = restaurantId;
      }
    }

    if (!restaurantId) {
      return res.status(400).json({ success: false, message: "Restaurant not found for this ticket" });
    }

    const summary = message || String(complaint?.message || "").trim() || "Customer requested support";
    const payload = `Support ticket #${String(complaint?._id || "").slice(-8).toUpperCase()} for order ${String(complaint?.orderId || "")}: ${summary}`;

    const restaurant = await restaurantModel.findByIdAndUpdate(
      restaurantId,
      {
        $push: {
          adminMessages: {
            message: payload,
            sentAt: new Date(),
            sentBy: "Admin",
            senderType: "admin",
            messageType: "text",
            mediaUrl: ""
          }
        }
      },
      { new: true }
    );

    complaint.supportMessages.push({
      senderType: "admin",
      senderId: String(req.auth?.id || ""),
      senderName: String(req.auth?.email || "Admin"),
      message: summary,
      channel: "FORWARDED_TO_RESTAURANT",
      createdAt: new Date()
    });
    complaint.target = "RESTAURANT";
    if (["OPEN", "CLOSED"].includes(String(complaint.status || "").toUpperCase())) {
      complaint.status = "IN_PROGRESS";
    }
    await complaint.save();

    const latest = restaurant?.adminMessages?.[restaurant.adminMessages.length - 1];
    if (latest) {
      emitChatMessage({
        restaurantId,
        message: {
          message: latest.message,
          sentAt: latest.sentAt,
          sentBy: latest.sentBy,
          senderType: latest.senderType,
          messageType: latest.messageType,
          mediaUrl: latest.mediaUrl
        }
      });
    }

    await pushUserNotification({
      userId: complaint.userId,
      title: "Support escalation",
      message: `Your support ticket for order ${String(complaint.orderId || "")} was forwarded to the restaurant team.`,
      type: "COMPLAINT",
      orderId: complaint.orderId,
      complaintId: complaint._id
    });

    return res.json({ success: true, message: "Ticket forwarded to restaurant" });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ success: false, message: "Error" });
  }
};

const reviewOrderComplaint = async (req, res) => {
  try {
    const { id } = req.params;
    const decision = String(req.body?.decision || "").trim().toUpperCase();
    const note = String(req.body?.note || "").trim();
    const allowedDecisions = ["APPROVED", "REJECTED", "REPORT_TO_RESTAURANT", "REPORT_TO_USER"];

    if (!allowedDecisions.includes(decision)) {
      return res.status(400).json({ success: false, message: "Invalid complaint decision" });
    }

    const complaint = await complaintModel.findById(id);
    if (!complaint) {
      return res.status(404).json({ success: false, message: "Complaint not found" });
    }

    const currentStatus = String(complaint.status || "").toUpperCase();
    if (["RESOLVED", "CLOSED"].includes(currentStatus)) {
      return res.status(409).json({ success: false, message: `Complaint already ${currentStatus.toLowerCase()}` });
    }

    const complaintId = String(complaint?._id || id);
    const orderId = String(complaint?.orderId || "");
    const categoryText = String(complaint?.category || "OTHER").replaceAll("_", " ");
    const adminNoteText = note ? `\nAdmin note: ${note}` : "";

    let nextStatus = "IN_PROGRESS";
    if (decision === "APPROVED") nextStatus = "RESOLVED";
    if (decision === "REJECTED") nextStatus = "CLOSED";

    complaint.status = nextStatus;
    complaint.resolutionDecision = decision;
    complaint.resolutionNote = note;
    complaint.reviewedAt = new Date();
    complaint.reviewedBy = String(req.auth?.email || "Admin");
    if (decision === "REPORT_TO_RESTAURANT") {
      complaint.target = "RESTAURANT";
    } else if (decision === "REPORT_TO_USER") {
      complaint.target = "USER";
    }
    await complaint.save();

    if (decision === "APPROVED") {
      await pushUserNotification({
        userId: complaint.userId,
        title: "Refund approved",
        message: `Complaint #${complaintId.slice(-8).toUpperCase()} for order ${orderId} (${categoryText}) was approved for refund.${adminNoteText}`,
        type: "COMPLAINT",
        orderId: complaint.orderId,
        complaintId: complaint._id
      });
    } else if (decision === "REPORT_TO_RESTAURANT") {
      await pushUserNotification({
        userId: complaint.userId,
        title: "Complaint forwarded",
        message: `Complaint #${complaintId.slice(-8).toUpperCase()} for order ${orderId} (${categoryText}) was forwarded to restaurant support.${adminNoteText}`,
        type: "COMPLAINT",
        orderId: complaint.orderId,
        complaintId: complaint._id
      });
    } else if (decision === "REPORT_TO_USER") {
      await pushUserNotification({
        userId: complaint.userId,
        title: "Complaint forwarded",
        message: `Complaint #${complaintId.slice(-8).toUpperCase()} for order ${orderId} (${categoryText}) was forwarded back to you for review.${adminNoteText}`,
        type: "COMPLAINT",
        orderId: complaint.orderId,
        complaintId: complaint._id
      });
    } else {
      await pushUserNotification({
        userId: complaint.userId,
        title: "Complaint update",
        message: `Complaint #${complaintId.slice(-8).toUpperCase()} for order ${orderId} (${categoryText}) was closed by admin.${adminNoteText}`,
        type: "COMPLAINT",
        orderId: complaint.orderId,
        complaintId: complaint._id
      });
    }

    let targetRestaurantId = String(complaint.restaurantId || "").trim();
    if (!targetRestaurantId && complaint.orderId) {
      const order = await orderModel.findById(complaint.orderId).select("items").lean();
      const firstItemWithRestaurant = Array.isArray(order?.items)
        ? order.items.find((item) => item?.restaurantId)
        : null;
      targetRestaurantId = String(firstItemWithRestaurant?.restaurantId || "").trim();
      if (targetRestaurantId) {
        complaint.restaurantId = targetRestaurantId;
        await complaint.save();
      }
    }

    if (targetRestaurantId) {
      const restaurantMessage =
        decision === "APPROVED"
          ? `Complaint #${complaintId.slice(-8).toUpperCase()} for order ${orderId} (${categoryText}) resolved by admin with refund approval.${adminNoteText}`
          : decision === "REPORT_TO_RESTAURANT"
            ? `Complaint #${complaintId.slice(-8).toUpperCase()} for order ${orderId} (${categoryText}) forwarded by admin. Please action from restaurant side.${adminNoteText}`
            : `Complaint #${complaintId.slice(-8).toUpperCase()} for order ${orderId} (${categoryText}) closed by admin.${adminNoteText}`;

      const updatedRestaurant = await restaurantModel.findByIdAndUpdate(
        targetRestaurantId,
        {
          $push: {
            adminMessages: {
              message: restaurantMessage,
              sentAt: new Date(),
              sentBy: "Admin",
              senderType: "admin",
              messageType: "text",
              mediaUrl: ""
            }
          }
        },
        { new: true }
      );

      const latest = updatedRestaurant?.adminMessages?.[updatedRestaurant.adminMessages.length - 1];
      if (latest) {
        emitChatMessage({
          restaurantId: String(targetRestaurantId),
          message: {
            message: latest.message,
            sentAt: latest.sentAt,
            sentBy: latest.sentBy,
            senderType: latest.senderType,
            messageType: latest.messageType,
            mediaUrl: latest.mediaUrl
          }
        });
      }
    }

    await createAuditLog(req, {
      action: "COMPLAINT_REVIEWED",
      target: `complaint:${id}`,
      metadata: { decision, status: nextStatus }
    });

    return res.json({ success: true, message: "Complaint reviewed", data: complaint });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ success: false, message: "Error" });
  }
};

const getAdminAnalytics = async (req, res) => {
  try {
    const orders = await orderModel.find({}).lean();
    const complaints = await complaintModel.find({}).lean();
    
    // Total Orders
    const totalOrders = orders.length;
    
    // Revenue tracking (completed payments only for delivered/completed)
    const revenue = orders.reduce((sum, o) => {
       if (o.payment || String(o.status || "").toUpperCase() === "DELIVERED") {
          return sum + Number(o.amount || 0);
       }
       return sum;
    }, 0);
    
    // Complaints resolution
    const resolvedComplaints = complaints.filter(c => 
      c.status === "CLOSED" || c.status === "RESOLVED" || c.resolutionDecision === "APPROVED"
    ).length;
    
    const resolutionRate = complaints.length > 0 ? ((resolvedComplaints / complaints.length) * 100).toFixed(1) : 100;
    
    // Delayed orders tracking
    const delayedOrders = orders.filter(o => {
      const deliveryStatus = String(o.deliveryStatus || "").toLowerCase();
      if (!deliveryStatus.includes("delivered") && !deliveryStatus.includes("cancel")) {
         const createdAt = new Date(o.date || o.createdAt);
         const now = new Date();
         const diffMinutes = (now - createdAt) / 1000 / 60;
         return diffMinutes > 60; 
      }
      return false;
    }).length;

    // Real-Time Trend Mapping (7 Days grouping)
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const trendMap = { 'Mon': {orders:0, rev:0}, 'Tue': {orders:0, rev:0}, 'Wed': {orders:0, rev:0}, 'Thu': {orders:0, rev:0}, 'Fri': {orders:0, rev:0}, 'Sat': {orders:0, rev:0}, 'Sun': {orders:0, rev:0} };
    
    orders.forEach(o => {
      const d = new Date(o.date || o.createdAt);
      const dayName = days[d.getDay()];
      trendMap[dayName].orders += 1;
      const isCompleted = o.payment || String(o.status || "").toUpperCase() === "DELIVERED";
      if (isCompleted) {
        trendMap[dayName].rev += Number(o.amount || 0);
      }
    });

    const trendData = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(day => ({
        name: day,
        revenue: trendMap[day].rev,
        orders: trendMap[day].orders
    }));

    const data = [{
       totalOrders,
       revenue,
       resolutionRate,
       delayedOrders,
       peakHours: "12:00 - 15:00, 19:30 - 22:30",
       topZone: "Downtown Region",
       trendData,
       slaData: [
         { name: 'Resolved', value: resolvedComplaints },
         { name: 'Pending', value: Math.max(0, complaints.length - resolvedComplaints) }
       ]
    }];

    return res.json({ success: true, data });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ success: false, message: "Error loading analytics" });
  }
};

const listRestaurants = async (req, res) => {
  try {
    const restaurants = await restaurantModel.find({}).sort({ createdAt: -1 });

    const resolveCity = (address) => {
      if (!address) return "-";
      if (typeof address === "string") {
        return address?.split(",")?.slice(-1)?.[0]?.trim() || "-";
      }
      return address.district || "-";
    }

    const formatAddress = (address) => {
      if (!address) return "-";
      if (typeof address === "string") return address;
      const { housePlotNumber, street, district, state, pincode } = address;
      return [housePlotNumber, street, district, state, pincode].filter(Boolean).join(", ");
    }

    const data = restaurants.map((item) => ({
      id: item._id,
      name: item.name,
      city: resolveCity(item.address),
      rating: item.rating || 0,
      status: item.status,
      email: item.email,
      phone: item.phone,
      cuisine: item.cuisine || "-",
      operatingHours: item.operatingHours || "-",
      deliveryRadiusKm: item.deliveryRadiusKm ?? 0,
      isOpen: !!item.isOpen,
      address: formatAddress(item.address),
      addressDetails: item.address,
      logo: item.logo,
      adminMessages: Array.isArray(item.adminMessages)
        ? item.adminMessages.slice(-30).reverse().map((msg) => ({
            message: msg.message,
            sentAt: msg.sentAt,
            sentBy: msg.sentBy,
            senderType: msg.senderType || "admin",
            messageType: msg.messageType || "text",
            mediaUrl: msg.mediaUrl || ""
          }))
        : [],
      createdAt: item.createdAt,
      updatedAt: item.updatedAt
    }));

    return res.json({ success: true, data });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ success: false, message: "Error" });
  }
};

const updateRestaurantApproval = async (req, res) => {
  try {
    const { id } = req.params;
    const { approved } = req.body;

    const status = approved ? "ACTIVE" : "SUSPENDED";
    const statusMessage = approved
      ? "Your restaurant status has been approved by admin."
      : "Your restaurant status has been disapproved by admin.";

    const updated = await restaurantModel.findByIdAndUpdate(
      id,
      {
        status,
        $push: {
          adminMessages: {
            message: statusMessage,
            sentAt: new Date(),
            sentBy: "Admin",
            senderType: "admin",
            messageType: "text",
            mediaUrl: ""
          }
        }
      },
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({ success: false, message: "Restaurant not found" });
    }

    const latest = updated.adminMessages?.[updated.adminMessages.length - 1];
    emitChatMessage({
      restaurantId: id,
      message: {
        message: latest?.message || statusMessage,
        sentAt: latest?.sentAt || new Date(),
        sentBy: latest?.sentBy || "Admin",
        senderType: "admin",
        messageType: "text",
        mediaUrl: ""
      }
    });

    await createAuditLog(req, {
      action: approved ? "RESTAURANT_APPROVED" : "RESTAURANT_DISAPPROVED",
      target: `restaurant:${id}`,
      metadata: { status }
    });

    return res.json({ success: true, message: "Restaurant updated", data: updated });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ success: false, message: "Error" });
  }
};

const updateRestaurantStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const allowedStatuses = ["PENDING_APPROVAL", "ACTIVE", "SUSPENDED"];
    const status = String(req.body?.status || "").trim();

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: "Invalid status" });
    }

    const updated = await restaurantModel.findByIdAndUpdate(
      id,
      {
        $set: { status },
        $push: {
          adminMessages: {
            message:
              status === "ACTIVE"
                ? "Your restaurant status has been approved by admin."
                : status === "SUSPENDED"
                  ? "Your restaurant status has been disapproved by admin."
                  : "Your restaurant status has been moved to pending approval by admin.",
            sentAt: new Date(),
            sentBy: "Admin",
            senderType: "admin",
            messageType: "text",
            mediaUrl: ""
          }
        }
      },
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({ success: false, message: "Restaurant not found" });
    }

    const latest = updated.adminMessages?.[updated.adminMessages.length - 1];
    emitChatMessage({
      restaurantId: id,
      message: {
        message: latest?.message || "Restaurant status updated by admin.",
        sentAt: latest?.sentAt || new Date(),
        sentBy: latest?.sentBy || "Admin",
        senderType: "admin",
        messageType: "text",
        mediaUrl: ""
      }
    });

    await createAuditLog(req, {
      action: "RESTAURANT_STATUS_UPDATED",
      target: `restaurant:${id}`,
      metadata: { status }
    });

    return res.json({ success: true, message: "Restaurant status updated", data: updated });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ success: false, message: "Error" });
  }
};

const notifyRestaurant = async (req, res) => {
  try {
    const { id } = req.params;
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

    const updated = await restaurantModel.findByIdAndUpdate(
      id,
      {
        $push: {
          adminMessages: {
            message,
            sentAt: new Date(),
            sentBy: "Admin",
            senderType: "admin",
            messageType,
            mediaUrl
          }
        }
      },
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({ success: false, message: "Restaurant not found" });
    }

    const latest = updated.adminMessages?.[updated.adminMessages.length - 1];
    emitChatMessage({
      restaurantId: id,
      message: {
        message: latest?.message || message,
        sentAt: latest?.sentAt || new Date(),
        sentBy: latest?.sentBy || "Admin",
        senderType: "admin",
        messageType: latest?.messageType || messageType,
        mediaUrl: latest?.mediaUrl || mediaUrl
      }
    });

    await createAuditLog(req, {
      action: "RESTAURANT_NOTIFIED",
      target: `restaurant:${id}`,
      metadata: { messageType, hasMedia: Boolean(mediaUrl) }
    });

    return res.json({ success: true, message: "Message sent", data: updated.adminMessages?.slice(-10).reverse() || [] });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ success: false, message: "Error" });
  }
};

const listInventoryCatalog = async (req, res) => {
  try {
    const rows = await inventoryCatalogModel
      .find({ isDeleted: false })
      .sort({ category: 1, name: 1 });

    return res.json({ success: true, data: rows });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ success: false, message: "Error" });
  }
};

const createInventoryCatalogItem = async (req, res) => {
  try {
    const name = String(req.body?.name || "").trim();
    const category = String(req.body?.category || "").trim();
    const unit = String(req.body?.unit || "").trim();
    const price = Number(req.body?.price);

    if (!name || !category || !unit || !Number.isFinite(price) || price < 0) {
      return res.status(400).json({ success: false, message: "name, category, unit and valid price are required" });
    }

    const row = await inventoryCatalogModel.findOneAndUpdate(
      { name, category, unit },
      { $set: { price, isDeleted: false } },
      { upsert: true, new: true }
    );

    await createAuditLog(req, {
      action: "INVENTORY_CATALOG_ITEM_CREATED",
      target: `inventory:${row?._id || name}`,
      metadata: { name, category, unit, price }
    });

    return res.status(201).json({ success: true, data: row });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ success: false, message: "Error" });
  }
};

const updateInventoryCatalogItem = async (req, res) => {
  try {
    const { id } = req.params;
    const payload = {};

    if (typeof req.body?.name === "string") payload.name = req.body.name.trim();
    if (typeof req.body?.category === "string") payload.category = req.body.category.trim();
    if (typeof req.body?.unit === "string") payload.unit = req.body.unit.trim();
    if ("price" in req.body) {
      const price = Number(req.body.price);
      if (!Number.isFinite(price) || price < 0) {
        return res.status(400).json({ success: false, message: "Invalid price" });
      }
      payload.price = price;
    }

    const updated = await inventoryCatalogModel.findByIdAndUpdate(
      id,
      { $set: { ...payload, isDeleted: false } },
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({ success: false, message: "Inventory item not found" });
    }

    await createAuditLog(req, {
      action: "INVENTORY_CATALOG_ITEM_UPDATED",
      target: `inventory:${id}`,
      metadata: { updatedKeys: Object.keys(payload) }
    });

    return res.json({ success: true, data: updated });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ success: false, message: "Error" });
  }
};

const removeInventoryCatalogItem = async (req, res) => {
  try {
    const { id } = req.params;
    const updated = await inventoryCatalogModel.findByIdAndUpdate(
      id,
      { $set: { isDeleted: true } },
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({ success: false, message: "Inventory item not found" });
    }

    await createAuditLog(req, {
      action: "INVENTORY_CATALOG_ITEM_REMOVED",
      target: `inventory:${id}`
    });

    return res.json({ success: true, message: "Inventory item removed" });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ success: false, message: "Error" });
  }
};

const syncInventoryCatalog = async (req, res) => {
  try {
    const items = Array.isArray(req.body?.items) ? req.body.items : [];
    if (!items.length) {
      return res.status(400).json({ success: false, message: "items array is required" });
    }

    const operations = items
      .filter((item) => item && item.name && item.category && item.unit)
      .map((item) => ({
        updateOne: {
          filter: {
            name: String(item.name).trim(),
            category: String(item.category).trim(),
            unit: String(item.unit).trim()
          },
          update: {
            $set: {
              price: Number(item.price) || 0,
              isDeleted: false
            }
          },
          upsert: true
        }
      }));

    const result = await inventoryCatalogModel.bulkWrite(operations, { ordered: false });

    await createAuditLog(req, {
      action: "INVENTORY_CATALOG_SYNCED",
      target: "inventory-catalog",
      metadata: { received: items.length, processed: operations.length }
    });

    return res.json({
      success: true,
      message: "Inventory catalog synced",
      data: {
        received: items.length,
        processed: operations.length,
        inserted: result.upsertedCount || 0,
        updated: result.modifiedCount || 0,
        matched: result.matchedCount || 0
      }
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ success: false, message: "Error" });
  }
};

export {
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
};
