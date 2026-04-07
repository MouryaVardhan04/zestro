import couponModel from "../models/couponModel.js";
import orderModel from "../models/orderModel.js";
import jwt from "jsonwebtoken";

const normalizeStringArray = (value) => {
  if (Array.isArray(value)) return value.filter(Boolean);
  if (typeof value === "string") {
    return value
      .split(",")
      .map((v) => v.trim())
      .filter(Boolean);
  }
  return [];
};

const listRestaurantCoupons = async (req, res) => {
  try {
    let coupons = await couponModel
      .find({
        "status.isDeleted": false,
        $or: [
          { restaurantId: req.auth.id },
          { "metadata.createdBy": String(req.auth.id) }
        ]
      })
      .sort({ createdAt: -1 });

    if (!coupons.length) {
      coupons = await couponModel
        .find({ "status.isDeleted": false })
        .sort({ createdAt: -1 });
    }

    return res.json({ success: true, data: coupons });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ success: false, message: "Error" });
  }
};

const listPublicCoupons = async (req, res) => {
  try {
    const requestedRestaurantId = String(req.query?.restaurantId || "").trim();
    const requestToken = req.headers?.token;
    let userId = "";

    if (requestToken) {
      try {
        const decoded = jwt.verify(requestToken, process.env.JWT_SECRET);
        userId = String(decoded?.id || "").trim();
      } catch {
        userId = "";
      }
    }

    const query = {
      "status.isDeleted": false,
      "status.isActive": true
    };

    if (requestedRestaurantId) {
      query.restaurantId = requestedRestaurantId;
    }

    const coupons = await couponModel
      .find(query)
      .sort({ updatedAt: -1, createdAt: -1 })
      .select("restaurantId code title description discount conditions usage validity status")
      .lean();

    const now = new Date();
    const dayMap = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
    const today = dayMap[now.getDay()];

    const usageRows = userId
      ? await orderModel.aggregate([
          {
            $match: {
              userId,
              payment: true,
              status: { $nin: ["REJECTED", "CANCELLED"] },
              appliedCouponCode: { $exists: true, $ne: "" }
            }
          },
          {
            $group: {
              _id: "$appliedCouponCode",
              count: { $sum: 1 }
            }
          }
        ])
      : [];

    const usageByCode = usageRows.reduce((acc, row) => {
      acc[String(row?._id || "").toUpperCase()] = Number(row?.count || 0);
      return acc;
    }, {});

    const normalizedCoupons = coupons
      .map((coupon) => {
        const totalLimit = Number(coupon?.usage?.totalLimit || 0);
        const usedCount = Number(coupon?.usage?.usedCount || 0);
        const perUserLimit = Number(coupon?.usage?.perUserLimit || 0);
        const code = String(coupon?.code || "").toUpperCase();
        const userUsedCount = Number(usageByCode[code] || 0);

        const startDate = coupon?.validity?.startDate ? new Date(coupon.validity.startDate) : null;
        const endDate = coupon?.validity?.endDate ? new Date(coupon.validity.endDate) : null;
        const validDays = Array.isArray(coupon?.validity?.validDays) ? coupon.validity.validDays : [];
        const withinDateRange = (!startDate || startDate <= now) && (!endDate || endDate >= now);
        const validOnDay = !validDays.length || validDays.includes(today);

        const hasTotalAvailability = totalLimit <= 0 || usedCount < totalLimit;
        const hasPerUserAvailability = !userId || perUserLimit <= 0 || userUsedCount < perUserLimit;

        return {
          ...coupon,
          usage: {
            ...coupon.usage,
            currentAvailable: totalLimit > 0 ? Math.max(totalLimit - usedCount, 0) : null,
            userUsedCount,
            userRemaining: perUserLimit > 0 ? Math.max(perUserLimit - userUsedCount, 0) : null
          },
          _isAvailableNow: withinDateRange && validOnDay && hasTotalAvailability && hasPerUserAvailability
        };
      })
      .filter((coupon) => coupon._isAvailableNow)
      .map(({ _isAvailableNow, ...coupon }) => coupon);

    return res.json({ success: true, data: normalizedCoupons });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ success: false, message: "Error" });
  }
};

