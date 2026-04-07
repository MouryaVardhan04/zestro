import mongoose from "mongoose";

const bankDetailsSchema = new mongoose.Schema(
  {
    accountHolderName: { type: String, default: "", trim: true },
    accountNumber: { type: String, default: "", trim: true },
    ifsc: { type: String, default: "", trim: true, uppercase: true },
    upiId: { type: String, default: "", trim: true }
  },
  { _id: false }
);

const addressSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ["Home", "Work", "Other"], default: "Home" },
    addressType: { type: String, enum: ["Home", "Work", "Other"], default: "Home" },
    fullName: { type: String, default: "" },
    phone: { type: String, default: "" },
    houseNo: { type: String, default: "" },
    street: { type: String, default: "" },
    fullAddress: { type: String, default: "" },
    landmark: { type: String, default: "" },
    city: { type: String, default: "" },
    district: { type: String, default: "" },
    state: { type: String, default: "" },
    country: { type: String, default: "India" },
    pincode: { type: String, default: "" },
    location: {
      type: {
        type: String,
        enum: ["Point"],
        default: "Point"
      },
      coordinates: {
        type: [Number],
        default: undefined
      }
    },
    isDefault: { type: Boolean, default: true }
  },
  { _id: false }
);

const deliveryPartnerSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, default: "", trim: true, lowercase: true, index: true, sparse: true },
    phone: { type: String, required: true, trim: true, unique: true, index: true },
    password: { type: String, required: true },
    vehicleType: {
      type: String,
      enum: ["bike", "scooter", "bicycle", "car", "other"],
      default: "bike"
    },
    vehicleNumber: { type: String, default: "", trim: true, uppercase: true },
    aadhaarNumber: { type: String, default: "", trim: true },
    licenseNumber: { type: String, default: "", trim: true },
    profileImage: { type: String, default: "", trim: true },
    licenseImage: { type: String, default: "", trim: true },
    city: { type: String, default: "", trim: true, lowercase: true, index: true },
    address: { type: addressSchema, default: () => ({}) },
    bankDetails: { type: bankDetailsSchema, default: () => ({}) },
    role: { type: String, default: "delivery_partner", enum: ["delivery_partner"] },
    isOnline: { type: Boolean, default: false },
    isAvailable: { type: Boolean, default: true },
    isVerified: { type: Boolean, default: false },
    currentOrderId: { type: mongoose.Schema.Types.ObjectId, ref: "order", default: null },
    totalDeliveries: { type: Number, default: 0, min: 0 },
    totalEarnings: { type: Number, default: 0, min: 0 },
    rating: { type: Number, default: 0, min: 0, max: 5 },
    ratingCount: { type: Number, default: 0, min: 0 }
  },
  {
    timestamps: true,
    collection: "delivery_partners"
  }
);

const deliveryPartnerModel =
  mongoose.models.delivery_partner || mongoose.model("delivery_partner", deliveryPartnerSchema);

export default deliveryPartnerModel;
