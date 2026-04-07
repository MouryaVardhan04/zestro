import mongoose from "mongoose";

const restaurantSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    phone: { type: String, default: "" },
    cuisine: { type: String, default: "" },
    description: { type: String, default: "" },
    tags: { type: [String], default: [] },
    operatingHours: { type: String, default: "" },
    deliveryRadiusKm: { type: Number, default: 5 },
    isOpen: { type: Boolean, default: true },
    isDiningAvailable: { type: Boolean, default: true },
    city: { type: String, default: "", trim: true, lowercase: true, index: true },
    address: {
      housePlotNumber: { type: String, required: true },
      street: { type: String, required: true },
      district: { type: String, required: true },
      city: { type: String, default: "" },
      state: { type: String, required: true },
      pincode: { type: String, required: true }
    },
    logo: { type: String, required: true },
    status: { type: String, enum: ["PENDING_APPROVAL", "ACTIVE", "SUSPENDED"], default: "PENDING_APPROVAL" },
    reviews: [
      {
        userId: { type: String, default: "" },
        userName: { type: String, default: "Guest" },
        rating: { type: Number, min: 1, max: 5, required: true },
        comment: { type: String, default: "" },
        replyText: { type: String, default: "" },
        repliedAt: { type: Date, default: null },
        reported: { type: Boolean, default: false },
        createdAt: { type: Date, default: Date.now }
      }
    ],
    adminMessages: [
      {
        message: { type: String, default: "" },
        sentAt: { type: Date, default: Date.now },
        sentBy: { type: String, default: "admin" },
        senderType: { type: String, enum: ["admin", "restaurant", "user"], default: "admin" },
        messageType: { type: String, enum: ["text", "image", "video"], default: "text" },
        mediaUrl: { type: String, default: "" }
      }
    ]
  },
  { timestamps: true }
)

const restaurantModel = mongoose.models.restaurant || mongoose.model("restaurant", restaurantSchema)

export default restaurantModel