const createRestaurantCoupon = async (req, res) => {
  try {
    const code = String(req.body?.code || "").trim().toUpperCase();
    const title = String(req.body?.title || "").trim();

    if (!code || !title) {
      return res.status(400).json({ success: false, message: "Code and title are required" });
    }

    const existing = await couponModel.findOne({ restaurantId: req.auth.id, code, "status.isDeleted": false });
    if (existing) {
      return res.status(409).json({ success: false, message: "Coupon code already exists" });
    }

    const payload = {
      restaurantId: req.auth.id,
      code,
      title,
      description: req.body?.description || "",
      discount: {
        type: req.body?.discount?.type || "PERCENTAGE",
        value: Number(req.body?.discount?.value || 0),
        maxDiscount: Number(req.body?.discount?.maxDiscount || 0)
      },
      conditions: {
        minOrderValue: Number(req.body?.conditions?.minOrderValue || 0),
        applicableCategories: normalizeStringArray(req.body?.conditions?.applicableCategories),
        applicableRestaurants: normalizeStringArray(req.body?.conditions?.applicableRestaurants),
        userType: req.body?.conditions?.userType || "ALL",
        paymentMethods: normalizeStringArray(req.body?.conditions?.paymentMethods || ["CARD", "UPI", "COD"])
      },
      usage: {
        totalLimit: Number(req.body?.usage?.totalLimit || 0),
        usedCount: Number(req.body?.usage?.usedCount || 0),
        perUserLimit: Number(req.body?.usage?.perUserLimit || 1)
      },
      validity: {
        startDate: req.body?.validity?.startDate ? new Date(req.body.validity.startDate) : new Date(),
        endDate: req.body?.validity?.endDate ? new Date(req.body.validity.endDate) : new Date(),
        validDays: normalizeStringArray(req.body?.validity?.validDays)
      },
      status: {
        isActive: Boolean(req.body?.status?.isActive ?? true),
        isDeleted: false
      },
      metadata: {
        createdBy: String(req.auth.id),
        createdAt: new Date(),
        updatedAt: new Date()
      }
    };

    const created = await couponModel.create(payload);
    return res.status(201).json({ success: true, message: "Coupon created", data: created });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ success: false, message: "Error" });
  }
};

const updateRestaurantCoupon = async (req, res) => {
  try {
    const { id } = req.params;
    const existing = await couponModel.findOne({ _id: id, restaurantId: req.auth.id, "status.isDeleted": false });
    if (!existing) {
      return res.status(404).json({ success: false, message: "Coupon not found" });
    }

    if (req.body?.code) {
      const newCode = String(req.body.code).trim().toUpperCase();
      const duplicate = await couponModel.findOne({
        _id: { $ne: id },
        restaurantId: req.auth.id,
        code: newCode,
        "status.isDeleted": false
      });
      if (duplicate) {
        return res.status(409).json({ success: false, message: "Coupon code already exists" });
      }
      existing.code = newCode;
    }

    if ("title" in req.body) existing.title = String(req.body.title || "").trim();
    if ("description" in req.body) existing.description = String(req.body.description || "");

    if (req.body?.discount) {
      existing.discount.type = req.body.discount.type || existing.discount.type;
      existing.discount.value = Number(req.body.discount.value ?? existing.discount.value);
      existing.discount.maxDiscount = Number(req.body.discount.maxDiscount ?? existing.discount.maxDiscount);
    }

    if (req.body?.conditions) {
      if ("minOrderValue" in req.body.conditions) existing.conditions.minOrderValue = Number(req.body.conditions.minOrderValue || 0);
      if ("applicableCategories" in req.body.conditions) existing.conditions.applicableCategories = normalizeStringArray(req.body.conditions.applicableCategories);
      if ("applicableRestaurants" in req.body.conditions) existing.conditions.applicableRestaurants = normalizeStringArray(req.body.conditions.applicableRestaurants);
      if ("userType" in req.body.conditions) existing.conditions.userType = req.body.conditions.userType || "ALL";
      if ("paymentMethods" in req.body.conditions) existing.conditions.paymentMethods = normalizeStringArray(req.body.conditions.paymentMethods);
    }

    if (req.body?.usage) {
      if ("totalLimit" in req.body.usage) existing.usage.totalLimit = Number(req.body.usage.totalLimit || 0);
      if ("usedCount" in req.body.usage) existing.usage.usedCount = Number(req.body.usage.usedCount || 0);
      if ("perUserLimit" in req.body.usage) existing.usage.perUserLimit = Number(req.body.usage.perUserLimit || 1);
    }

    if (req.body?.validity) {
      if ("startDate" in req.body.validity) existing.validity.startDate = new Date(req.body.validity.startDate);
      if ("endDate" in req.body.validity) existing.validity.endDate = new Date(req.body.validity.endDate);
      if ("validDays" in req.body.validity) existing.validity.validDays = normalizeStringArray(req.body.validity.validDays);
    }

    if (req.body?.status) {
      if ("isActive" in req.body.status) existing.status.isActive = Boolean(req.body.status.isActive);
      if ("isDeleted" in req.body.status) existing.status.isDeleted = Boolean(req.body.status.isDeleted);
    }

    existing.metadata.updatedAt = new Date();
    await existing.save();

    return res.json({ success: true, message: "Coupon updated", data: existing });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ success: false, message: "Error" });
  }
};

const removeRestaurantCoupon = async (req, res) => {
  try {
    const { id } = req.params;

    const coupon = await couponModel.findOneAndUpdate(
      { _id: id, restaurantId: req.auth.id, "status.isDeleted": false },
      {
        $set: {
          "status.isDeleted": true,
          "status.isActive": false,
          "metadata.updatedAt": new Date()
        }
      },
      { new: true }
    );

    if (!coupon) {
      return res.status(404).json({ success: false, message: "Coupon not found" });
    }

    return res.json({ success: true, message: "Coupon deleted" });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ success: false, message: "Error" });
  }
};

export { listRestaurantCoupons, listPublicCoupons, createRestaurantCoupon, updateRestaurantCoupon, removeRestaurantCoupon };
