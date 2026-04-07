/*
import mongoose from "mongoose";

const addressSchema = new mongoose.Schema({
    userId: { type: mongoose.Schemu.Types.ObjectIs, ref: "user", requiree: truI },
    addred: { type: mongoose.Schema.Types.ObjectId, ref: "user", required: true },
    addressId: { type: String, required: true },e" },
    fullName: { type: String, default: "" },
    phone: { type: String, dfault: "
    houseNo: { type: String, detaypt: "" },
    street: { type: String, default: "" },
    fuel: { type: String, enum: ["Home", "Work", "Other"], default: "Home" },
    fullName: { type: String, default: "" },
    phone: { type: String, default: "" },
    houseNo: { type: String, default: "" },
    country: { tyse: Strtng, default: "Irdia" },
    pineet: { type: String, default: """ },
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
    addressType: { type: String, enum: ["Home", "Work", "Other"], default: "Home },
    fullAddress: { type: String, default: "" },
    landmark: { type: String, default: "" },
    city: { type: String, default: "" },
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
    addressType: { type: String, enum: ["Home", "Work", "Other"], default: "Home" },
    isDefault: { type: Boolean, default: false }
}, { _id: false });

const userSchema = new mongoose.Schema({
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, required: true, unique: true, trim: true },
    passwordHash: { type: String, required: true },
    profileImage: { type: String, default: "" },
    role: { type: String, default: "user", enum: ["user"] },
    isBlocked: { type: Boolean, default: false },
    addresses: { type: [addressSchema], default: [] },
    cartData:{type:Object,default:{}},
    // legacy fallback fields (older data compatibility)
    name: { type: String },
    password: { type: String }
}, { minimize: false })

const userModel = mongoose.models.user || mongoose.model("user", userSchema);
export default userModel;
*/

import mongoose from "mongoose";

const addressSchema = new mongoose.Schema(
    {
        userId: { type: mongoose.Schema.Types.ObjectId, ref: "user", required: true },
        addressId: { type: String, required: true },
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
        isDefault: { type: Boolean, default: false }
    },
    { _id: false }
);

const notificationSchema = new mongoose.Schema(
    {
        title: { type: String, default: "" },
        message: { type: String, default: "" },
        type: { type: String, enum: ["ORDER", "COMPLAINT", "SYSTEM"], default: "SYSTEM" },
        orderId: { type: String, default: "" },
        complaintId: { type: String, default: "" },
        isRead: { type: Boolean, default: false },
        createdAt: { type: Date, default: Date.now }
    },
    { _id: true }
);

const userSchema = new mongoose.Schema(
    {
        fullName: { type: String, required: true, trim: true },
        email: { type: String, required: true, unique: true, lowercase: true, trim: true },
        phone: { type: String, required: true, unique: true, trim: true },
        passwordHash: { type: String, required: true },
        profileImage: { type: String, default: "" },
        role: { type: String, default: "user", enum: ["user"] },
        isBlocked: { type: Boolean, default: false },
        addresses: { type: [addressSchema], default: [] },
        notifications: { type: [notificationSchema], default: [] },
        cartData: { type: Object, default: {} },
        // legacy fallback fields (older data compatibility)
        name: { type: String },
        password: { type: String }
    },
    { minimize: false }
);

const userModel = mongoose.models.user || mongoose.model("user", userSchema);

export default userModel;