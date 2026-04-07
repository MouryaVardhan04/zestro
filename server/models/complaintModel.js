import mongoose from "mongoose";

const supportMessageSchema = new mongoose.Schema(
  {
    senderType: { type: String, enum: ["user", "admin", "restaurant", "system"], default: "system" },
    senderId: { type: String, default: "" },
    senderName: { type: String, default: "" },
    message: { type: String, default: "", trim: true },
    channel: {
      type: String,
      enum: ["SUPPORT", "REPLY_TO_USER", "FORWARDED_TO_RESTAURANT", "SYSTEM"],
      default: "SUPPORT"
    },
    createdAt: { type: Date, default: Date.now }
  },
  { _id: true }
);

const complaintSchema = new mongoose.Schema(
  {
    orderId: { type: String, required: true, index: true },
    userId: { type: String, required: true, index: true },
    restaurantId: { type: String, default: "", index: true },
    target: { type: String, enum: ["ADMIN", "RESTAURANT"], required: true },
    category: {
      type: String,
      enum: ["DELIVERY_LATE", "HOSPITALITY", "FOOD_QUALITY", "ISSUE_REFUND", "OTHER"],
      required: true
    },
    message: { type: String, default: "", trim: true },
    image: { type: String, default: "" },
    status: { type: String, enum: ["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"], default: "OPEN" },
    resolutionDecision: { type: String, enum: ["", "APPROVED", "REJECTED", "REPORT_TO_RESTAURANT"], default: "" },
    resolutionNote: { type: String, default: "" },
    reviewedBy: { type: String, default: "" },
    reviewedAt: { type: Date, default: null },
    restaurantReply: { type: String, default: "" },
    restaurantRepliedAt: { type: Date, default: null },
    supportMessages: { type: [supportMessageSchema], default: [] },
    metadata: {
      source: { type: String, default: "MY_ORDERS" }
    }
  },
  { timestamps: true }
);

complaintSchema.index({ orderId: 1, userId: 1 }, { unique: true });

const complaintModel = mongoose.models.complaint || mongoose.model("complaint", complaintSchema);

export default complaintModel;
