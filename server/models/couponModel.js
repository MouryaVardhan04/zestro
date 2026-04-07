import mongoose from "mongoose";

const couponSchema = new mongoose.Schema(
  {
    restaurantId: { type: mongoose.Schema.Types.ObjectId, ref: "restaurant", required: true, index: true },
    code: { type: String, required: true, trim: true, uppercase: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: "", trim: true },

    discount: {
      type: {
        type: String,
        enum: ["FLAT", "PERCENTAGE", "FREE_DELIVERY"],
        default: "PERCENTAGE"
      },
      value: { type: Number, default: 0 },
      maxDiscount: { type: Number, default: 0 }
    },

    conditions: {
      minOrderValue: { type: Number, default: 0 },
      applicableCategories: { type: [String], default: [] },
      applicableRestaurants: { type: [String], default: [] },
      userType: { type: String, enum: ["ALL", "NEW_USER", "EXISTING_USER"], default: "ALL" },
      paymentMethods: { type: [String], default: ["CARD", "UPI", "COD"] }
    },

    usage: {
      totalLimit: { type: Number, default: 0 },
      usedCount: { type: Number, default: 0 },
      perUserLimit: { type: Number, default: 1 }
    },

    validity: {
      startDate: { type: Date, default: Date.now },
      endDate: { type: Date, default: Date.now },
      validDays: {
        type: [String],
        default: [],
        enum: ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"]
      }
    },

    status: {
      isActive: { type: Boolean, default: true },
      isDeleted: { type: Boolean, default: false }
    },

    metadata: {
      createdBy: { type: String, required: true },
      createdAt: { type: Date, default: Date.now },
      updatedAt: { type: Date, default: Date.now }
    }
  },
  { timestamps: true }
);

couponSchema.index({ restaurantId: 1, code: 1 }, { unique: true });

const couponModel = mongoose.models.coupon || mongoose.model("coupon", couponSchema);

export default couponModel;
