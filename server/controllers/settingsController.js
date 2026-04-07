import platformSettingsModel from "../models/platformSettingsModel.js";
import { createAuditLog } from "../utils/audit.js";

const ALLOWED_KEYS = [
  "platformName",
  "supportEmail",
  "supportPhone",
  "commissionRate",
  "deliveryChargeBase",
  "deliveryFeePerKm",
  "minOrderValue",
  "freeDeliveryAbove",
  "taxRate",
  "maxOrdersPerDeliveryPartner",
  "orderAutoCancelMinutes",
  "featureLiveTracking",
  "featureWallet",
  "featureSurgePricing",
  "featureGeoFencing",
  "featureFraudDetection",
  "autoAssignOrders",
  "requireOtpAtDelivery",
  "maintenanceMode"
];

const toNumberIfNeeded = (key, value) => {
  const numericKeys = new Set([
    "commissionRate",
    "deliveryChargeBase",
    "deliveryFeePerKm",
    "minOrderValue",
    "freeDeliveryAbove",
    "taxRate",
    "maxOrdersPerDeliveryPartner",
    "orderAutoCancelMinutes"
  ]);

  if (!numericKeys.has(key)) return value;

  const numericValue = Number(value);
  if (!Number.isFinite(numericValue)) return null;
  return numericValue;
};

const getAdminSettings = async (req, res) => {
  try {
    let settings = await platformSettingsModel.findOne({ singleton: "platform" }).lean();

    if (!settings) {
      settings = await platformSettingsModel.create({ singleton: "platform" });
      settings = settings.toObject();
    }

    await createAuditLog(req, {
      action: "SETTINGS_VIEWED",
      target: "platform-settings"
    });

    return res.json({ success: true, data: settings });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ success: false, message: "Error" });
  }
};

const updateAdminSettings = async (req, res) => {
  try {
    const payload = {};

    for (const key of ALLOWED_KEYS) {
      if (!(key in req.body)) continue;
      const value = toNumberIfNeeded(key, req.body[key]);
      if (value === null) {
        return res.status(400).json({ success: false, message: `Invalid value for ${key}` });
      }
      payload[key] = value;
    }

    const updated = await platformSettingsModel.findOneAndUpdate(
      { singleton: "platform" },
      { $set: payload, $setOnInsert: { singleton: "platform" } },
      { upsert: true, new: true }
    ).lean();

    await createAuditLog(req, {
      action: "SETTINGS_UPDATED",
      target: "platform-settings",
      metadata: { changedKeys: Object.keys(payload) }
    });

    return res.json({ success: true, message: "Settings updated", data: updated });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ success: false, message: "Error" });
  }
};

export { getAdminSettings, updateAdminSettings };
