import mongoose from "mongoose";

const platformSettingsSchema = new mongoose.Schema(
  {
    singleton: { type: String, default: "platform", unique: true },
    platformName: { type: String, default: "Food Delivery Platform" },
    supportEmail: { type: String, default: "support@food.app" },
    supportPhone: { type: String, default: "+91 90000 00000" },

    commissionRate: { type: Number, default: 18 },
    deliveryChargeBase: { type: Number, default: 25 },
    deliveryFeePerKm: { type: Number, default: 6 },
    minOrderValue: { type: Number, default: 99 },
    freeDeliveryAbove: { type: Number, default: 399 },
    taxRate: { type: Number, default: 5 },

    maxOrdersPerDeliveryPartner: { type: Number, default: 4 },
    orderAutoCancelMinutes: { type: Number, default: 25 },

    featureLiveTracking: { type: Boolean, default: true },
    featureWallet: { type: Boolean, default: true },
    featureSurgePricing: { type: Boolean, default: true },
    featureGeoFencing: { type: Boolean, default: false },
    featureFraudDetection: { type: Boolean, default: true },

    autoAssignOrders: { type: Boolean, default: true },
    requireOtpAtDelivery: { type: Boolean, default: true },
    maintenanceMode: { type: Boolean, default: false }
  },
  { timestamps: true }
);

const platformSettingsModel =
  mongoose.models.platform_settings ||
  mongoose.model("platform_settings", platformSettingsSchema);

export default platformSettingsModel;
