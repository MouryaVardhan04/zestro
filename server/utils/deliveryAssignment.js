import orderModel from "../models/orderModel.js";
import deliveryPartnerModel from "../models/deliveryPartnerModel.js";
import restaurantModel from "../models/restaurantModel.js";
import { getIO } from "./socket.js";

const ASSIGNMENT_RESPONSE_WINDOW_MS = 90 * 1000;

const getRestaurantIdFromItems = (items = []) => {
  if (!Array.isArray(items)) return "";
  const firstWithRestaurant = items.find((item) => item?.restaurantId);
  return String(firstWithRestaurant?.restaurantId || "").trim();
};

const normalizeCity = (value = "") => String(value || "").trim().toLowerCase();

const resolveRestaurantCity = (address) => {
  if (!address) return "";
  if (typeof address === "string") {
    const parts = address.split(",").map((part) => part.trim()).filter(Boolean);
    return parts.length ? parts[parts.length - 1] : "";
  }
  return String(address.city || address.district || "").trim();
};

const partnerAvailabilityQuery = ({ excludedPartnerIds = [], city = "" }) => {
  const query = {
    role: "delivery_partner",
    isVerified: true,
    currentOrderId: null  // Keep this to avoid assigning to busy partners
    // Removed isOnline, isAvailable, and city filter for testing
  };

  // Removed city filter
  // const normalizedCity = normalizeCity(city);
  // if (normalizedCity) {
  //   query.city = normalizedCity;
  // }

  if (excludedPartnerIds.length) {
    query._id = { $nin: excludedPartnerIds };
  }

  return query;
};

const assignPartnerToOrder = async ({ orderId, excludedPartnerIds = [] }) => {
  const order = await orderModel.findById(orderId);
  if (!order) {
    return { assigned: false, reason: "ORDER_NOT_FOUND" };
  }

  const hasActivePartner =
    order.partnerId &&
    ["ASSIGNED", "ACCEPTED"].includes(String(order.assignmentStatus || "").toUpperCase()) &&
    ["assigned", "accepted", "arrived_at_restaurant", "picked_up", "out_for_delivery"].includes(
      String(order.deliveryStatus || "").toLowerCase()
    );

  if (hasActivePartner) {
    return { assigned: true, reason: "ALREADY_ASSIGNED", partnerId: String(order.partnerId), order };
  }

  const now = new Date();

  const restaurantId = getRestaurantIdFromItems(order.items) || order.restaurantId;
  const restaurant = restaurantId ? await restaurantModel.findById(restaurantId).lean() : null;
  const restaurantCity = resolveRestaurantCity(restaurant?.address || "");

  const partner = await deliveryPartnerModel.findOneAndUpdate(
    partnerAvailabilityQuery({ excludedPartnerIds, city: restaurantCity }),
    {
      $set: {
        isAvailable: false,
        currentOrderId: order._id,
        updatedAt: now
      }
    },
    {
      new: true,
      sort: {
        totalDeliveries: 1,
        updatedAt: 1,
        createdAt: 1
      }
    }
  );

  if (!partner) {
    await orderModel.findByIdAndUpdate(order._id, {
      $set: {
        restaurantId,
        assignmentStatus: "UNASSIGNED",
        partnerId: null,
        assignmentRequestedAt: null,
        assignmentExpiresAt: null,
        deliveryStatus: "unassigned"
      }
    });

    return { assigned: false, reason: "NO_AVAILABLE_PARTNER" };
  }

  const expiresAt = new Date(now.getTime() + ASSIGNMENT_RESPONSE_WINDOW_MS);

  const updatedOrder = await orderModel.findByIdAndUpdate(
    order._id,
    {
      $set: {
        restaurantId,
        partnerId: partner._id,
        assignmentStatus: "ASSIGNED",
        assignmentRequestedAt: now,
        assignmentExpiresAt: expiresAt,
        deliveryStatus: "assigned",
        "deliveryTimeline.assignedAt": now
      }
    },
    { new: true }
  );

  const io = getIO();
  if (io) {
    io.to(`partner:${String(partner._id)}`).emit("partner:order_request", {
      orderId: String(updatedOrder?._id || order._id),
      assignmentExpiresAt: expiresAt,
      amount: Number(updatedOrder?.amount || 0),
      restaurantId,
      restaurantName: String(restaurant?.name || ""),
      restaurantCity: restaurantCity,
      deliveryStatus: "assigned"
    });
  }

  return {
    assigned: true,
    partnerId: String(partner._id),
    order: updatedOrder
  };
};

export {
  ASSIGNMENT_RESPONSE_WINDOW_MS,
  getRestaurantIdFromItems,
  assignPartnerToOrder
};
